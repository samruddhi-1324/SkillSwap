from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import AppException, ForbiddenException, NotFoundException
from app.models.user import User, UserAvailability
from app.schemas.availability import (
    AvailabilityCreateRequest,
    AvailabilityUpdateRequest,
    OverlappingSlotOut,
)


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
