from datetime import datetime, timezone
from decimal import Decimal
from sqlalchemy import (
    BigInteger,
    CHAR,
    CheckConstraint,
    DateTime,
    Enum as SAEnum,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import PaymentStatus

PKBigInt = BigInteger().with_variant(Integer, "sqlite")


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Payment(Base):
    __tablename__ = "PAYMENT"
    __table_args__ = (
        CheckConstraint("amount > 0", name="ck_payment_positive_amount"),
        Index("ix_payment_request_status", "request_id", "payment_status"),
    )

    payment_id: Mapped[int] = mapped_column(PKBigInt, primary_key=True, autoincrement=True)
    request_id: Mapped[int] = mapped_column(
        PKBigInt,
        ForeignKey("LEARNING_REQUEST.request_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    session_id: Mapped[int | None] = mapped_column(
        PKBigInt,
        ForeignKey("LEARNING_SESSION.session_id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    payer_id: Mapped[int] = mapped_column(
        PKBigInt,
        ForeignKey("USER.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    payee_id: Mapped[int] = mapped_column(
        PKBigInt,
        ForeignKey("USER.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    currency: Mapped[str] = mapped_column(CHAR(3), nullable=False, default="INR")
    gateway_name: Mapped[str | None] = mapped_column(String(50), nullable=True)
    transaction_reference: Mapped[str | None] = mapped_column(String(255), nullable=True, unique=True)
    payment_status: Mapped[PaymentStatus] = mapped_column(
        SAEnum(PaymentStatus, name="payment_status_enum"),
        nullable=False,
        default=PaymentStatus.PENDING,
        index=True,
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=_utcnow)
    paid_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    request: Mapped["LearningRequest"] = relationship(back_populates="payments")
    payer: Mapped["User"] = relationship(foreign_keys=[payer_id], back_populates="payments_made")
    payee: Mapped["User"] = relationship(foreign_keys=[payee_id], back_populates="payments_received")
