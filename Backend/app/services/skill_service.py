from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import AppException, ConflictException, ForbiddenException, NotFoundException
from app.models.enums import SkillType
from app.models.skill import Skill
from app.models.user import UserSkill
from app.schemas.skill import (
    SkillCreateRequest,
    SkillUpdateRequest,
    UserSkillCreateRequest,
    UserSkillUpdateRequest,
)

CATEGORY_SUBCATEGORIES: dict[str, list[str]] = {
    "Design & UI/UX": ["Figma", "Graphic Designing", "UX Research", "Prototyping", "UI Systems"],
    "Design": ["Figma", "Graphic Designing", "UX Research", "Prototyping", "UI Systems"],
    "Photography & Video": ["Photography", "Video Editing", "Portrait Lighting", "Color Grading"],
    "Media": ["Photography", "Video Editing", "Portrait Lighting", "Color Grading"],
    "Languages": ["Spanish", "French", "Japanese", "Public Speaking"],
    "Crafts & Ceramics": ["Ceramics", "Pottery", "Woodworking", "Sketching"],
    "Software Engineering": ["Python", "Java", "Web Development", "React", "SQL & Databases"],
    "Programming": ["Python", "Java", "Web Development", "React", "SQL & Databases"],
    "Data & Analytics": ["Data Analysis", "Excel & BI", "Machine Learning", "SQL Analytics"],
    "Music & Audio": ["Guitar", "Piano", "Music Production", "Audio Mixing"],
    "Business & Marketing": ["Product Strategy", "Digital Marketing", "SEO", "Copywriting"],
}


def validate_skill_category_pair(skill_name: str, category: str | None) -> None:
    """Reject known skills placed into an incompatible category (e.g. Java under Photography & Video)."""
    if not category:
        return
    normalized_skill = skill_name.strip().lower()
    normalized_cat = category.strip()

    known_categories_for_skill = [
        cat
        for cat, subs in CATEGORY_SUBCATEGORIES.items()
        if any(s.lower() == normalized_skill for s in subs)
    ]
    if known_categories_for_skill and normalized_cat not in known_categories_for_skill:
        raise AppException(
            f"Skill '{skill_name}' cannot belong to category '{category}'",
            code="INVALID_SKILL_CATEGORY",
        )


def get_category_subcategories() -> dict[str, list[str]]:
    return {
        k: v
        for k, v in CATEGORY_SUBCATEGORIES.items()
        if k not in ("Design", "Media", "Programming")
    }


def list_skills(db: Session, search: str | None = None, category: str | None = None) -> list[Skill]:
    stmt = select(Skill)
    if search:
        stmt = stmt.where(Skill.skill_name.ilike(f"%{search.strip()}%"))
    if category:
        stmt = stmt.where(Skill.category.ilike(f"%{category.strip()}%"))
    stmt = stmt.order_by(Skill.skill_name.asc())
    return list(db.scalars(stmt).all())


def create_skill(db: Session, payload: SkillCreateRequest) -> Skill:
    validate_skill_category_pair(payload.skill_name, payload.category)
    existing = db.scalar(select(Skill).where(Skill.skill_name.ilike(payload.skill_name.strip())))
    if existing is not None:
        raise ConflictException("Skill already exists", code="SKILL_EXISTS")

    skill = Skill(
        skill_name=payload.skill_name.strip(),
        description=payload.description,
        category=payload.category.strip() if payload.category else None,
    )
    db.add(skill)
    db.commit()
    db.refresh(skill)
    return skill


def update_skill(db: Session, skill_id: int, payload: SkillUpdateRequest) -> Skill:
    skill = db.get(Skill, skill_id)
    if skill is None:
        raise NotFoundException("Skill not found", code="SKILL_NOT_FOUND")

    updates = payload.model_dump(exclude_unset=True)
    target_name = updates.get("skill_name", skill.skill_name)
    target_category = updates.get("category", skill.category)
    if target_name is not None:
        validate_skill_category_pair(target_name, target_category)

    if "skill_name" in updates and updates["skill_name"] is not None:
        new_name = updates["skill_name"].strip()
        dup = db.scalar(
            select(Skill).where(Skill.skill_name.ilike(new_name), Skill.skill_id != skill_id)
        )
        if dup is not None:
            raise ConflictException("Skill name already in use", code="SKILL_EXISTS")
        updates["skill_name"] = new_name

    for field, value in updates.items():
        setattr(skill, field, value)

    db.add(skill)
    db.commit()
    db.refresh(skill)
    return skill


