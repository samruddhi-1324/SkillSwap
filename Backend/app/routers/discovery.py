from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.middleware.auth import get_current_user
from app.models.enums import ProficiencyLevel
from app.models.user import User
from app.schemas.skill import TutorProfileOut
from app.services import discovery_service

router = APIRouter(prefix="/discovery", tags=["Tutor Discovery"])


@router.get("/tutors", response_model=list[TutorProfileOut])
def search_tutors(
    skill_id: int | None = Query(default=None, gt=0),
    category: str | None = Query(default=None),
    proficiency_level: ProficiencyLevel | None = Query(default=None),
    offered_skill_id: int | None = Query(default=None, gt=0),
    compatible_swap_only: bool = Query(default=False),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[TutorProfileOut]:
    return discovery_service.search_tutors(
        db=db,
        current_user_id=current_user.user_id,
        skill_id=skill_id,
        category=category,
        proficiency_level=proficiency_level,
        offered_skill_id=offered_skill_id,
        compatible_swap_only=compatible_swap_only,
    )
