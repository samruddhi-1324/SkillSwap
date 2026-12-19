from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.middleware.auth import get_current_user
from app.models.enums import SessionStatus
from app.models.user import User
from app.schemas.learning import (
    LearningSessionCreate,
    LearningSessionMeetingUpdate,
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


@router.get("/today", response_model=list[LearningSessionOut])
def list_todays_sessions(
    timezone: str = Query(default="UTC"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[LearningSessionOut]:
    items = session_service.list_todays_sessions(db, user_id=current_user.user_id, tz_name=timezone)
    return [LearningSessionOut.model_validate(i) for i in items]


@router.get("/upcoming", response_model=list[LearningSessionOut])
def list_upcoming_sessions(
    timezone: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[LearningSessionOut]:
    if timezone:
        items = session_service.list_future_upcoming_sessions(db, user_id=current_user.user_id, tz_name=timezone)
    else:
        items = session_service.list_user_sessions(
            db,
            user_id=current_user.user_id,
            statuses_filter=[SessionStatus.SCHEDULED, SessionStatus.IN_PROGRESS],
        )
    return [LearningSessionOut.model_validate(i) for i in items]


@router.get("/pending", response_model=list[LearningSessionOut])
def list_pending_sessions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[LearningSessionOut]:
    items = session_service.list_user_sessions(
        db,
        user_id=current_user.user_id,
        statuses_filter=[SessionStatus.PENDING_CONFIRMATION, SessionStatus.PENDING_PAYMENT],
    )
    return [LearningSessionOut.model_validate(i) for i in items]


@router.get("/completed", response_model=list[LearningSessionOut])
def list_completed_sessions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[LearningSessionOut]:
    items = session_service.list_user_sessions(
        db,
        user_id=current_user.user_id,
        status_filter=SessionStatus.COMPLETED,
    )
    return [LearningSessionOut.model_validate(i) for i in items]


@router.get("/cancelled", response_model=list[LearningSessionOut])
def list_cancelled_sessions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[LearningSessionOut]:
    items = session_service.list_user_sessions(
        db,
        user_id=current_user.user_id,
        statuses_filter=[SessionStatus.CANCELLED, SessionStatus.EXPIRED, SessionStatus.NO_SHOW],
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


@router.patch("/{session_id}/confirm", response_model=LearningSessionOut)
def confirm_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningSessionOut:
    return LearningSessionOut.model_validate(
        session_service.confirm_session(db, session_id, current_user)
    )


@router.patch("/{session_id}/start", response_model=LearningSessionOut)
def start_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningSessionOut:
    return LearningSessionOut.model_validate(
        session_service.start_session(db, session_id, current_user)
    )


@router.patch("/{session_id}/complete", response_model=LearningSessionOut)
def complete_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningSessionOut:
    return LearningSessionOut.model_validate(
        session_service.complete_session(db, session_id, current_user)
    )


@router.patch("/{session_id}/cancel", response_model=LearningSessionOut)
def cancel_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningSessionOut:
    return LearningSessionOut.model_validate(
        session_service.cancel_session(db, session_id, current_user)
    )


@router.post("/{session_id}/reschedule", response_model=LearningSessionOut)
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


@router.patch("/{session_id}/meeting", response_model=LearningSessionOut)
def update_session_meeting(
    session_id: int,
    payload: LearningSessionMeetingUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningSessionOut:
    return LearningSessionOut.model_validate(
        session_service.update_session_meeting(db, session_id, current_user, payload)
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
