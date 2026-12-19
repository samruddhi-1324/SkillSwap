from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.middleware.auth import get_current_user
from app.models.enums import RequestStatus
from app.models.user import User
from app.schemas.learning import (
    LearningRequestCreate,
    LearningRequestOut,
    LearningRequestStatusUpdate,
)
from app.services import request_service

router = APIRouter(prefix="/requests", tags=["Learning Requests"])


@router.post("", response_model=LearningRequestOut, status_code=status.HTTP_201_CREATED)
def create_request(
    payload: LearningRequestCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningRequestOut:
    return LearningRequestOut.model_validate(
        request_service.create_learning_request(db, current_user.user_id, payload)
    )


@router.get("", response_model=list[LearningRequestOut])
def list_requests(
    direction: str | None = Query(default=None, pattern="^(sent|received)$"),
    request_status: RequestStatus | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[LearningRequestOut]:
    items = request_service.list_user_requests(
        db,
        user_id=current_user.user_id,
        direction=direction,
        status_filter=request_status,
    )
    return [LearningRequestOut.model_validate(i) for i in items]


@router.get("/{request_id}", response_model=LearningRequestOut)
def get_request(
    request_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningRequestOut:
    return LearningRequestOut.model_validate(
        request_service.get_request_for_participant(db, request_id, current_user)
    )


@router.patch("/{request_id}/status", response_model=LearningRequestOut)
def update_request_status(
    request_id: int,
    payload: LearningRequestStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningRequestOut:
    return LearningRequestOut.model_validate(
        request_service.update_request_status(db, request_id, current_user, payload)
    )
