from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import ConflictException, NotFoundException
from app.models.badge import Badge, UserBadge
from app.models.user import User
from app.schemas.badge_admin import AwardBadgeRequest, BadgeCreateRequest, BadgeUpdateRequest


def list_badges(db: Session) -> list[Badge]:
    return list(db.scalars(select(Badge).order_by(Badge.points.asc(), Badge.badge_name.asc())).all())


def create_badge(db: Session, payload: BadgeCreateRequest) -> Badge:
    existing = db.scalar(select(Badge).where(Badge.badge_name.ilike(payload.badge_name.strip())))
    if existing is not None:
        raise ConflictException("Badge name already exists", code="BADGE_EXISTS")

    badge = Badge(
        badge_name=payload.badge_name.strip(),
        description=payload.description,
        points=payload.points,
    )
    db.add(badge)
    db.commit()
    db.refresh(badge)
    return badge


def update_badge(db: Session, badge_id: int, payload: BadgeUpdateRequest) -> Badge:
    badge = db.get(Badge, badge_id)
    if badge is None:
        raise NotFoundException("Badge not found", code="BADGE_NOT_FOUND")

    updates = payload.model_dump(exclude_unset=True)
    if "badge_name" in updates and updates["badge_name"] is not None:
        new_name = updates["badge_name"].strip()
        dup = db.scalar(select(Badge).where(Badge.badge_name.ilike(new_name), Badge.badge_id != badge_id))
        if dup is not None:
            raise ConflictException("Badge name already in use", code="BADGE_EXISTS")
        updates["badge_name"] = new_name

    for field, value in updates.items():
        setattr(badge, field, value)

    db.add(badge)
    db.commit()
    db.refresh(badge)
    return badge


def delete_badge(db: Session, badge_id: int) -> None:
    badge = db.get(Badge, badge_id)
    if badge is None:
        raise NotFoundException("Badge not found", code="BADGE_NOT_FOUND")
    db.delete(badge)
    db.commit()


def award_badge_to_user(db: Session, payload: AwardBadgeRequest) -> UserBadge:
    if db.get(User, payload.user_id) is None:
        raise NotFoundException("User not found", code="USER_NOT_FOUND")
    if db.get(Badge, payload.badge_id) is None:
        raise NotFoundException("Badge not found", code="BADGE_NOT_FOUND")

    existing = db.scalar(
        select(UserBadge).where(
            UserBadge.user_id == payload.user_id,
            UserBadge.badge_id == payload.badge_id,
        )
    )
    if existing is not None:
        raise ConflictException("User already has this badge", code="BADGE_ALREADY_AWARDED")

    user_badge = UserBadge(user_id=payload.user_id, badge_id=payload.badge_id)
    db.add(user_badge)
    db.commit()
    db.refresh(user_badge)
    return db.scalar(
        select(UserBadge)
        .options(joinedload(UserBadge.badge))
        .where(UserBadge.user_badge_id == user_badge.user_badge_id)
    )


def list_user_badges(db: Session, user_id: int) -> list[UserBadge]:
    if db.get(User, user_id) is None:
        raise NotFoundException("User not found", code="USER_NOT_FOUND")
    stmt = (
        select(UserBadge)
        .options(joinedload(UserBadge.badge))
        .where(UserBadge.user_id == user_id)
        .order_by(UserBadge.awarded_at.desc())
    )
    return list(db.scalars(stmt).all())
