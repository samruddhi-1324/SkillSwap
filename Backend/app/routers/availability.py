from datetime import date
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.middleware.auth import get_current_user
from app.models.user import User
from app.schemas.availability import (
    AvailabilityCreateRequest,
    AvailabilityOut,
    AvailabilityUpdateRequest,
    AvailableSlotOut,
    OverlappingSlotOut,
)
from app.schemas.common import MessageResponse
from app.services import availability_service

router = APIRouter(prefix="/availability", tags=["Availability"])


@router.get("/me", response_model=list[AvailabilityOut])
def get_my_availability(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AvailabilityOut]:
    items = availability_service.list_user_availability(db, current_user.user_id)
    return [AvailabilityOut.model_validate(i) for i in items]


@router.post("", response_model=AvailabilityOut, status_code=status.HTTP_201_CREATED)
def add_availability(
    payload: AvailabilityCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AvailabilityOut:
    return AvailabilityOut.model_validate(
        availability_service.create_availability(db, current_user.user_id, payload)
    )


@router.put("/{availability_id}", response_model=AvailabilityOut)
def update_availability(
    availability_id: int,
    payload: AvailabilityUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AvailabilityOut:
    return AvailabilityOut.model_validate(
        availability_service.update_availability(db, current_user.user_id, availability_id, payload)
    )


@router.delete("/{availability_id}", response_model=MessageResponse)
def delete_availability(
    availability_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    availability_service.delete_availability(db, current_user.user_id, availability_id)
    return MessageResponse(message="Availability deleted")


@router.get("/users/{user_id}", response_model=list[AvailabilityOut])
def get_user_availability(
    user_id: int,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AvailabilityOut]:
    items = availability_service.list_user_availability(db, user_id)
    return [AvailabilityOut.model_validate(i) for i in items]


@router.get("/{user_id}/slots", response_model=list[AvailableSlotOut])
def get_available_slots(
    user_id: int,
    target_date: date = Query(...),
    duration_minutes: int = Query(default=60),
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AvailableSlotOut]:
    return availability_service.generate_available_slots(
        db=db,
        user_id=user_id,
        target_date=target_date,
        duration_minutes=duration_minutes,
    )


@router.get("/overlap/{other_user_id}", response_model=list[OverlappingSlotOut])
def get_overlapping_availability(
    other_user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[OverlappingSlotOut]:
    return availability_service.find_overlapping_slots(db, current_user.user_id, other_user_id)
