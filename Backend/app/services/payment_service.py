from datetime import datetime, timezone
import uuid
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import AppException, ConflictException, ForbiddenException, NotFoundException
from app.models.enums import PaymentStatus, RequestStatus, RequestType, SessionStatus, UserRole
from app.models.learning import LearningRequest, LearningSession
from app.models.payment import Payment
from app.models.user import User
from app.schemas.payment import PaymentInitiateRequest, PaymentVerifyRequest


def initiate_payment(
    db: Session,
    current_user: User,
    payload: PaymentInitiateRequest,
) -> Payment:
    req = db.get(LearningRequest, payload.request_id)
    if req is None:
        raise NotFoundException("Learning request not found", code="REQUEST_NOT_FOUND")

    if req.request_type != RequestType.PAID:
        raise AppException("Payments cannot be created for SWAP requests", code="SWAP_PAYMENT_FORBIDDEN")

    if current_user.user_id != req.learner_id:
        raise ForbiddenException("Only the learner (payer) of this PAID request can initiate payment")

    if req.request_status in (RequestStatus.REJECTED, RequestStatus.CANCELLED):
        raise AppException(
            f"Cannot initiate payment for a {req.request_status.value} request",
            code="INVALID_REQUEST_STATUS",
        )

    already_paid = db.scalar(
        select(Payment.payment_id).where(
            Payment.request_id == req.request_id,
            Payment.payment_status == PaymentStatus.SUCCESS,
        )
    )
    if already_paid is not None:
        raise ConflictException("This learning request already has a successful payment", code="ALREADY_PAID")

    settings = get_settings()
    tx_ref = f"MOCK-{req.request_id}-{uuid.uuid4().hex[:12].upper()}"
    payment = Payment(
        request_id=req.request_id,
        session_id=payload.session_id,
        payer_id=req.learner_id,
        payee_id=req.teacher_id,
        amount=payload.amount,
        currency=payload.currency.upper(),
        gateway_name=payload.gateway_name or f"{settings.payment_mode}_gateway",
        transaction_reference=tx_ref,
        payment_status=PaymentStatus.PENDING,
    )
    db.add(payment)
    db.commit()
    db.refresh(payment)
    return payment


def verify_payment(
    db: Session,
    payment_id: int,
    current_user: User,
    payload: PaymentVerifyRequest,
) -> Payment:
    payment = db.get(Payment, payment_id)
    if payment is None:
        raise NotFoundException("Payment record not found", code="PAYMENT_NOT_FOUND")

    if current_user.role != UserRole.ADMIN and current_user.user_id != payment.payer_id:
        raise ForbiddenException("Only the payer or an admin can verify this payment")

    if payment.payment_status != PaymentStatus.PENDING:
        raise AppException(
            f"Only PENDING payments can be verified (current status: {payment.payment_status.value})",
            code="INVALID_PAYMENT_STATUS",
        )

    if payload.payment_status not in (PaymentStatus.SUCCESS, PaymentStatus.FAILED, PaymentStatus.CANCELLED):
        raise AppException(
            "Verification status must be SUCCESS, FAILED, or CANCELLED",
            code="INVALID_PAYMENT_STATUS",
        )

    if payload.transaction_reference:
        dup = db.scalar(
            select(Payment.payment_id).where(
                Payment.transaction_reference == payload.transaction_reference,
                Payment.payment_id != payment.payment_id,
            )
        )
        if dup is not None:
            raise ConflictException("Transaction reference already exists", code="DUPLICATE_TX_REF")
        payment.transaction_reference = payload.transaction_reference

    payment.payment_status = payload.payment_status
    if payload.payment_status == PaymentStatus.SUCCESS:
        payment.paid_at = datetime.now(timezone.utc)
        pending_pay_sessions = list(
            db.scalars(
                select(LearningSession).where(
                    LearningSession.request_id == payment.request_id,
                    LearningSession.session_status == SessionStatus.PENDING_PAYMENT,
                )
            ).all()
        )
        for ses in pending_pay_sessions:
            ses.session_status = SessionStatus.SCHEDULED
            db.add(ses)

    db.add(payment)
    db.commit()
    db.refresh(payment)
    return payment


def list_user_payments(db: Session, user_id: int) -> list[Payment]:
    stmt = (
        select(Payment)
        .where(or_(Payment.payer_id == user_id, Payment.payee_id == user_id))
        .order_by(Payment.created_at.desc())
    )
    return list(db.scalars(stmt).all())


def get_payment_for_participant(db: Session, payment_id: int, current_user: User) -> Payment:
    payment = db.get(Payment, payment_id)
    if payment is None:
        raise NotFoundException("Payment record not found", code="PAYMENT_NOT_FOUND")
    if (
        current_user.role != UserRole.ADMIN
        and current_user.user_id not in (payment.payer_id, payment.payee_id)
    ):
        raise ForbiddenException("Only payment participants or admins can view this payment")
    return payment
