from datetime import datetime, timezone
from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    SmallInteger,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

PKBigInt = BigInteger().with_variant(Integer, "sqlite")


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Message(Base):
    __tablename__ = "MESSAGE"
    __table_args__ = (
        CheckConstraint("sender_id <> receiver_id", name="ck_message_distinct_users"),
        Index("ix_message_conversation", "sender_id", "receiver_id", "sent_at"),
    )

    message_id: Mapped[int] = mapped_column(PKBigInt, primary_key=True, autoincrement=True)
    sender_id: Mapped[int] = mapped_column(
        PKBigInt,
        ForeignKey("USER.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    receiver_id: Mapped[int] = mapped_column(
        PKBigInt,
        ForeignKey("USER.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    request_id: Mapped[int | None] = mapped_column(
        PKBigInt,
        ForeignKey("LEARNING_REQUEST.request_id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    message_content: Mapped[str] = mapped_column(Text, nullable=False)
    sent_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=_utcnow)
    is_read: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    sender: Mapped["User"] = relationship(foreign_keys=[sender_id], back_populates="sent_messages")
    receiver: Mapped["User"] = relationship(foreign_keys=[receiver_id], back_populates="received_messages")
    request: Mapped["LearningRequest | None"] = relationship(back_populates="messages")


class Review(Base):
    __tablename__ = "REVIEW"
    __table_args__ = (
        UniqueConstraint("session_id", "reviewer_id", name="uq_review_session_reviewer"),
        CheckConstraint("rating >= 1 AND rating <= 5", name="ck_review_rating_range"),
        CheckConstraint("reviewer_id <> reviewee_id", name="ck_review_distinct_users"),
    )

    review_id: Mapped[int] = mapped_column(PKBigInt, primary_key=True, autoincrement=True)
    session_id: Mapped[int] = mapped_column(
        PKBigInt,
        ForeignKey("LEARNING_SESSION.session_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    reviewer_id: Mapped[int] = mapped_column(
        PKBigInt,
        ForeignKey("USER.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    reviewee_id: Mapped[int] = mapped_column(
        PKBigInt,
        ForeignKey("USER.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    rating: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    comment: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=_utcnow)

    session: Mapped["LearningSession"] = relationship(back_populates="reviews")
    reviewer: Mapped["User"] = relationship(foreign_keys=[reviewer_id], back_populates="reviews_given")
    reviewee: Mapped["User"] = relationship(foreign_keys=[reviewee_id], back_populates="reviews_received")
