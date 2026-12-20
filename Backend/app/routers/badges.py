from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.middleware.auth import get_current_user, require_admin
from app.models.user import User
from app.schemas.badge_admin import (
    AwardBadgeRequest,
    BadgeCreateRequest,
    BadgeOut,
    BadgeUpdateRequest,
    UserBadgeOut,
)
from app.schemas.common import MessageResponse
from app.services import badge_service

router = APIRouter(prefix="/badges", tags=["Badges"])


@router.get("", response_model=list[BadgeOut])
def list_badges(db: Session = Depends(get_db)) -> list[BadgeOut]:
    return [BadgeOut.model_validate(b) for b in badge_service.list_badges(db)]


@router.get("/me", response_model=list[UserBadgeOut])
def get_my_badges(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[UserBadgeOut]:
    return [UserBadgeOut.model_validate(ub) for ub in badge_service.list_user_badges(db, current_user.user_id)]


@router.get("/users/{user_id}", response_model=list[UserBadgeOut])
def get_user_badges(
    user_id: int,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[UserBadgeOut]:
    return [UserBadgeOut.model_validate(ub) for ub in badge_service.list_user_badges(db, user_id)]


@router.post("", response_model=BadgeOut, status_code=status.HTTP_201_CREATED)
def create_badge(
    payload: BadgeCreateRequest,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> BadgeOut:
    return BadgeOut.model_validate(badge_service.create_badge(db, payload))


@router.put("/{badge_id}", response_model=BadgeOut)
def update_badge(
    badge_id: int,
    payload: BadgeUpdateRequest,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> BadgeOut:
    return BadgeOut.model_validate(badge_service.update_badge(db, badge_id, payload))


@router.delete("/{badge_id}", response_model=MessageResponse)
def delete_badge(
    badge_id: int,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> MessageResponse:
    badge_service.delete_badge(db, badge_id)
    return MessageResponse(message="Badge deleted")


@router.post("/award", response_model=UserBadgeOut, status_code=status.HTTP_201_CREATED)
def award_badge(
    payload: AwardBadgeRequest,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> UserBadgeOut:
    return UserBadgeOut.model_validate(badge_service.award_badge_to_user(db, payload))
