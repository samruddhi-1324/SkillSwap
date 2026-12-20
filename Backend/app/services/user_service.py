from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundException, UnauthorizedException
from app.core.security import verify_password
from app.models.user import User
from app.schemas.auth import UserUpdateRequest


def get_user_by_id(db: Session, user_id: int) -> User:
    user = db.get(User, user_id)
    if user is None:
        raise NotFoundException("User not found", code="USER_NOT_FOUND")
    return user


def update_user_profile(db: Session, user: User, payload: UserUpdateRequest) -> User:
    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        if field == "name" and value is not None:
            value = value.strip()
        setattr(user, field, value)

    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def delete_user_account(db: Session, user: User, password: str) -> None:
    if not verify_password(password, user.password_hash):
        raise UnauthorizedException("Incorrect password", code="INVALID_PASSWORD")
    db.delete(user)
    db.commit()
