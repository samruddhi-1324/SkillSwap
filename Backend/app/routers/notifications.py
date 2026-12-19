from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.middleware.auth import get_current_user
from app.models.enums import PaymentStatus, RequestStatus, SessionStatus
from app.models.learning import LearningRequest, LearningSession
from app.models.payment import Payment
from app.models.user import User
from app.services.availability_service import expire_stale_bookings

router = APIRouter(prefix="/notifications", tags=["Notifications"])


class NotificationItemOut(BaseModel):
    id: str
    category: str
    title: str
    message: str
    related_id: int


@router.get("", response_model=list[NotificationItemOut])
def get_my_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[NotificationItemOut]:
    """Derive live dashboard notifications from requests, sessions, and payments."""
    expire_stale_bookings(db)
    uid = current_user.user_id
    alerts: list[NotificationItemOut] = []

    reqs = list(
        db.scalars(
            select(LearningRequest)
            .where(or_(LearningRequest.learner_id == uid, LearningRequest.teacher_id == uid))
            .order_by(LearningRequest.created_at.desc())
            .limit(15)
        ).all()
    )
    for r in reqs:
        if r.request_status == RequestStatus.PENDING and r.teacher_id == uid:
            alerts.append(
                NotificationItemOut(
                    id=f"req-pending-{r.request_id}",
                    category="booking_request",
                    title="New booking request received",
                    message=f"Request #{r.request_id} ({r.request_type.value}) is awaiting your response.",
                    related_id=r.request_id,
                )
            )
        elif r.request_status in (RequestStatus.ACCEPTED, RequestStatus.REJECTED, RequestStatus.EXPIRED):
            alerts.append(
                NotificationItemOut(
                    id=f"req-{r.request_status.value.lower()}-{r.request_id}",
                    category="booking_status",
                    title=f"Booking {r.request_status.value.lower()}",
                    message=f"Learning request #{r.request_id} is now {r.request_status.value}.",
                    related_id=r.request_id,
                )
            )

    sessions = list(
        db.scalars(
            select(LearningSession)
            .where(or_(LearningSession.teacher_id == uid, LearningSession.learner_id == uid))
            .order_by(LearningSession.created_at.desc())
            .limit(15)
        ).all()
    )
    for s in sessions:
        if s.session_status in (
            SessionStatus.SCHEDULED,
            SessionStatus.CANCELLED,
            SessionStatus.COMPLETED,
            SessionStatus.EXPIRED,
            SessionStatus.PENDING_PAYMENT,
        ):
            alerts.append(
                NotificationItemOut(
                    id=f"ses-{s.session_status.value.lower()}-{s.session_id}",
                    category="session",
                    title=f"Session {s.session_status.value.replace('_', ' ').lower()}",
                    message=f"Session #{s.session_id} on {s.session_date} ({s.start_time}–{s.end_time}).",
                    related_id=s.session_id,
                )
            )

    payments = list(
        db.scalars(
            select(Payment)
            .where(or_(Payment.payer_id == uid, Payment.payee_id == uid))
            .order_by(Payment.created_at.desc())
            .limit(10)
        ).all()
    )
    for p in payments:
        if p.payment_status in (PaymentStatus.SUCCESS, PaymentStatus.FAILED):
            alerts.append(
                NotificationItemOut(
                    id=f"pay-{p.payment_status.value.lower()}-{p.payment_id}",
                    category="payment",
                    title=f"Payment {p.payment_status.value.lower()}",
                    message=f"Payment #{p.payment_id} ({p.currency} {p.amount}) is {p.payment_status.value}.",
                    related_id=p.payment_id,
                )
            )

    return alerts
