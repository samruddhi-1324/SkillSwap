from datetime import date, datetime, time, timedelta, timezone
from sqlalchemy import and_, or_, select
from sqlalchemy.orm import Session

from app.core.exceptions import AppException, ForbiddenException, NotFoundException
from app.models.enums import DayOfWeek, RequestStatus, SessionStatus
from app.models.learning import LearningRequest, LearningSession
from app.models.user import User, UserAvailability
from app.schemas.availability import (
    AvailabilityCreateRequest,
    AvailabilityUpdateRequest,
    AvailableSlotOut,
    OverlappingSlotOut,
)

BLOCKING_SESSION_STATUSES = (
    SessionStatus.PENDING_CONFIRMATION,
    SessionStatus.PENDING_PAYMENT,
    SessionStatus.SCHEDULED,
    SessionStatus.IN_PROGRESS,
)

_WEEKDAY_TO_ENUM = {
    0: DayOfWeek.MONDAY,
    1: DayOfWeek.TUESDAY,
    2: DayOfWeek.WEDNESDAY,
    3: DayOfWeek.THURSDAY,
    4: DayOfWeek.FRIDAY,
    5: DayOfWeek.SATURDAY,
    6: DayOfWeek.SUNDAY,
}


def expire_stale_bookings(db: Session) -> int:
    """Release expired PENDING_CONFIRMATION sessions and mark their pending requests EXPIRED."""
    now = datetime.now(timezone.utc)
    stale_sessions = list(
        db.scalars(
            select(LearningSession).where(
                LearningSession.session_status == SessionStatus.PENDING_CONFIRMATION,
                LearningSession.confirmation_expires_at.is_not(None),
                LearningSession.confirmation_expires_at <= now,
            )
        ).all()
    )
    if not stale_sessions:
        return 0

    for ses in stale_sessions:
        ses.session_status = SessionStatus.EXPIRED
        db.add(ses)
        req = db.get(LearningRequest, ses.request_id)
        if req is not None and req.request_status == RequestStatus.PENDING:
            req.request_status = RequestStatus.EXPIRED
            db.add(req)

    db.commit()
    return len(stale_sessions)


def is_within_user_availability(
    db: Session,
    user_id: int,
    session_date: date,
    start_time: time,
    end_time: time,
) -> bool:
    day_enum = _WEEKDAY_TO_ENUM[session_date.weekday()]
    windows = list(
        db.scalars(
            select(UserAvailability).where(
                UserAvailability.user_id == user_id,
                UserAvailability.day_of_week == day_enum,
            )
        ).all()
    )
    return any(w.start_time <= start_time and end_time <= w.end_time for w in windows)


def generate_available_slots(
    db: Session,
    user_id: int,
    target_date: date,
    duration_minutes: int = 60,
) -> list[AvailableSlotOut]:
    if db.get(User, user_id) is None:
        raise NotFoundException("User not found", code="USER_NOT_FOUND")
    if duration_minutes not in (30, 60, 90):
        raise AppException("duration_minutes must be 30, 60, or 90", code="INVALID_DURATION")

    expire_stale_bookings(db)

    day_enum = _WEEKDAY_TO_ENUM[target_date.weekday()]
    windows = list(
        db.scalars(
            select(UserAvailability)
            .where(
                UserAvailability.user_id == user_id,
                UserAvailability.day_of_week == day_enum,
            )
            .order_by(UserAvailability.start_time.asc())
        ).all()
    )
    if not windows:
        return []

    blocking_sessions = list(
        db.scalars(
            select(LearningSession).where(
                LearningSession.session_date == target_date,
                LearningSession.session_status.in_(BLOCKING_SESSION_STATUSES),
                or_(
                    LearningSession.teacher_id == user_id,
                    LearningSession.learner_id == user_id,
                ),
            )
        ).all()
    )

    step = timedelta(minutes=30)
    duration_td = timedelta(minutes=duration_minutes)
    slots: list[AvailableSlotOut] = []

    for win in windows:
        win_start_dt = datetime.combine(target_date, win.start_time)
        win_end_dt = datetime.combine(target_date, win.end_time)
        cursor = win_start_dt
        while cursor + duration_td <= win_end_dt:
            cand_start = cursor.time()
            cand_end = (cursor + duration_td).time()
            has_conflict = any(
                s.start_time < cand_end and s.end_time > cand_start
                for s in blocking_sessions
            )
            if not has_conflict:
                slots.append(
                    AvailableSlotOut(
                        session_date=target_date,
                        day_of_week=day_enum,
                        start_time=cand_start,
                        end_time=cand_end,
                        duration_minutes=duration_minutes,
                        timezone=win.timezone,
                    )
                )
            cursor += step

    return slots


def list_user_availability(db: Session, user_id: int) -> list[UserAvailability]:
    if db.get(User, user_id) is None:
        raise NotFoundException("User not found", code="USER_NOT_FOUND")
    stmt = (
        select(UserAvailability)
        .where(UserAvailability.user_id == user_id)
        .order_by(UserAvailability.day_of_week.asc(), UserAvailability.start_time.asc())
    )
    return list(db.scalars(stmt).all())


def create_availability(
    db: Session,
    user_id: int,
    payload: AvailabilityCreateRequest,
) -> UserAvailability:
    availability = UserAvailability(
        user_id=user_id,
        day_of_week=payload.day_of_week,
        start_time=payload.start_time,
        end_time=payload.end_time,
        timezone=payload.timezone.strip(),
    )
    db.add(availability)
    db.commit()
    db.refresh(availability)
    return availability


def update_availability(
    db: Session,
    user_id: int,
    availability_id: int,
    payload: AvailabilityUpdateRequest,
) -> UserAvailability:
    availability = db.get(UserAvailability, availability_id)
    if availability is None:
        raise NotFoundException("Availability record not found", code="AVAILABILITY_NOT_FOUND")
    if availability.user_id != user_id:
        raise ForbiddenException("Cannot modify another user's availability")

    updates = payload.model_dump(exclude_unset=True)
    new_start = updates.get("start_time", availability.start_time)
    new_end = updates.get("end_time", availability.end_time)
    if new_end <= new_start:
        raise AppException("end_time must be later than start_time", code="INVALID_TIME_RANGE")

    for field, value in updates.items():
        setattr(availability, field, value)

    db.add(availability)
    db.commit()
    db.refresh(availability)
    return availability


def delete_availability(db: Session, user_id: int, availability_id: int) -> None:
    availability = db.get(UserAvailability, availability_id)
    if availability is None:
        raise NotFoundException("Availability record not found", code="AVAILABILITY_NOT_FOUND")
    if availability.user_id != user_id:
        raise ForbiddenException("Cannot delete another user's availability")

    db.delete(availability)
    db.commit()


def find_overlapping_slots(db: Session, user_a_id: int, user_b_id: int) -> list[OverlappingSlotOut]:
    slots_a = list_user_availability(db, user_a_id)
    slots_b = list_user_availability(db, user_b_id)

    overlaps: list[OverlappingSlotOut] = []
    for a in slots_a:
        for b in slots_b:
            if a.day_of_week != b.day_of_week:
                continue
            overlap_start = max(a.start_time, b.start_time)
            overlap_end = min(a.end_time, b.end_time)
            if overlap_end > overlap_start:
                overlaps.append(
                    OverlappingSlotOut(
                        day_of_week=a.day_of_week,
                        start_time=overlap_start,
                        end_time=overlap_end,
                        timezone=a.timezone if a.timezone == b.timezone else f"{a.timezone} / {b.timezone}",
                    )
                )
    return overlaps
