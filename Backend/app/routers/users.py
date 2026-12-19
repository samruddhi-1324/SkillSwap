from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.middleware.auth import get_current_user
from app.models.user import User
from app.schemas.auth import PublicUserOut, UserOut, UserUpdateRequest
from app.services import user_service

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me", response_model=UserOut)
def get_my_profile(current_user: User = Depends(get_current_user)) -> UserOut:
    return UserOut.model_validate(current_user)


@router.put("/me", response_model=UserOut)
def update_my_profile(
    payload: UserUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserOut:
    updated = user_service.update_user_profile(db, current_user, payload)
    return UserOut.model_validate(updated)


@router.get("/{user_id}", response_model=PublicUserOut)
def get_public_profile(
    user_id: int,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PublicUserOut:
    user = user_service.get_user_by_id(db, user_id)
    return PublicUserOut.model_validate(user)
