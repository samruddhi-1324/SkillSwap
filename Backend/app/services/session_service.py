from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from sqlalchemy import and_, or_, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import AppException, ConflictException, ForbiddenException, NotFoundException
from app.models.enums import PaymentStatus, RequestStatus, RequestType, SessionStatus, UserRole
from app.models.learning import LearningRequest, LearningSession
from app.models.payment import Payment
from app.models.user import User
from app.schemas.learning import (
    LearningSessionBatchCreate,
    LearningSessionCreate,
    LearningSessionMeetingUpdate,
    LearningSessionReschedule,
    LearningSessionStatusUpdate,
)
from app.services.availability_service import (
    BLOCKING_SESSION_STATUSES,
    expire_stale_bookings,
    is_within_user_availability,
)


def _resolve_end_time(
    session_date: date,
    start_time: time,
    end_time: time | None,
    duration_minutes: int,
) -> time:
    if end_time is not None:
        if end_time <= start_time:
            raise AppException("end_time must be later than start_time", code="INVALID_TIME_RANGE")
        return end_time
    end_dt = datetime.combine(session_date, start_time) + timedelta(minutes=duration_minutes)
    resolved = end_dt.time()
    if resolved <= start_time:
        raise AppException("Session cannot cross midnight", code="INVALID_TIME_RANGE")
    return resolved


def _check_participant_conflicts(
    db: Session,
    teacher_id: int,
    learner_id: int,
    session_date: date,
    start_time: time,
    end_time: time,
    exclude_session_id: int | None = None,
) -> None:
    """Prevent scheduling conflicts for both teacher and learner across active/pending holds."""
    stmt = select(LearningSession).where(
        LearningSession.session_date == session_date,
        LearningSession.session_status.in_(BLOCKING_SESSION_STATUSES),
        or_(
            LearningSession.teacher_id.in_([teacher_id, learner_id]),
            LearningSession.learner_id.in_([teacher_id, learner_id]),
        ),
        and_(
            LearningSession.start_time < end_time,
            LearningSession.end_time > start_time,
        ),
    )
    if exclude_session_id is not None:
        stmt = stmt.where(LearningSession.session_id != exclude_session_id)

    conflict = db.scalar(stmt)
    if conflict is not None:
        raise ConflictException(
            "Scheduling conflict: one of the participants already has an active or pending session in this time window",
            code="SESSION_CONFLICT",
        )


def _validate_session_direction(req: LearningRequest, payload: LearningSessionCreate) -> None:
    main_direction = (
        payload.teacher_id == req.teacher_id
        and payload.learner_id == req.learner_id
        and payload.session_skill_id == req.skill_id
    )
    if req.request_type == RequestType.PAID:
        if not main_direction:
            raise AppException(
                "PAID request sessions must match the main direction (request teacher, learner, and skill_id)",
                code="INVALID_SESSION_DIRECTION",
            )
        return

    exchange_direction = (
        req.offered_skill_id is not None
        and payload.teacher_id == req.learner_id
        and payload.learner_id == req.teacher_id
        and payload.session_skill_id == req.offered_skill_id
    )
    if not (main_direction or exchange_direction):
        raise AppException(
            "SWAP request session must match either the main direction or the exchange direction",
            code="INVALID_SESSION_DIRECTION",
        )


