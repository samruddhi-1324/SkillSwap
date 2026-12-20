from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.exceptions import AppException, ForbiddenException, NotFoundException
from app.models.communication import Message
from app.models.learning import LearningRequest
from app.models.user import User
from app.schemas.communication import MessageCreateRequest


def send_message(db: Session, sender_id: int, payload: MessageCreateRequest) -> Message:
    if sender_id == payload.receiver_id:
        raise AppException("Cannot send a message to yourself", code="INVALID_RECEIVER")

    receiver = db.get(User, payload.receiver_id)
    if receiver is None:
        raise NotFoundException("Receiver user not found", code="USER_NOT_FOUND")

    if payload.request_id is not None:
        req = db.get(LearningRequest, payload.request_id)
        if req is None:
            raise NotFoundException("Learning request not found", code="REQUEST_NOT_FOUND")
        participants = {req.learner_id, req.teacher_id}
        if {sender_id, payload.receiver_id} != participants:
            raise ForbiddenException(
                "Sender and receiver must be the participants of the referenced learning request"
            )

    msg = Message(
        sender_id=sender_id,
        receiver_id=payload.receiver_id,
        request_id=payload.request_id,
        message_content=payload.message_content.strip(),
        is_read=False,
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return msg


def list_messages(
    db: Session,
    current_user_id: int,
    request_id: int | None = None,
    peer_id: int | None = None,
) -> list[Message]:
    stmt = select(Message).where(
        or_(Message.sender_id == current_user_id, Message.receiver_id == current_user_id)
    )
    if request_id is not None:
        req = db.get(LearningRequest, request_id)
        if req is None:
            raise NotFoundException("Learning request not found", code="REQUEST_NOT_FOUND")
        if current_user_id not in (req.learner_id, req.teacher_id):
            raise ForbiddenException("Only participants can view messages for this learning request")
        stmt = stmt.where(Message.request_id == request_id)

    if peer_id is not None:
        stmt = stmt.where(or_(Message.sender_id == peer_id, Message.receiver_id == peer_id))

    stmt = stmt.order_by(Message.sent_at.asc())
    return list(db.scalars(stmt).all())


def mark_message_read(db: Session, message_id: int, current_user_id: int) -> Message:
    msg = db.get(Message, message_id)
    if msg is None:
        raise NotFoundException("Message not found", code="MESSAGE_NOT_FOUND")
    if msg.receiver_id != current_user_id:
        raise ForbiddenException("Only the message receiver can mark a message as read")

    msg.is_read = True
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return msg
