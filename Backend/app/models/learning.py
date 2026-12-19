from datetime import date, datetime, time, timezone
from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    Date,
    DateTime,
    Enum as SAEnum,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    Time,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import RequestStatus, RequestType, SessionMode, SessionStatus

PKBigInt = BigInteger().with_variant(Integer, "sqlite")


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class LearningRequest(Base):
    __tablename__ = "LEARNING_REQUEST"
    __table_args__ = (
        CheckConstraint("learner_id <> teacher_id", name="ck_request_distinct_users"),
        Index("ix_learning_request_participants", "learner_id", "teacher_id", "request_status"),
    )

    request_id: Mapped[int] = mapped_column(PKBigInt, primary_key=True, autoincrement=True)
    learner_id: Mapped[int] = mapped_column(
        PKBigInt,
        ForeignKey("USER.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    teacher_id: Mapped[int] = mapped_column(
        PKBigInt,
        ForeignKey("USER.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    skill_id: Mapped[int] = mapped_column(
        PKBigInt,
        ForeignKey("SKILL.skill_id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    offered_skill_id: Mapped[int | None] = mapped_column(
        PKBigInt,
        ForeignKey("SKILL.skill_id", ondelete="RESTRICT"),
        nullable=True,
        index=True,
    )
    request_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    request_status: Mapped[RequestStatus] = mapped_column(
        SAEnum(RequestStatus, name="request_status_enum"),
        nullable=False,
        default=RequestStatus.PENDING,
        index=True,
    )
    request_type: Mapped[RequestType] = mapped_column(
        SAEnum(RequestType, name="request_type_enum"),
        nullable=False,
        index=True,
    )
    planned_duration_weeks: Mapped[int | None] = mapped_column(Integer, nullable=True, default=4)
    planned_sessions_per_week: Mapped[int | None] = mapped_column(Integer, nullable=True, default=2)
    planned_sessions_count: Mapped[int | None] = mapped_column(Integer, nullable=True, default=3)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=_utcnow)

    learner: Mapped["User"] = relationship(foreign_keys=[learner_id], back_populates="sent_requests")
    teacher: Mapped["User"] = relationship(foreign_keys=[teacher_id], back_populates="received_requests")
    skill: Mapped["Skill"] = relationship(foreign_keys=[skill_id], back_populates="requested_learning_requests")
    offered_skill: Mapped["Skill | None"] = relationship(
        foreign_keys=[offered_skill_id],
        back_populates="offered_learning_requests",
    )
    sessions: Mapped[list["LearningSession"]] = relationship(
        back_populates="request",
        cascade="all, delete-orphan",
    )
    payments: Mapped[list["Payment"]] = relationship(
        back_populates="request",
        cascade="all, delete-orphan",
    )
    messages: Mapped[list["Message"]] = relationship(
        back_populates="request",
    )


class LearningSession(Base):
    __tablename__ = "LEARNING_SESSION"
    __table_args__ = (
        CheckConstraint("end_time > start_time", name="ck_session_time_order"),
        CheckConstraint("teacher_id <> learner_id", name="ck_session_distinct_users"),
        Index("ix_learning_session_schedule", "session_date", "session_status"),
    )

    session_id: Mapped[int] = mapped_column(PKBigInt, primary_key=True, autoincrement=True)
    request_id: Mapped[int] = mapped_column(
        PKBigInt,
        ForeignKey("LEARNING_REQUEST.request_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    session_skill_id: Mapped[int] = mapped_column(
        PKBigInt,
        ForeignKey("SKILL.skill_id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    teacher_id: Mapped[int] = mapped_column(
        PKBigInt,
        ForeignKey("USER.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    learner_id: Mapped[int] = mapped_column(
        PKBigInt,
        ForeignKey("USER.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    session_date: Mapped[date] = mapped_column(Date, nullable=False)
    start_time: Mapped[time] = mapped_column(Time, nullable=False)
    end_time: Mapped[time] = mapped_column(Time, nullable=False)
    session_status: Mapped[SessionStatus] = mapped_column(
        SAEnum(SessionStatus, name="session_status_enum"),
        nullable=False,
        default=SessionStatus.SCHEDULED,
    )
    session_mode: Mapped[SessionMode] = mapped_column(
        SAEnum(SessionMode, name="session_mode_enum"),
        nullable=False,
        default=SessionMode.ONLINE,
    )
    meeting_link: Mapped[str | None] = mapped_column(String(500), nullable=True)
    meeting_location: Mapped[str | None] = mapped_column(String(255), nullable=True)
    timezone: Mapped[str] = mapped_column(String(64), nullable=False, default="UTC")
    confirmation_expires_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=_utcnow)

    request: Mapped["LearningRequest"] = relationship(back_populates="sessions")
    session_skill: Mapped["Skill"] = relationship(foreign_keys=[session_skill_id], back_populates="sessions")
    teacher: Mapped["User"] = relationship(foreign_keys=[teacher_id], back_populates="teaching_sessions")
    learner: Mapped["User"] = relationship(foreign_keys=[learner_id], back_populates="learning_sessions")
    reviews: Mapped[list["Review"]] = relationship(
        back_populates="session",
        cascade="all, delete-orphan",
    )
