from datetime import datetime, timezone
from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    Enum as SAEnum,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import BadgeLevel, ProficiencyLevel

PKBigInt = BigInteger().with_variant(Integer, "sqlite")


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Badge(Base):
    __tablename__ = "BADGE"
    __table_args__ = (
        CheckConstraint("points >= 0", name="ck_badge_nonnegative_points"),
    )

    badge_id: Mapped[int] = mapped_column(PKBigInt, primary_key=True, autoincrement=True)
    badge_name: Mapped[str] = mapped_column(String(100), nullable=False, unique=True, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    points: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    skill_id: Mapped[int | None] = mapped_column(
        PKBigInt,
        ForeignKey("SKILL.skill_id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    badge_level: Mapped[BadgeLevel | None] = mapped_column(
        SAEnum(BadgeLevel, name="badge_level_enum"),
        nullable=True,
    )

    user_badges: Mapped[list["UserBadge"]] = relationship(
        back_populates="badge",
        cascade="all, delete-orphan",
    )


class UserBadge(Base):
    __tablename__ = "USER_BADGE"
    __table_args__ = (
        UniqueConstraint("user_id", "badge_id", name="uq_user_badge"),
    )

    user_badge_id: Mapped[int] = mapped_column(PKBigInt, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        PKBigInt,
        ForeignKey("USER.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    badge_id: Mapped[int] = mapped_column(
        PKBigInt,
        ForeignKey("BADGE.badge_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    achieved_proficiency: Mapped[ProficiencyLevel | None] = mapped_column(
        SAEnum(ProficiencyLevel, name="achieved_proficiency_enum"),
        nullable=True,
    )
    awarded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=_utcnow)

    user: Mapped["User"] = relationship(back_populates="user_badges")
    badge: Mapped["Badge"] = relationship(back_populates="user_badges")
