from fastapi import APIRouter, Body, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.middleware.auth import get_current_user
from app.models.enums import RequestStatus
from app.models.user import User
from app.schemas.badge_admin import UserBadgeOut
from app.schemas.learning import (
    ConfirmSkillCompletionRequest,
    CourseProgressOut,
    LearningRequestAcceptPayload,
    LearningRequestCreate,
    LearningRequestOut,
    LearningRequestStatusUpdate,
    LearningSessionBatchCreate,
    LearningSessionCreate,
    LearningSessionOut,
)
from app.services import request_service, session_service

router = APIRouter(prefix="/requests", tags=["Learning Requests"])


@router.post("", response_model=LearningRequestOut, status_code=status.HTTP_201_CREATED)
def create_request(
    payload: LearningRequestCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningRequestOut:
    return LearningRequestOut.model_validate(
        request_service.create_learning_request(db, current_user.user_id, payload)
    )


@router.get("", response_model=list[LearningRequestOut])
def list_requests(
    direction: str | None = Query(default=None, pattern="^(sent|received)$"),
    request_status: RequestStatus | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[LearningRequestOut]:
    items = request_service.list_user_requests(
        db,
        user_id=current_user.user_id,
        direction=direction,
        status_filter=request_status,
    )
    return [LearningRequestOut.model_validate(i) for i in items]


@router.get("/{request_id}", response_model=LearningRequestOut)
def get_request(
    request_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningRequestOut:
    return LearningRequestOut.model_validate(
        request_service.get_request_for_participant(db, request_id, current_user)
    )


@router.patch("/{request_id}/status", response_model=LearningRequestOut)
def update_request_status(
    request_id: int,
    payload: LearningRequestStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningRequestOut:
    return LearningRequestOut.model_validate(
        request_service.update_request_status(db, request_id, current_user, payload)
    )


@router.patch("/{request_id}/accept", response_model=LearningRequestOut)
def accept_request(
    request_id: int,
    payload: LearningRequestAcceptPayload | None = Body(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningRequestOut:
    return LearningRequestOut.model_validate(
        request_service.accept_learning_request(db, request_id, current_user, payload)
    )


@router.patch("/{request_id}/reject", response_model=LearningRequestOut)
def reject_request(
    request_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningRequestOut:
    return LearningRequestOut.model_validate(
        request_service.update_request_status(
            db, request_id, current_user, LearningRequestStatusUpdate(request_status=RequestStatus.REJECTED)
        )
    )


@router.patch("/{request_id}/cancel", response_model=LearningRequestOut)
def cancel_request(
    request_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningRequestOut:
    return LearningRequestOut.model_validate(
        request_service.update_request_status(
            db, request_id, current_user, LearningRequestStatusUpdate(request_status=RequestStatus.CANCELLED)
        )
    )


@router.get("/{request_id}/progress", response_model=CourseProgressOut)
def get_request_progress(
    request_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CourseProgressOut:
    return request_service.get_course_progress(db, request_id, current_user)


@router.post("/{request_id}/sessions", response_model=LearningSessionOut, status_code=status.HTTP_201_CREATED)
def create_session_under_request(
    request_id: int,
    payload: LearningSessionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningSessionOut:
    if payload.request_id != request_id:
        payload = payload.model_copy(update={"request_id": request_id})
    return LearningSessionOut.model_validate(
        session_service.create_learning_session(db, current_user, payload)
    )


@router.post("/{request_id}/sessions/batch", response_model=list[LearningSessionOut], status_code=status.HTTP_201_CREATED)
def create_sessions_batch_under_request(
    request_id: int,
    payload: LearningSessionBatchCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[LearningSessionOut]:
    items = session_service.create_learning_sessions_batch(db, current_user, request_id, payload)
    return [LearningSessionOut.model_validate(i) for i in items]


@router.post("/{request_id}/complete-skill", response_model=UserBadgeOut, status_code=status.HTTP_201_CREATED)
def confirm_skill_completion(
    request_id: int,
    payload: ConfirmSkillCompletionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserBadgeOut:
    return request_service.confirm_skill_completion_and_award_badge(db, request_id, current_user, payload)
