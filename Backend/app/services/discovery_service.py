from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.models.communication import Review
from app.models.enums import ProficiencyLevel, SkillType, UserRole
from app.models.skill import Skill
from app.models.user import User, UserSkill
from app.schemas.skill import TutorProfileOut, UserSkillOut


def search_tutors(
    db: Session,
    current_user_id: int,
    skill_id: int | None = None,
    category: str | None = None,
    proficiency_level: ProficiencyLevel | None = None,
    offered_skill_id: int | None = None,
    compatible_swap_only: bool = False,
) -> list[TutorProfileOut]:
    """Find users who teach matching skills and optionally check SWAP compatibility."""
    stmt = (
        select(User)
        .join(UserSkill, UserSkill.user_id == User.user_id)
        .join(Skill, Skill.skill_id == UserSkill.skill_id)
        .where(
            UserSkill.skill_type == SkillType.TEACHING,
            User.user_id != current_user_id,
            User.role != UserRole.ADMIN,
        )
        .options(joinedload(User.skills).joinedload(UserSkill.skill))
        .distinct()
    )

    if skill_id is not None:
        stmt = stmt.where(UserSkill.skill_id == skill_id)
    if category:
        stmt = stmt.where(Skill.category.ilike(f"%{category.strip()}%"))
    if proficiency_level is not None:
        stmt = stmt.where(UserSkill.proficiency_level == proficiency_level)

    tutors = list(db.scalars(stmt).unique().all())
    if not tutors:
        return []

    current_user_teaching_ids = set(
        db.scalars(
            select(UserSkill.skill_id).where(
                UserSkill.user_id == current_user_id,
                UserSkill.skill_type == SkillType.TEACHING,
            )
        ).all()
    )

    tutor_ids = [t.user_id for t in tutors]
    rating_rows = db.execute(
        select(Review.reviewee_id, func.avg(Review.rating), func.count(Review.review_id))
        .where(Review.reviewee_id.in_(tutor_ids))
        .group_by(Review.reviewee_id)
    ).all()
    ratings_map = {
        row[0]: (round(float(row[1]), 2), int(row[2]))
        for row in rating_rows
    }

    results: list[TutorProfileOut] = []
    for tutor in tutors:
        teaching = [UserSkillOut.model_validate(s) for s in tutor.skills if s.skill_type == SkillType.TEACHING]
        learning = [UserSkillOut.model_validate(s) for s in tutor.skills if s.skill_type == SkillType.LEARNING]
        tutor_learning_ids = {s.skill_id for s in learning}

        if offered_skill_id is not None:
            is_compatible = (
                offered_skill_id in current_user_teaching_ids and offered_skill_id in tutor_learning_ids
            )
        else:
            is_compatible = bool(current_user_teaching_ids & tutor_learning_ids)

        if compatible_swap_only and not is_compatible:
            continue

        avg_rating, review_count = ratings_map.get(tutor.user_id, (None, 0))
        results.append(
            TutorProfileOut(
                user_id=tutor.user_id,
                name=tutor.name,
                bio=tutor.bio,
                location=tutor.location,
                teaching_skills=teaching,
                learning_skills=learning,
                average_rating=avg_rating,
                review_count=review_count,
                is_swap_compatible=is_compatible,
            )
        )

    return results
