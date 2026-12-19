from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.middleware.auth import require_admin
from app.models.user import User
from app.schemas.auth import UserOut
from app.schemas.badge_admin import (
    AdminAwardedBadgeOut,
    AdminReviewOut,
    AdminStatsOut,
    AdminUserRoleUpdate,
    CourseRewardRuleOut,
    CourseRewardRuleUpdate,
)
from app.schemas.learning import LearningRequestOut, LearningSessionOut
from app.schemas.payment import PaymentOut
from app.services import admin_service

router = APIRouter(prefix="/admin", tags=["Admin Dashboard"])


@router.get("/stats", response_model=AdminStatsOut)
def get_stats(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminStatsOut:
    return admin_service.get_platform_stats(db)


@router.get("/users", response_model=list[UserOut])
def list_users(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[UserOut]:
    return [UserOut.model_validate(u) for u in admin_service.list_all_users(db)]


@router.patch("/users/{user_id}/role", response_model=UserOut)
def update_user_role(
    user_id: int,
    payload: AdminUserRoleUpdate,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> UserOut:
    return UserOut.model_validate(admin_service.update_user_role(db, user_id, payload.role))


@router.get("/requests", response_model=list[LearningRequestOut])
def list_requests(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[LearningRequestOut]:
    return [LearningRequestOut.model_validate(r) for r in admin_service.list_all_requests(db)]


@router.get("/sessions", response_model=list[LearningSessionOut])
def list_sessions(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[LearningSessionOut]:
    return [LearningSessionOut.model_validate(s) for s in admin_service.list_all_sessions(db)]


@router.get("/payments", response_model=list[PaymentOut])
def list_payments(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[PaymentOut]:
    return [PaymentOut.model_validate(p) for p in admin_service.list_all_payments(db)]


@router.get("/reviews", response_model=list[AdminReviewOut])
def list_reviews(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[AdminReviewOut]:
    return admin_service.list_all_reviews(db)


@router.get("/user-badges", response_model=list[AdminAwardedBadgeOut])
def list_user_badges(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[AdminAwardedBadgeOut]:
    return admin_service.list_all_user_badges(db)


@router.get("/course-rewards", response_model=list[CourseRewardRuleOut])
def list_course_rewards(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[CourseRewardRuleOut]:
    return admin_service.list_course_reward_rules(db)


@router.put("/course-rewards/{skill_id}", response_model=CourseRewardRuleOut)
def update_course_reward(
    skill_id: int,
    payload: CourseRewardRuleUpdate,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> CourseRewardRuleOut:
    return admin_service.update_course_reward_rule(db, skill_id, payload)