def delete_skill(db: Session, skill_id: int) -> None:
    skill = db.get(Skill, skill_id)
    if skill is None:
        raise NotFoundException("Skill not found", code="SKILL_NOT_FOUND")
    db.delete(skill)
    db.commit()


def list_user_skills(db: Session, user_id: int, skill_type: SkillType | None = None) -> list[UserSkill]:
    stmt = (
        select(UserSkill)
        .options(joinedload(UserSkill.skill))
        .where(UserSkill.user_id == user_id)
    )
    if skill_type is not None:
        stmt = stmt.where(UserSkill.skill_type == skill_type)
    stmt = stmt.order_by(UserSkill.created_at.desc())
    return list(db.scalars(stmt).all())


def add_user_skill(db: Session, user_id: int, payload: UserSkillCreateRequest) -> UserSkill:
    skill = None
    if payload.skill_id is not None:
        skill = db.get(Skill, payload.skill_id)
        if skill is None:
            raise NotFoundException("Skill not found", code="SKILL_NOT_FOUND")
    elif payload.custom_skill_name and payload.custom_skill_name.strip():
        skill_name = payload.custom_skill_name.strip()
        category = payload.custom_category.strip() if payload.custom_category else None
        validate_skill_category_pair(skill_name, category)
        skill = db.scalar(select(Skill).where(Skill.skill_name.ilike(skill_name)))
        if skill is None:
            skill = Skill(
                skill_name=skill_name,
                category=category,
                description=payload.description.strip() if payload.description else None,
            )
            db.add(skill)
            db.flush()
    else:
        raise AppException("Either skill_id or custom_skill_name is required", code="SKILL_REQUIRED")

    existing = db.scalar(
        select(UserSkill).where(
            UserSkill.user_id == user_id,
            UserSkill.skill_id == skill.skill_id,
            UserSkill.skill_type == payload.skill_type,
        )
    )
    if existing is not None:
        raise ConflictException(
            "User already has this skill registered for the selected skill_type",
            code="USER_SKILL_EXISTS",
        )

    user_skill = UserSkill(
        user_id=user_id,
        skill_id=skill.skill_id,
        skill_type=payload.skill_type,
        proficiency_level=payload.proficiency_level,
        description=payload.description.strip() if payload.description else None,
        price=payload.price if payload.skill_type == SkillType.TEACHING else None,
    )
    db.add(user_skill)
    db.commit()
    db.refresh(user_skill)
    return db.scalar(
        select(UserSkill).options(joinedload(UserSkill.skill)).where(UserSkill.user_skill_id == user_skill.user_skill_id)
    )


def update_user_skill(
    db: Session,
    user_id: int,
    user_skill_id: int,
    payload: UserSkillUpdateRequest,
) -> UserSkill:
    user_skill = db.scalar(
        select(UserSkill).options(joinedload(UserSkill.skill)).where(UserSkill.user_skill_id == user_skill_id)
    )
    if user_skill is None:
        raise NotFoundException("User skill not found", code="USER_SKILL_NOT_FOUND")
    if user_skill.user_id != user_id:
        raise ForbiddenException("Cannot modify another user's skills")

    user_skill.proficiency_level = payload.proficiency_level
    if payload.description is not None:
        user_skill.description = payload.description.strip() or None
    if user_skill.skill_type == SkillType.TEACHING and "price" in payload.model_fields_set:
        user_skill.price = payload.price
    db.add(user_skill)
    db.commit()
    db.refresh(user_skill)
    return user_skill


def delete_user_skill(db: Session, user_id: int, user_skill_id: int) -> None:
    user_skill = db.get(UserSkill, user_skill_id)
    if user_skill is None:
        raise NotFoundException("User skill not found", code="USER_SKILL_NOT_FOUND")
    if user_skill.user_id != user_id:
        raise ForbiddenException("Cannot delete another user's skills")

    db.delete(user_skill)
    db.commit()
