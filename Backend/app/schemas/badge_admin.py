from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, Field

from app.models.enums import UserRole
from app.schemas.common import ORMModel


class BadgeCreateRequest(BaseModel):
    badge_name: str = Field(min_length=2, max_length=100)
    description: str | None = None
    points: int = Field(default=0, ge=0)


class BadgeUpdateRequest(BaseModel):
    badge_name: str | None = Field(default=None, min_length=2, max_length=100)
    description: str | None = None
    points: int | None = Field(default=None, ge=0)


class BadgeOut(ORMModel):
    badge_id: int
    badge_name: str
    description: str | None
    points: int


class AwardBadgeRequest(BaseModel):
    user_id: int = Field(gt=0)
    badge_id: int = Field(gt=0)


class UserBadgeOut(ORMModel):
    user_badge_id: int
    user_id: int
    badge_id: int
    awarded_at: datetime
    badge: BadgeOut


class AdminUserRoleUpdate(BaseModel):
    role: UserRole


class AdminStatsOut(BaseModel):
    total_users: int
    total_skills: int
    total_requests: int
    swap_requests: int
    paid_requests: int
    scheduled_sessions: int
    completed_sessions: int
    successful_payments: int
    total_revenue: Decimal


class CourseRewardRuleUpdate(BaseModel):
    reward_points: int = Field(ge=0, le=10000)
    active: bool = True


class CourseRewardRuleOut(BaseModel):
    skill_id: int
    skill_name: str
    category: str | None
    reward_points: int
    active: bool
