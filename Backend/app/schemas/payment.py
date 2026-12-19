from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, Field

from app.models.enums import PaymentStatus
from app.schemas.common import ORMModel


class PaymentInitiateRequest(BaseModel):
    request_id: int = Field(gt=0)
    session_id: int | None = Field(default=None, gt=0)
    amount: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    currency: str = Field(default="INR", min_length=3, max_length=3)
    gateway_name: str | None = Field(default="mock_gateway", max_length=50)


class PaymentVerifyRequest(BaseModel):
    payment_status: PaymentStatus
    transaction_reference: str | None = Field(default=None, max_length=255)


class PaymentOut(ORMModel):
    payment_id: int
    request_id: int
    session_id: int | None
    payer_id: int
    payee_id: int
    amount: Decimal
    currency: str
    gateway_name: str | None
    transaction_reference: str | None
    payment_status: PaymentStatus
    created_at: datetime
    paid_at: datetime | None
