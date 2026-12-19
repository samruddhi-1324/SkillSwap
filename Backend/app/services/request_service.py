from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.exceptions import AppException, ForbiddenException, NotFoundException
from app.models.enums import RequestStatus, RequestType, SkillType, UserRole
from app.models.learning import LearningRequest
from app.models.skill import Skill
from app.models.user import User, UserSkill
from app.schemas.learning import LearningRequestCreate, LearningRequestStatusUpdate


def _has_user_skill(db: Session, user_id: int, skill_id: int, skill_type: SkillType) -> bool:
    return (
        db.scalar(
            select(UserSkill.user_skill_id).where(
                UserSkill.user_id == user_id,
                UserSkill.skill_id == skill_id,
                UserSkill.skill_type == skill_type,
            )
        )
        is not None
    )


def create_learning_request(
    db: Session,
    learner_id: int,
    payload: LearningRequestCreate,
) -> LearningRequest:
    if learner_id == payload.teacher_id:
        raise AppException("learner_id and teacher_id must be different users", code="INVALID_PARTICIPANTS")

    teacher = db.get(User, payload.teacher_id)
    if teacher is None:
        raise NotFoundException("Teacher user not found", code="TEACHER_NOT_FOUND")

    requested_skill = db.get(Skill, payload.skill_id)
    if requested_skill is None:
        raise NotFoundException("Requested skill not found", code="SKILL_NOT_FOUND")

    if not _has_user_skill(db, payload.teacher_id, payload.skill_id, SkillType.TEACHING):
        raise AppException(
            "Requested teacher does not have the requested skill listed under TEACHING",
            code="TEACHER_SKILL_MISMATCH",
        )

    if payload.request_type == RequestType.SWAP:
        if payload.offered_skill_id is None:
            raise AppException("offered_skill_id is mandatory for SWAP requests", code="OFFERED_SKILL_REQUIRED")
        if payload.offered_skill_id == payload.skill_id:
            raise AppException("Requested skill and offered skill cannot be the same", code="SAME_SKILL_SWAP")

        offered_skill = db.get(Skill, payload.offered_skill_id)
        if offered_skill is None:
            raise NotFoundException("Offered skill not found", code="OFFERED_SKILL_NOT_FOUND")

        if not _has_user_skill(db, learner_id, payload.offered_skill_id, SkillType.TEACHING):
            raise AppException(
                "Requester must have the offered skill listed under TEACHING",
                code="LEARNER_OFFERED_SKILL_MISMATCH",
            )
        if not _has_user_skill(db, payload.teacher_id, payload.offered_skill_id, SkillType.LEARNING):
            raise AppException(
                "Requested teacher does not have the offered skill listed under LEARNING for a compatible SWAP",
                code="INCOMPATIBLE_SWAP",
            )
    else:
        if payload.offered_skill_id is not None:
            raise AppException("offered_skill_id must be NULL for PAID requests", code="OFFERED_SKILL_NOT_ALLOWED")

    req = LearningRequest(
        learner_id=learner_id,
        teacher_id=payload.teacher_id,
        skill_id=payload.skill_id,
        offered_skill_id=payload.offered_skill_id,
        request_message=payload.request_message,
        request_status=RequestStatus.PENDING,
        request_type=payload.request_type,
    )
    db.add(req)
    db.commit()
    db.refresh(req)
    return req


def list_user_requests(
    db: Session,
    user_id: int,
    direction: str | None = None,
    status_filter: RequestStatus | None = None,
) -> list[LearningRequest]:
    stmt = select(LearningRequest)
    if direction == "sent":
        stmt = stmt.where(LearningRequest.learner_id == user_id)
    elif direction == "received":
        stmt = stmt.where(LearningRequest.teacher_id == user_id)
    else:
        stmt = stmt.where(
            or_(LearningRequest.learner_id == user_id, LearningRequest.teacher_id == user_id)
        )

    if status_filter is not None:
        stmt = stmt.where(LearningRequest.request_status == status_filter)

    stmt = stmt.order_by(LearningRequest.created_at.desc())
    return list(db.scalars(stmt).all())


def get_request_for_participant(db: Session, request_id: int, current_user: User) -> LearningRequest:
    req = db.get(LearningRequest, request_id)
    if req is None:
        raise NotFoundException("Learning request not found", code="REQUEST_NOT_FOUND")
    if (
        current_user.role != UserRole.ADMIN
        and current_user.user_id not in (req.learner_id, req.teacher_id)
    ):
        raise ForbiddenException("Only participants or admins can access this learning request")
    return req


def update_request_status(
    db: Session,
    request_id: int,
    current_user: User,
    payload: LearningRequestStatusUpdate,
) -> LearningRequest:
    req = get_request_for_participant(db, request_id, current_user)
    target = payload.request_status
    current = req.request_status

    if target == current:
        return req

    is_teacher = current_user.user_id == req.teacher_id
    is_learner = current_user.user_id == req.learner_id
    is_admin = current_user.role == UserRole.ADMIN

    if target in (RequestStatus.ACCEPTED, RequestStatus.REJECTED):
        if current != RequestStatus.PENDING:
            raise AppException(f"Cannot {target.value} a request in {current.value} status", code="INVALID_STATUS_TRANSITION")
        if not (is_teacher or is_admin):
            raise ForbiddenException("Only the requested teacher can accept or reject this request")
    elif target == RequestStatus.CANCELLED:
        if current not in (RequestStatus.PENDING, RequestStatus.ACCEPTED):
            raise AppException(f"Cannot cancel a request in {current.value} status", code="INVALID_STATUS_TRANSITION")
        if current == RequestStatus.PENDING and not (is_learner or is_admin):
            raise ForbiddenException("Only the requester can cancel a pending request")
        if current == RequestStatus.ACCEPTED and not (is_learner or is_teacher or is_admin):
            raise ForbiddenException("Only participants can cancel an accepted request")
    elif target == RequestStatus.COMPLETED:
        if current != RequestStatus.ACCEPTED:
            raise AppException("Only ACCEPTED requests can be marked COMPLETED", code="INVALID_STATUS_TRANSITION")
        if not (is_learner or is_teacher or is_admin):
            raise ForbiddenException("Only participants can complete this request")
    else:
        raise AppException("Invalid target status", code="INVALID_STATUS_TRANSITION")

    req.request_status = target
    db.add(req)
    db.commit()
    db.refresh(req)
    return req
