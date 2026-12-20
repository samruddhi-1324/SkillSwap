from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, Field

from app.models.enums import ProficiencyLevel, SkillType
from app.schemas.common import ORMModel


class SkillCreateRequest(BaseModel):
    skill_name: str = Field(min_length=2, max_length=100)
    description: str | None = None
    category: str | None = Field(default=None, max_length=100)


class SkillUpdateRequest(BaseModel):
    skill_name: str | None = Field(default=None, min_length=2, max_length=100)
    description: str | None = None
    category: str | None = Field(default=None, max_length=100)


class SkillOut(ORMModel):
    skill_id: int
    skill_name: str
    description: str | None
    category: str | None


class UserSkillCreateRequest(BaseModel):
    skill_id: int | None = Field(default=None, gt=0)
    custom_skill_name: str | None = Field(default=None, min_length=2, max_length=100)
    custom_category: str | None = Field(default=None, max_length=100)
    skill_type: SkillType
    proficiency_level: ProficiencyLevel
    description: str | None = None
    price: Decimal | None = Field(default=None, ge=0)


class UserSkillUpdateRequest(BaseModel):
    proficiency_level: ProficiencyLevel
    description: str | None = None
    price: Decimal | None = Field(default=None, ge=0)


class UserSkillOut(ORMModel):
    user_skill_id: int
    user_id: int
    skill_id: int
    skill_type: SkillType
    proficiency_level: ProficiencyLevel
    description: str | None = None
    price: Decimal | None = None
    created_at: datetime
    skill: SkillOut


class TutorProfileOut(BaseModel):
    user_id: int
    name: str
    bio: str | None
    location: str | None
    teaching_skills: list[UserSkillOut]
    learning_skills: list[UserSkillOut]
    average_rating: float | None
    review_count: int
    is_swap_compatible: bool = False
