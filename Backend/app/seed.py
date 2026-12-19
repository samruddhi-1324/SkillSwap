"""Idempotent seed script for SkillSwap skill catalog and badges (no demo users)."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.badge import Badge
from app.models.skill import Skill


def _get_or_create_skill(db: Session, skill_name: str, category: str, description: str) -> Skill:
    skill = db.scalar(select(Skill).where(Skill.skill_name == skill_name))
    if skill is None:
        skill = Skill(skill_name=skill_name, category=category, description=description)
        db.add(skill)
        db.flush()
    return skill


def _ensure_badge(db: Session, badge_name: str, description: str, points: int) -> None:
    existing = db.scalar(select(Badge).where(Badge.badge_name == badge_name))
    if existing is None:
        db.add(Badge(badge_name=badge_name, description=description, points=points))


def seed_database(db: Session) -> None:
    """Populate default skill catalog and badges without creating demo users."""
    _get_or_create_skill(db, "Python", "Software Engineering", "Python programming and backend APIs")
    _get_or_create_skill(db, "Java", "Software Engineering", "Object-oriented Java development")
    _get_or_create_skill(db, "Web Development", "Software Engineering", "Modern frontend and backend web apps")
    _get_or_create_skill(db, "Figma", "Design & UI/UX", "UI design, auto-layout, and prototyping")
    _get_or_create_skill(db, "Graphic Designing", "Design & UI/UX", "Visual design, typography, and branding")
    _get_or_create_skill(db, "Photography", "Photography & Video", "Camera fundamentals, lighting, and composition")
    _get_or_create_skill(db, "Spanish", "Languages", "Conversational Spanish and pronunciation")
    _get_or_create_skill(db, "Ceramics", "Crafts & Ceramics", "Hand-building and clay basics")

    _ensure_badge(db, "First Session", "Completed your first learning or teaching session", 50)
    _ensure_badge(db, "Active Teacher", "Taught multiple sessions on SkillSwap", 100)
    _ensure_badge(db, "Dedicated Learner", "Completed multiple learning sessions", 100)
    _ensure_badge(db, "Skill Exchanger", "Completed both directions of a SWAP exchange", 150)

    db.commit()


if __name__ == "__main__":
    with SessionLocal() as session:
        seed_database(session)
    print("SkillSwap catalog and badges seeded (0 demo users).")
