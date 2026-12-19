from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.middleware.auth import get_current_user
from app.models.user import User
from app.schemas.learning import ProgressOverviewOut
from app.services import request_service

router = APIRouter(prefix="/progress", tags=["Learning Progress"])


@router.get("/overview", response_model=ProgressOverviewOut)
def get_progress_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProgressOverviewOut:
    return request_service.get_user_progress_overview(db, current_user.user_id)