def create_learning_session(
    db: Session,
    current_user: User,
    payload: LearningSessionCreate,
) -> LearningSession:
    expire_stale_bookings(db)

    req = db.get(LearningRequest, payload.request_id)
    if req is None:
        raise NotFoundException("Learning request not found", code="REQUEST_NOT_FOUND")

    if (
        current_user.role != UserRole.ADMIN
        and current_user.user_id not in (req.learner_id, req.teacher_id)
    ):
        raise ForbiddenException("Only request participants can schedule sessions")

    if req.request_status != RequestStatus.ACCEPTED:
        raise AppException(
            "Only ACCEPTED learning requests can be scheduled",
            code="REQUEST_NOT_ACCEPTED",
        )

    _validate_session_direction(req, payload)
    resolved_end = _resolve_end_time(
        payload.session_date, payload.start_time, payload.end_time, payload.duration_minutes
    )

    if not is_within_user_availability(
        db, payload.teacher_id, payload.session_date, payload.start_time, resolved_end
    ):
        raise AppException(
            "Selected slot is outside the session teacher's weekly availability",
            code="OUTSIDE_AVAILABILITY",
        )

    _check_participant_conflicts(
        db=db,
        teacher_id=payload.teacher_id,
        learner_id=payload.learner_id,
        session_date=payload.session_date,
        start_time=payload.start_time,
        end_time=resolved_end,
    )

    settings = get_settings()
    expires_at = datetime.now(timezone.utc) + timedelta(hours=settings.pending_booking_expire_hours)

    has_paid = (
        db.scalar(
            select(Payment.payment_id).where(
                Payment.request_id == req.request_id,
                Payment.payment_status == PaymentStatus.SUCCESS,
            )
        )
        is not None
    )
    if req.request_type == RequestType.PAID and has_paid and current_user.user_id == payload.teacher_id:
        initial_status = SessionStatus.SCHEDULED
        expires_at = None
    else:
        initial_status = SessionStatus.PENDING_CONFIRMATION

    session = LearningSession(
        request_id=payload.request_id,
        session_skill_id=payload.session_skill_id,
        teacher_id=payload.teacher_id,
        learner_id=payload.learner_id,
        session_date=payload.session_date,
        start_time=payload.start_time,
        end_time=resolved_end,
        session_status=initial_status,
        session_mode=payload.session_mode,
        meeting_link=payload.meeting_link,
        meeting_location=payload.meeting_location,
        timezone=payload.timezone,
        confirmation_expires_at=expires_at,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def create_learning_sessions_batch(
    db: Session,
    current_user: User,
    request_id: int,
    payload: LearningSessionBatchCreate,
) -> list[LearningSession]:
    """Schedule multiple sessions across different dates under one ACCEPTED request atomically."""
    expire_stale_bookings(db)

    req = db.get(LearningRequest, request_id)
    if req is None:
        raise NotFoundException("Learning request not found", code="REQUEST_NOT_FOUND")
    if (
        current_user.role != UserRole.ADMIN
        and current_user.user_id not in (req.learner_id, req.teacher_id)
    ):
        raise ForbiddenException("Only request participants can schedule sessions")
    if req.request_status != RequestStatus.ACCEPTED:
        raise AppException("Only ACCEPTED learning requests can be scheduled", code="REQUEST_NOT_ACCEPTED")

    has_paid = (
        db.scalar(
            select(Payment.payment_id).where(
                Payment.request_id == req.request_id,
                Payment.payment_status == PaymentStatus.SUCCESS,
            )
        )
        is not None
    )
    settings = get_settings()
    expires_at = datetime.now(timezone.utc) + timedelta(hours=settings.pending_booking_expire_hours)
    created: list[LearningSession] = []

    for idx, item in enumerate(payload.sessions):
        item_create = LearningSessionCreate(
            request_id=request_id,
            session_skill_id=item.session_skill_id,
            teacher_id=item.teacher_id,
            learner_id=item.learner_id,
            session_date=item.session_date,
            start_time=item.start_time,
            duration_minutes=item.duration_minutes,
            session_mode=item.session_mode,
            meeting_link=item.meeting_link,
            meeting_location=item.meeting_location,
            timezone=item.timezone,
        )
        _validate_session_direction(req, item_create)
        resolved_end = _resolve_end_time(
            item.session_date, item.start_time, None, item.duration_minutes
        )

        if not is_within_user_availability(
            db, item.teacher_id, item.session_date, item.start_time, resolved_end
        ):
            raise AppException(
                f"Slot #{idx + 1} ({item.session_date} {item.start_time}) is outside the teacher's availability",
                code="OUTSIDE_AVAILABILITY",
            )

        _check_participant_conflicts(
            db=db,
            teacher_id=item.teacher_id,
            learner_id=item.learner_id,
            session_date=item.session_date,
            start_time=item.start_time,
            end_time=resolved_end,
        )

        for prev in created:
            if prev.session_date == item.session_date and (
                prev.start_time < resolved_end and prev.end_time > item.start_time
            ):
                raise ConflictException(
                    "Batch contains overlapping slots on the same date",
                    code="SESSION_CONFLICT",
                )

        if req.request_type == RequestType.PAID and has_paid:
            initial_status = SessionStatus.SCHEDULED
            slot_expires = None
        elif req.request_type == RequestType.SWAP:
            initial_status = SessionStatus.SCHEDULED
            slot_expires = None
        else:
            initial_status = SessionStatus.PENDING_PAYMENT
            slot_expires = expires_at

        ses = LearningSession(
            request_id=request_id,
            session_skill_id=item.session_skill_id,
            teacher_id=item.teacher_id,
            learner_id=item.learner_id,
            session_date=item.session_date,
            start_time=item.start_time,
            end_time=resolved_end,
            session_status=initial_status,
            session_mode=item.session_mode,
            meeting_link=item.meeting_link,
            meeting_location=item.meeting_location,
            timezone=item.timezone,
            confirmation_expires_at=slot_expires,
        )
        db.add(ses)
        created.append(ses)

    db.commit()
    for ses in created:
        db.refresh(ses)
    return created


def _local_today(tz_name: str) -> date:
    try:
        tz = ZoneInfo(tz_name)
    except ZoneInfoNotFoundError:
        tz = timezone.utc
    return datetime.now(tz).date()


def list_todays_sessions(db: Session, user_id: int, tz_name: str = "UTC") -> list[LearningSession]:
    expire_stale_bookings(db)
    today_local = _local_today(tz_name)
    stmt = (
        select(LearningSession)
        .where(
            or_(LearningSession.teacher_id == user_id, LearningSession.learner_id == user_id),
            LearningSession.session_date == today_local,
            LearningSession.session_status.in_([SessionStatus.SCHEDULED, SessionStatus.IN_PROGRESS]),
        )
        .order_by(LearningSession.start_time.asc())
    )
    return list(db.scalars(stmt).all())


def list_future_upcoming_sessions(db: Session, user_id: int, tz_name: str = "UTC") -> list[LearningSession]:
    expire_stale_bookings(db)
    today_local = _local_today(tz_name)
    stmt = (
        select(LearningSession)
        .where(
            or_(LearningSession.teacher_id == user_id, LearningSession.learner_id == user_id),
            LearningSession.session_date > today_local,
            LearningSession.session_status.in_([SessionStatus.SCHEDULED, SessionStatus.IN_PROGRESS]),
        )
        .order_by(LearningSession.session_date.asc(), LearningSession.start_time.asc())
    )
    return list(db.scalars(stmt).all())


def list_user_sessions(
    db: Session,
    user_id: int,
    status_filter: SessionStatus | None = None,
    statuses_filter: list[SessionStatus] | None = None,
    request_id: int | None = None,
) -> list[LearningSession]:
    expire_stale_bookings(db)
    stmt = select(LearningSession).where(
        or_(LearningSession.teacher_id == user_id, LearningSession.learner_id == user_id)
    )
    if status_filter is not None:
        stmt = stmt.where(LearningSession.session_status == status_filter)
    elif statuses_filter:
        stmt = stmt.where(LearningSession.session_status.in_(statuses_filter))
    if request_id is not None:
        stmt = stmt.where(LearningSession.request_id == request_id)
    stmt = stmt.order_by(LearningSession.session_date.asc(), LearningSession.start_time.asc())
    return list(db.scalars(stmt).all())


def get_session_for_participant(db: Session, session_id: int, current_user: User) -> LearningSession:
    expire_stale_bookings(db)
    session = db.get(LearningSession, session_id)
    if session is None:
        raise NotFoundException("Learning session not found", code="SESSION_NOT_FOUND")
    if (
        current_user.role != UserRole.ADMIN
        and current_user.user_id not in (session.teacher_id, session.learner_id)
    ):
        raise ForbiddenException("Only session participants or admins can access this session")
    return session


def confirm_session(db: Session, session_id: int, current_user: User) -> LearningSession:
    session = get_session_for_participant(db, session_id, current_user)
    if session.session_status == SessionStatus.EXPIRED:
        raise ConflictException("This pending session has expired", code="SESSION_EXPIRED")
    if session.session_status != SessionStatus.PENDING_CONFIRMATION:
        raise AppException(
            f"Only PENDING_CONFIRMATION sessions can be confirmed (current: {session.session_status.value})",
            code="INVALID_STATUS_TRANSITION",
        )

    if not is_within_user_availability(
        db, session.teacher_id, session.session_date, session.start_time, session.end_time
    ):
        raise AppException("Slot is outside the teacher's availability", code="OUTSIDE_AVAILABILITY")

    _check_participant_conflicts(
        db=db,
        teacher_id=session.teacher_id,
        learner_id=session.learner_id,
        session_date=session.session_date,
        start_time=session.start_time,
        end_time=session.end_time,
        exclude_session_id=session.session_id,
    )

    req = db.get(LearningRequest, session.request_id)
    has_paid = (
        db.scalar(
            select(Payment.payment_id).where(
                Payment.request_id == session.request_id,
                Payment.payment_status == PaymentStatus.SUCCESS,
            )
        )
        is not None
    )
    if req is not None and req.request_type == RequestType.PAID and not has_paid:
        session.session_status = SessionStatus.PENDING_PAYMENT
    else:
        session.session_status = SessionStatus.SCHEDULED

    session.confirmation_expires_at = None
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def start_session(db: Session, session_id: int, current_user: User) -> LearningSession:
    session = get_session_for_participant(db, session_id, current_user)
    if session.session_status != SessionStatus.SCHEDULED:
        raise AppException("Only SCHEDULED sessions can be started", code="INVALID_STATUS_TRANSITION")
    session.session_status = SessionStatus.IN_PROGRESS
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def complete_session(db: Session, session_id: int, current_user: User) -> LearningSession:
    session = get_session_for_participant(db, session_id, current_user)
    if current_user.role != UserRole.ADMIN and current_user.user_id != session.teacher_id:
        raise ForbiddenException("Only the teacher of this session can mark it as completed")
    if session.session_status not in (SessionStatus.SCHEDULED, SessionStatus.IN_PROGRESS):
        raise AppException(
            "Only SCHEDULED or IN_PROGRESS sessions can be completed",
            code="INVALID_STATUS_TRANSITION",
        )
    session.session_status = SessionStatus.COMPLETED
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def cancel_session(db: Session, session_id: int, current_user: User) -> LearningSession:
    session = get_session_for_participant(db, session_id, current_user)
    if session.session_status not in (
        SessionStatus.PENDING_CONFIRMATION,
        SessionStatus.PENDING_PAYMENT,
        SessionStatus.SCHEDULED,
    ):
        raise AppException(
            f"Cannot cancel a session in {session.session_status.value} status",
            code="INVALID_STATUS_TRANSITION",
        )
    session.session_status = SessionStatus.CANCELLED
    session.confirmation_expires_at = None
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def reschedule_session(
    db: Session,
    session_id: int,
    current_user: User,
    payload: LearningSessionReschedule,
) -> LearningSession:
    """Preserve original session as CANCELLED and create a new PENDING_CONFIRMATION session."""
    old_session = get_session_for_participant(db, session_id, current_user)
    if old_session.session_status not in (
        SessionStatus.SCHEDULED,
        SessionStatus.PENDING_CONFIRMATION,
        SessionStatus.PENDING_PAYMENT,
    ):
        raise AppException(
            "Only SCHEDULED or pending sessions can be rescheduled",
            code="INVALID_STATUS_TRANSITION",
        )

    resolved_end = _resolve_end_time(
        payload.session_date, payload.start_time, payload.end_time, payload.duration_minutes
    )
    if not is_within_user_availability(
        db, old_session.teacher_id, payload.session_date, payload.start_time, resolved_end
    ):
        raise AppException(
            "Requested reschedule slot is outside the teacher's availability",
            code="OUTSIDE_AVAILABILITY",
        )

    _check_participant_conflicts(
        db=db,
        teacher_id=old_session.teacher_id,
        learner_id=old_session.learner_id,
        session_date=payload.session_date,
        start_time=payload.start_time,
        end_time=resolved_end,
        exclude_session_id=old_session.session_id,
    )

    old_session.session_status = SessionStatus.CANCELLED
    old_session.confirmation_expires_at = None
    db.add(old_session)

    settings = get_settings()
    new_session = LearningSession(
        request_id=old_session.request_id,
        session_skill_id=old_session.session_skill_id,
        teacher_id=old_session.teacher_id,
        learner_id=old_session.learner_id,
        session_date=payload.session_date,
        start_time=payload.start_time,
        end_time=resolved_end,
        session_status=SessionStatus.PENDING_CONFIRMATION,
        session_mode=old_session.session_mode,
        meeting_link=old_session.meeting_link,
        meeting_location=old_session.meeting_location,
        timezone=old_session.timezone,
        confirmation_expires_at=datetime.now(timezone.utc)
        + timedelta(hours=settings.pending_booking_expire_hours),
    )
    db.add(new_session)
    db.commit()
    db.refresh(new_session)
    return new_session


def update_session_meeting(
    db: Session,
    session_id: int,
    current_user: User,
    payload: LearningSessionMeetingUpdate,
) -> LearningSession:
    session = get_session_for_participant(db, session_id, current_user)
    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(session, field, value)
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def update_session_status(
    db: Session,
    session_id: int,
    current_user: User,
    payload: LearningSessionStatusUpdate,
) -> LearningSession:
    target = payload.session_status
    if target == SessionStatus.IN_PROGRESS:
        return start_session(db, session_id, current_user)
    if target == SessionStatus.COMPLETED:
        return complete_session(db, session_id, current_user)
    if target == SessionStatus.CANCELLED:
        return cancel_session(db, session_id, current_user)

    session = get_session_for_participant(db, session_id, current_user)
    if target == session.session_status:
        return session
    if session.session_status not in (SessionStatus.SCHEDULED, SessionStatus.IN_PROGRESS):
        raise AppException(
            f"Cannot transition session from {session.session_status.value} to {target.value}",
            code="INVALID_STATUS_TRANSITION",
        )
    session.session_status = target
    db.add(session)
    db.commit()
    db.refresh(session)
    return session
