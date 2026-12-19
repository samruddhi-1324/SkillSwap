from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.middleware.auth import get_current_user, require_admin
from app.models.enums import SkillType
from app.models.user import User
from app.schemas.common import MessageResponse
from app.schemas.skill import (
    SkillCreateRequest,
    SkillOut,
    SkillUpdateRequest,
    UserSkillCreateRequest,
    UserSkillOut,
    UserSkillUpdateRequest,
)
from app.services import skill_service

router = APIRouter(tags=["Skills"])


@router.get("/skills/categories", response_model=dict[str, list[str]])
def list_skill_categories() -> dict[str, list[str]]:
    return skill_service.get_category_subcategories()


@router.get("/skills", response_model=list[SkillOut])
def list_skills(
    search: str | None = Query(default=None),
    category: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[SkillOut]:
    skills = skill_service.list_skills(db, search=search, category=category)
    return [SkillOut.model_validate(s) for s in skills]


@router.post("/skills", response_model=SkillOut, status_code=status.HTTP_201_CREATED)
def create_skill(
    payload: SkillCreateRequest,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> SkillOut:
    return SkillOut.model_validate(skill_service.create_skill(db, payload))


@router.put("/skills/{skill_id}", response_model=SkillOut)
def update_skill(
    skill_id: int,
    payload: SkillUpdateRequest,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> SkillOut:
    return SkillOut.model_validate(skill_service.update_skill(db, skill_id, payload))


@router.delete("/skills/{skill_id}", response_model=MessageResponse)
def delete_skill(
    skill_id: int,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> MessageResponse:
    skill_service.delete_skill(db, skill_id)
    return MessageResponse(message="Skill deleted")


@router.get("/user-skills", response_model=list[UserSkillOut])
def get_my_skills(
    skill_type: SkillType | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[UserSkillOut]:
    items = skill_service.list_user_skills(db, current_user.user_id, skill_type=skill_type)
    return [UserSkillOut.model_validate(i) for i in items]


@router.get("/user-skills/users/{user_id}", response_model=list[UserSkillOut])
def get_user_skills(
    user_id: int,
    skill_type: SkillType | None = Query(default=None),
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[UserSkillOut]:
    items = skill_service.list_user_skills(db, user_id, skill_type=skill_type)
    return [UserSkillOut.model_validate(i) for i in items]


@router.post("/user-skills", response_model=UserSkillOut, status_code=status.HTTP_201_CREATED)
def add_my_skill(
    payload: UserSkillCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserSkillOut:
    return UserSkillOut.model_validate(skill_service.add_user_skill(db, current_user.user_id, payload))


@router.put("/user-skills/{user_skill_id}", response_model=UserSkillOut)
def update_my_skill(
    user_skill_id: int,
    payload: UserSkillUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserSkillOut:
    return UserSkillOut.model_validate(
        skill_service.update_user_skill(db, current_user.user_id, user_skill_id, payload)
    )


@router.delete("/user-skills/{user_skill_id}", response_model=MessageResponse)
def delete_my_skill(
    user_skill_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    skill_service.delete_user_skill(db, current_user.user_id, user_skill_id)
    return MessageResponse(message="User skill removed")
