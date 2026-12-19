from sqlalchemy import BigInteger, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

PKBigInt = BigInteger().with_variant(Integer, "sqlite")


class Skill(Base):
    __tablename__ = "SKILL"

    skill_id: Mapped[int] = mapped_column(PKBigInt, primary_key=True, autoincrement=True)
    skill_name: Mapped[str] = mapped_column(String(100), nullable=False, unique=True, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    category: Mapped[str | None] = mapped_column(String(100), nullable=True, index=True)

    user_skills: Mapped[list["UserSkill"]] = relationship(
        back_populates="skill",
        cascade="all, delete-orphan",
    )
    requested_learning_requests: Mapped[list["LearningRequest"]] = relationship(
        foreign_keys="LearningRequest.skill_id",
        back_populates="skill",
    )
    offered_learning_requests: Mapped[list["LearningRequest"]] = relationship(
        foreign_keys="LearningRequest.offered_skill_id",
        back_populates="offered_skill",
    )
    sessions: Mapped[list["LearningSession"]] = relationship(
        foreign_keys="LearningSession.session_skill_id",
        back_populates="session_skill",
    )
