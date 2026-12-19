from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import revoke_token
from app.middleware.auth import TokenContext, get_current_user, get_token_context
from app.models.user import User
from app.schemas.auth import DeleteAccountRequest, PublicUserOut, UserOut, UserUpdateRequest
from app.schemas.common import MessageResponse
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


@router.delete("/me", response_model=MessageResponse)
def delete_my_profile(
    payload: DeleteAccountRequest,
    ctx: TokenContext = Depends(get_token_context),
    db: Session = Depends(get_db),
) -> MessageResponse:
    user_service.delete_user_account(db, ctx.user, payload.password)
    revoke_token(ctx.jti)
    return MessageResponse(message="Account deleted successfully")


@router.get("/{user_id}", response_model=PublicUserOut)
def get_public_profile(
    user_id: int,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PublicUserOut:
    user = user_service.get_user_by_id(db, user_id)
    return PublicUserOut.model_validate(user)
