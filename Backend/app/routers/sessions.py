from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.middleware.auth import get_current_user
from app.models.enums import SessionStatus
from app.models.user import User
from app.schemas.learning import (
    LearningSessionCreate,
    LearningSessionOut,
    LearningSessionReschedule,
    LearningSessionStatusUpdate,
)
from app.services import session_service

router = APIRouter(prefix="/sessions", tags=["Learning Sessions"])


@router.post("", response_model=LearningSessionOut, status_code=status.HTTP_201_CREATED)
def create_session(
    payload: LearningSessionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningSessionOut:
    return LearningSessionOut.model_validate(
        session_service.create_learning_session(db, current_user, payload)
    )


@router.get("", response_model=list[LearningSessionOut])
def list_sessions(
    session_status: SessionStatus | None = Query(default=None),
    request_id: int | None = Query(default=None, gt=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[LearningSessionOut]:
    items = session_service.list_user_sessions(
        db,
        user_id=current_user.user_id,
        status_filter=session_status,
        request_id=request_id,
    )
    return [LearningSessionOut.model_validate(i) for i in items]


@router.get("/{session_id}", response_model=LearningSessionOut)
def get_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningSessionOut:
    return LearningSessionOut.model_validate(
        session_service.get_session_for_participant(db, session_id, current_user)
    )


@router.patch("/{session_id}/reschedule", response_model=LearningSessionOut)
def reschedule_session(
    session_id: int,
    payload: LearningSessionReschedule,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningSessionOut:
    return LearningSessionOut.model_validate(
        session_service.reschedule_session(db, session_id, current_user, payload)
    )


@router.patch("/{session_id}/status", response_model=LearningSessionOut)
def update_session_status(
    session_id: int,
    payload: LearningSessionStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningSessionOut:
    return LearningSessionOut.model_validate(
        session_service.update_session_status(db, session_id, current_user, payload)
    )
