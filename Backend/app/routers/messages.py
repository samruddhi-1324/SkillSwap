from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.middleware.auth import get_current_user
from app.models.user import User
from app.schemas.communication import MessageCreateRequest, MessageOut
from app.services import message_service

router = APIRouter(prefix="/messages", tags=["Messages"])


@router.post("", response_model=MessageOut, status_code=status.HTTP_201_CREATED)
def send_message(
    payload: MessageCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageOut:
    return MessageOut.model_validate(
        message_service.send_message(db, current_user.user_id, payload)
    )


@router.get("", response_model=list[MessageOut])
def list_messages(
    request_id: int | None = Query(default=None, gt=0),
    peer_id: int | None = Query(default=None, gt=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[MessageOut]:
    items = message_service.list_messages(
        db,
        current_user_id=current_user.user_id,
        request_id=request_id,
        peer_id=peer_id,
    )
    return [MessageOut.model_validate(i) for i in items]


@router.patch("/{message_id}/read", response_model=MessageOut)
def mark_message_read(
    message_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageOut:
    return MessageOut.model_validate(
        message_service.mark_message_read(db, message_id, current_user.user_id)
    )
