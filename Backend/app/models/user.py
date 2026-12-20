from datetime import datetime, time, timezone
from decimal import Decimal
from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    Enum as SAEnum,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    Time,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import DayOfWeek, ProficiencyLevel, SkillType, UserRole

PKBigInt = BigInteger().with_variant(Integer, "sqlite")


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "USER"

    user_id: Mapped[int] = mapped_column(PKBigInt, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False, unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    bio: Mapped[str | None] = mapped_column(Text, nullable=True)
    location: Mapped[str | None] = mapped_column(String(150), nullable=True, index=True)
    role: Mapped[UserRole] = mapped_column(
        SAEnum(UserRole, name="user_role_enum"),
        nullable=False,
        default=UserRole.USER,
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=_utcnow,
        onupdate=_utcnow,
    )

    skills: Mapped[list["UserSkill"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
    )
    availabilities: Mapped[list["UserAvailability"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
    )
    sent_requests: Mapped[list["LearningRequest"]] = relationship(
        foreign_keys="LearningRequest.learner_id",
        back_populates="learner",
    )
    received_requests: Mapped[list["LearningRequest"]] = relationship(
        foreign_keys="LearningRequest.teacher_id",
        back_populates="teacher",
    )
    teaching_sessions: Mapped[list["LearningSession"]] = relationship(
        foreign_keys="LearningSession.teacher_id",
        back_populates="teacher",
    )
    learning_sessions: Mapped[list["LearningSession"]] = relationship(
        foreign_keys="LearningSession.learner_id",
        back_populates="learner",
    )
    payments_made: Mapped[list["Payment"]] = relationship(
        foreign_keys="Payment.payer_id",
        back_populates="payer",
    )
    payments_received: Mapped[list["Payment"]] = relationship(
        foreign_keys="Payment.payee_id",
        back_populates="payee",
    )
    sent_messages: Mapped[list["Message"]] = relationship(
        foreign_keys="Message.sender_id",
        back_populates="sender",
    )
    received_messages: Mapped[list["Message"]] = relationship(
        foreign_keys="Message.receiver_id",
        back_populates="receiver",
    )
    reviews_given: Mapped[list["Review"]] = relationship(
        foreign_keys="Review.reviewer_id",
        back_populates="reviewer",
    )
    reviews_received: Mapped[list["Review"]] = relationship(
        foreign_keys="Review.reviewee_id",
        back_populates="reviewee",
    )
    user_badges: Mapped[list["UserBadge"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
    )


class UserSkill(Base):
    __tablename__ = "USER_SKILL"
    __table_args__ = (
        UniqueConstraint("user_id", "skill_id", "skill_type", name="uq_user_skill_type"),
        Index("ix_user_skill_lookup", "skill_id", "skill_type", "proficiency_level"),
    )

    user_skill_id: Mapped[int] = mapped_column(PKBigInt, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        PKBigInt,
        ForeignKey("USER.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    skill_id: Mapped[int] = mapped_column(
        PKBigInt,
        ForeignKey("SKILL.skill_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    skill_type: Mapped[SkillType] = mapped_column(
        SAEnum(SkillType, name="skill_type_enum"),
        nullable=False,
    )
    proficiency_level: Mapped[ProficiencyLevel] = mapped_column(
        SAEnum(ProficiencyLevel, name="proficiency_level_enum"),
        nullable=False,
    )
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    price: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=_utcnow)

    user: Mapped["User"] = relationship(back_populates="skills")
    skill: Mapped["Skill"] = relationship(back_populates="user_skills")


class UserAvailability(Base):
    __tablename__ = "USER_AVAILABILITY"
    __table_args__ = (
        CheckConstraint("end_time > start_time", name="ck_availability_time_order"),
        Index("ix_user_availability_user_day", "user_id", "day_of_week"),
    )

    availability_id: Mapped[int] = mapped_column(PKBigInt, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        PKBigInt,
        ForeignKey("USER.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    day_of_week: Mapped[DayOfWeek] = mapped_column(
        SAEnum(DayOfWeek, name="day_of_week_enum"),
        nullable=False,
    )
    start_time: Mapped[time] = mapped_column(Time, nullable=False)
    end_time: Mapped[time] = mapped_column(Time, nullable=False)
    timezone: Mapped[str] = mapped_column(String(64), nullable=False, default="UTC")

    user: Mapped["User"] = relationship(back_populates="availabilities")
