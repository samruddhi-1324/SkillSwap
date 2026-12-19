from datetime import date, time
from sqlalchemy import and_, or_, select
from sqlalchemy.orm import Session

from app.core.exceptions import AppException, ConflictException, ForbiddenException, NotFoundException
from app.models.enums import RequestStatus, RequestType, SessionStatus, UserRole
from app.models.learning import LearningRequest, LearningSession
from app.models.user import User
from app.schemas.learning import (
    LearningSessionCreate,
    LearningSessionReschedule,
    LearningSessionStatusUpdate,
)


def _check_participant_conflicts(
    db: Session,
    teacher_id: int,
    learner_id: int,
    session_date: date,
    start_time: time,
    end_time: time,
    exclude_session_id: int | None = None,
) -> None:
    """Prevent scheduling conflicts for both teacher and learner."""
    stmt = select(LearningSession).where(
        LearningSession.session_date == session_date,
        LearningSession.session_status == SessionStatus.SCHEDULED,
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
            "Scheduling conflict: one of the participants already has a scheduled session in this time window",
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
    _check_participant_conflicts(
        db=db,
        teacher_id=payload.teacher_id,
        learner_id=payload.learner_id,
        session_date=payload.session_date,
        start_time=payload.start_time,
        end_time=payload.end_time,
    )

    session = LearningSession(
        request_id=payload.request_id,
        session_skill_id=payload.session_skill_id,
        teacher_id=payload.teacher_id,
        learner_id=payload.learner_id,
        session_date=payload.session_date,
        start_time=payload.start_time,
        end_time=payload.end_time,
        session_status=SessionStatus.SCHEDULED,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def list_user_sessions(
    db: Session,
    user_id: int,
    status_filter: SessionStatus | None = None,
    request_id: int | None = None,
) -> list[LearningSession]:
    stmt = select(LearningSession).where(
        or_(LearningSession.teacher_id == user_id, LearningSession.learner_id == user_id)
    )
    if status_filter is not None:
        stmt = stmt.where(LearningSession.session_status == status_filter)
    if request_id is not None:
        stmt = stmt.where(LearningSession.request_id == request_id)
    stmt = stmt.order_by(LearningSession.session_date.asc(), LearningSession.start_time.asc())
    return list(db.scalars(stmt).all())


def get_session_for_participant(db: Session, session_id: int, current_user: User) -> LearningSession:
    session = db.get(LearningSession, session_id)
    if session is None:
        raise NotFoundException("Learning session not found", code="SESSION_NOT_FOUND")
    if (
        current_user.role != UserRole.ADMIN
        and current_user.user_id not in (session.teacher_id, session.learner_id)
    ):
        raise ForbiddenException("Only session participants or admins can access this session")
    return session


def reschedule_session(
    db: Session,
    session_id: int,
    current_user: User,
    payload: LearningSessionReschedule,
) -> LearningSession:
    session = get_session_for_participant(db, session_id, current_user)
    if session.session_status != SessionStatus.SCHEDULED:
        raise AppException("Only SCHEDULED sessions can be rescheduled", code="INVALID_STATUS_TRANSITION")

    _check_participant_conflicts(
        db=db,
        teacher_id=session.teacher_id,
        learner_id=session.learner_id,
        session_date=payload.session_date,
        start_time=payload.start_time,
        end_time=payload.end_time,
        exclude_session_id=session.session_id,
    )

    session.session_date = payload.session_date
    session.start_time = payload.start_time
    session.end_time = payload.end_time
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
    session = get_session_for_participant(db, session_id, current_user)
    target = payload.session_status
    if target == session.session_status:
        return session

    if session.session_status != SessionStatus.SCHEDULED:
        raise AppException(
            f"Cannot transition session from {session.session_status.value} to {target.value}",
            code="INVALID_STATUS_TRANSITION",
        )

    session.session_status = target
    db.add(session)
    db.commit()
    db.refresh(session)
    return session
