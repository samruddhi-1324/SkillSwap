from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.middleware.auth import get_current_user
from app.models.user import User
from app.schemas.communication import ReviewCreateRequest, ReviewOut, UserRatingSummaryOut
from app.services import review_service

router = APIRouter(prefix="/reviews", tags=["Reviews"])


@router.post("", response_model=ReviewOut, status_code=status.HTTP_201_CREATED)
def create_review(
    payload: ReviewCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ReviewOut:
    return ReviewOut.model_validate(
        review_service.create_review(db, current_user.user_id, payload)
    )


@router.get("/users/{user_id}", response_model=UserRatingSummaryOut)
def get_user_reviews(
    user_id: int,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserRatingSummaryOut:
    return review_service.get_user_reviews(db, user_id)
