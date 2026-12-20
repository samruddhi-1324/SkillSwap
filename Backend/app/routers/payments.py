from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.middleware.auth import get_current_user
from app.models.user import User
from app.schemas.payment import PaymentInitiateRequest, PaymentOut, PaymentVerifyRequest
from app.services import payment_service

router = APIRouter(prefix="/payments", tags=["Payments"])


@router.post("/initiate", response_model=PaymentOut, status_code=status.HTTP_201_CREATED)
def initiate_payment(
    payload: PaymentInitiateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PaymentOut:
    return PaymentOut.model_validate(payment_service.initiate_payment(db, current_user, payload))


@router.post("/{payment_id}/verify", response_model=PaymentOut)
def verify_payment(
    payment_id: int,
    payload: PaymentVerifyRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PaymentOut:
    return PaymentOut.model_validate(
        payment_service.verify_payment(db, payment_id, current_user, payload)
    )


@router.get("", response_model=list[PaymentOut])
def list_payments(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[PaymentOut]:
    items = payment_service.list_user_payments(db, current_user.user_id)
    return [PaymentOut.model_validate(i) for i in items]


@router.get("/{payment_id}", response_model=PaymentOut)
def get_payment(
    payment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PaymentOut:
    return PaymentOut.model_validate(
        payment_service.get_payment_for_participant(db, payment_id, current_user)
    )
