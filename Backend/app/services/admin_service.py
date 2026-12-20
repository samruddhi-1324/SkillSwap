from decimal import Decimal
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import NotFoundException
from app.models.badge import UserBadge
from app.models.communication import Review
from app.models.enums import PaymentStatus, RequestType, SessionStatus, UserRole
from app.models.learning import LearningRequest, LearningSession
from app.models.payment import Payment
from app.models.skill import Skill
from app.models.user import User
from app.schemas.badge_admin import (
    AdminAwardedBadgeOut,
    AdminReviewOut,
    AdminStatsOut,
    CourseRewardRuleOut,
    CourseRewardRuleUpdate,
)

_course_reward_rules: dict[int, tuple[int, bool]] = {}


def get_platform_stats(db: Session) -> AdminStatsOut:
    total_users = db.scalar(select(func.count(User.user_id))) or 0
    total_skills = db.scalar(select(func.count(Skill.skill_id))) or 0
    total_requests = db.scalar(select(func.count(LearningRequest.request_id))) or 0
    swap_requests = (
        db.scalar(
            select(func.count(LearningRequest.request_id)).where(
                LearningRequest.request_type == RequestType.SWAP
            )
        )
        or 0
    )
    paid_requests = (
        db.scalar(
            select(func.count(LearningRequest.request_id)).where(
                LearningRequest.request_type == RequestType.PAID
            )
        )
        or 0
    )
    scheduled_sessions = (
        db.scalar(
            select(func.count(LearningSession.session_id)).where(
                LearningSession.session_status == SessionStatus.SCHEDULED
            )
        )
        or 0
    )
    completed_sessions = (
        db.scalar(
            select(func.count(LearningSession.session_id)).where(
                LearningSession.session_status == SessionStatus.COMPLETED
            )
        )
        or 0
    )
    successful_payments = (
        db.scalar(
            select(func.count(Payment.payment_id)).where(
                Payment.payment_status == PaymentStatus.SUCCESS
            )
        )
        or 0
    )
    total_revenue = db.scalar(
        select(func.coalesce(func.sum(Payment.amount), 0)).where(
            Payment.payment_status == PaymentStatus.SUCCESS
        )
    )

    return AdminStatsOut(
        total_users=int(total_users),
        total_skills=int(total_skills),
        total_requests=int(total_requests),
        swap_requests=int(swap_requests),
        paid_requests=int(paid_requests),
        scheduled_sessions=int(scheduled_sessions),
        completed_sessions=int(completed_sessions),
        successful_payments=int(successful_payments),
        total_revenue=Decimal(total_revenue or 0),
    )


def list_all_users(db: Session) -> list[User]:
    return list(db.scalars(select(User).order_by(User.created_at.desc())).all())


def update_user_role(db: Session, user_id: int, role: UserRole) -> User:
    user = db.get(User, user_id)
    if user is None:
        raise NotFoundException("User not found", code="USER_NOT_FOUND")
    user.role = role
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def list_all_requests(db: Session) -> list[LearningRequest]:
    return list(db.scalars(select(LearningRequest).order_by(LearningRequest.created_at.desc())).all())


def list_all_sessions(db: Session) -> list[LearningSession]:
    return list(db.scalars(select(LearningSession).order_by(LearningSession.created_at.desc())).all())


def list_all_payments(db: Session) -> list[Payment]:
    return list(db.scalars(select(Payment).order_by(Payment.created_at.desc())).all())


def list_all_reviews(db: Session) -> list[AdminReviewOut]:
    reviews = list(db.scalars(select(Review).order_by(Review.created_at.desc())).all())
    if not reviews:
        return []
    user_ids = {r.reviewer_id for r in reviews} | {r.reviewee_id for r in reviews}
    names = {
        u.user_id: u.name
        for u in db.scalars(select(User).where(User.user_id.in_(user_ids))).all()
    }
    return [
        AdminReviewOut(
            review_id=r.review_id,
            session_id=r.session_id,
            reviewer_id=r.reviewer_id,
            reviewer_name=names.get(r.reviewer_id, f"User #{r.reviewer_id}"),
            reviewee_id=r.reviewee_id,
            reviewee_name=names.get(r.reviewee_id, f"User #{r.reviewee_id}"),
            rating=r.rating,
            comment=r.comment,
            created_at=r.created_at,
        )
        for r in reviews
    ]


def list_all_user_badges(db: Session) -> list[AdminAwardedBadgeOut]:
    rows = list(
        db.scalars(
            select(UserBadge)
            .options(joinedload(UserBadge.badge), joinedload(UserBadge.user))
            .order_by(UserBadge.awarded_at.desc())
        ).all()
    )
    return [
        AdminAwardedBadgeOut(
            user_badge_id=ub.user_badge_id,
            user_id=ub.user_id,
            user_name=ub.user.name if ub.user else f"User #{ub.user_id}",
            badge_id=ub.badge_id,
            badge_name=ub.badge.badge_name if ub.badge else f"Badge #{ub.badge_id}",
            badge_level=ub.badge.badge_level if ub.badge else None,
            achieved_proficiency=ub.achieved_proficiency,
            awarded_at=ub.awarded_at,
        )
        for ub in rows
    ]


def list_course_reward_rules(db: Session) -> list[CourseRewardRuleOut]:
    skills = list(db.scalars(select(Skill).order_by(Skill.skill_name.asc())).all())
    results: list[CourseRewardRuleOut] = []
    for sk in skills:
        pts, active = _course_reward_rules.get(sk.skill_id, (50, True))
        results.append(
            CourseRewardRuleOut(
                skill_id=sk.skill_id,
                skill_name=sk.skill_name,
                category=sk.category,
                reward_points=pts,
                active=active,
            )
        )
    return results


def update_course_reward_rule(
    db: Session,
    skill_id: int,
    payload: CourseRewardRuleUpdate,
) -> CourseRewardRuleOut:
    skill = db.get(Skill, skill_id)
    if skill is None:
        raise NotFoundException("Skill not found", code="SKILL_NOT_FOUND")
    _course_reward_rules[skill_id] = (payload.reward_points, payload.active)
    return CourseRewardRuleOut(
        skill_id=skill.skill_id,
        skill_name=skill.skill_name,
        category=skill.category,
        reward_points=payload.reward_points,
        active=payload.active,
    )
