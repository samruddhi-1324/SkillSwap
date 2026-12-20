from datetime import datetime, timedelta, timezone
from sqlalchemy import and_, or_, select
from sqlalchemy.orm import Session, joinedload

from app.core.config import get_settings
from app.core.exceptions import AppException, ConflictException, ForbiddenException, NotFoundException
from app.models.badge import Badge, UserBadge
from app.models.communication import Review
from app.models.enums import (
    BadgeLevel,
    PaymentStatus,
    ProficiencyLevel,
    RequestStatus,
    RequestType,
    SessionStatus,
    SkillType,
    UserRole,
)
from app.models.learning import LearningRequest, LearningSession
from app.models.payment import Payment
from app.models.skill import Skill
from app.models.user import User, UserSkill
from app.schemas.badge_admin import UserBadgeOut
from app.schemas.learning import (
    ActiveLearningItemOut,
    ActiveTeachingItemOut,
    CompletedLearningItemOut,
    ConfirmSkillCompletionRequest,
    CourseProgressOut,
    DirectionProgressOut,
    LearningRequestAcceptPayload,
    LearningRequestCreate,
    LearningRequestStatusUpdate,
    OverallProgressStatsOut,
    ProgressOverviewOut,
)
from app.services.availability_service import (
    BLOCKING_SESSION_STATUSES,
    expire_stale_bookings,
    is_within_user_availability,
)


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


def _check_slot_conflict(
    db: Session,
    teacher_id: int,
    learner_id: int,
    session_date,
    start_time,
    end_time,
    exclude_session_ids: list[int] | None = None,
) -> None:
    stmt = select(LearningSession).where(
        LearningSession.session_date == session_date,
        LearningSession.session_status.in_(BLOCKING_SESSION_STATUSES),
        or_(
            LearningSession.teacher_id.in_([teacher_id, learner_id]),
            LearningSession.learner_id.in_([teacher_id, learner_id]),
        ),
        and_(
            LearningSession.start_time < end_time,
            LearningSession.end_time > start_time,
        ),
    )
    if exclude_session_ids:
        stmt = stmt.where(LearningSession.session_id.notin_(exclude_session_ids))
    if db.scalar(stmt) is not None:
        raise ConflictException(
            "Selected slot is already booked or temporarily held by a pending booking",
            code="SESSION_CONFLICT",
        )


def create_learning_request(
    db: Session,
    learner_id: int,
    payload: LearningRequestCreate,
) -> LearningRequest:
    expire_stale_bookings(db)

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

    duplicate_pending = db.scalar(
        select(LearningRequest.request_id).where(
            LearningRequest.learner_id == learner_id,
            LearningRequest.teacher_id == payload.teacher_id,
            LearningRequest.skill_id == payload.skill_id,
            LearningRequest.request_status == RequestStatus.PENDING,
        )
    )
    if duplicate_pending is not None:
        raise ConflictException(
            "You already have a pending learning request with this teacher for this skill",
            code="DUPLICATE_REQUEST",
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
    else:
        if payload.offered_skill_id is not None:
            raise AppException("offered_skill_id must be NULL for PAID requests", code="OFFERED_SKILL_NOT_ALLOWED")

    resolved_count = payload.planned_sessions_count
    if resolved_count is None:
        if payload.planned_duration_weeks and payload.planned_sessions_per_week:
            resolved_count = payload.planned_duration_weeks * payload.planned_sessions_per_week
        else:
            resolved_count = 3

    req = LearningRequest(
        learner_id=learner_id,
        teacher_id=payload.teacher_id,
        skill_id=payload.skill_id,
        offered_skill_id=payload.offered_skill_id,
        request_message=payload.request_message,
        request_status=RequestStatus.PENDING,
        request_type=payload.request_type,
        planned_duration_weeks=payload.planned_duration_weeks,
        planned_sessions_per_week=payload.planned_sessions_per_week,
        planned_sessions_count=resolved_count,
    )
    db.add(req)
    db.flush()

    if payload.session_date is not None and payload.start_time is not None:
        end_dt = datetime.combine(payload.session_date, payload.start_time) + timedelta(
            minutes=payload.duration_minutes
        )
        end_time = end_dt.time()
        if end_time <= payload.start_time:
            raise AppException("Session cannot cross midnight", code="INVALID_TIME_RANGE")

        if not is_within_user_availability(
            db, payload.teacher_id, payload.session_date, payload.start_time, end_time
        ):
            raise AppException(
                "Selected slot is outside the tutor's weekly availability",
                code="OUTSIDE_AVAILABILITY",
            )

        _check_slot_conflict(
            db,
            teacher_id=payload.teacher_id,
            learner_id=learner_id,
            session_date=payload.session_date,
            start_time=payload.start_time,
            end_time=end_time,
        )

        settings = get_settings()
        expires_at = datetime.now(timezone.utc) + timedelta(hours=settings.pending_booking_expire_hours)
        session = LearningSession(
            request_id=req.request_id,
            session_skill_id=payload.skill_id,
            teacher_id=payload.teacher_id,
            learner_id=learner_id,
            session_date=payload.session_date,
            start_time=payload.start_time,
            end_time=end_time,
            session_status=SessionStatus.PENDING_CONFIRMATION,
            session_mode=payload.session_mode,
            meeting_link=payload.meeting_link,
            meeting_location=payload.meeting_location,
            timezone=payload.timezone,
            confirmation_expires_at=expires_at,
        )
        db.add(session)

    db.commit()
    db.refresh(req)
    return req


def list_user_requests(
    db: Session,
    user_id: int,
    direction: str | None = None,
    status_filter: RequestStatus | None = None,
) -> list[LearningRequest]:
    expire_stale_bookings(db)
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
    expire_stale_bookings(db)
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

    if current == RequestStatus.EXPIRED:
        raise ConflictException("This booking request has expired", code="REQUEST_EXPIRED")

    if target == current:
        return req

    is_teacher = current_user.user_id == req.teacher_id
    is_learner = current_user.user_id == req.learner_id
    is_admin = current_user.role == UserRole.ADMIN

    pending_sessions = list(
        db.scalars(
            select(LearningSession).where(
                LearningSession.request_id == req.request_id,
                LearningSession.session_status.in_(
                    [SessionStatus.PENDING_CONFIRMATION, SessionStatus.PENDING_PAYMENT]
                ),
            )
        ).all()
    )

    if target == RequestStatus.ACCEPTED:
        if current != RequestStatus.PENDING:
            raise AppException(f"Cannot ACCEPT a request in {current.value} status", code="INVALID_STATUS_TRANSITION")
        if not (is_teacher or is_admin):
            raise ForbiddenException("Only the requested teacher can accept this request")

        has_paid = (
            db.scalar(
                select(Payment.payment_id).where(
                    Payment.request_id == req.request_id,
                    Payment.payment_status == PaymentStatus.SUCCESS,
                )
            )
            is not None
        )
        pending_ids = [s.session_id for s in pending_sessions]
        for ses in pending_sessions:
            if not is_within_user_availability(
                db, ses.teacher_id, ses.session_date, ses.start_time, ses.end_time
            ):
                raise AppException(
                    "Requested slot is no longer within the tutor's availability",
                    code="OUTSIDE_AVAILABILITY",
                )
            _check_slot_conflict(
                db,
                teacher_id=ses.teacher_id,
                learner_id=ses.learner_id,
                session_date=ses.session_date,
                start_time=ses.start_time,
                end_time=ses.end_time,
                exclude_session_ids=pending_ids,
            )
            if req.request_type == RequestType.PAID and not has_paid:
                ses.session_status = SessionStatus.PENDING_PAYMENT
            else:
                ses.session_status = SessionStatus.SCHEDULED
            ses.confirmation_expires_at = None
            db.add(ses)

    elif target == RequestStatus.REJECTED:
        if current != RequestStatus.PENDING:
            raise AppException(f"Cannot REJECT a request in {current.value} status", code="INVALID_STATUS_TRANSITION")
        if not (is_teacher or is_admin):
            raise ForbiddenException("Only the requested teacher can reject this request")
        for ses in pending_sessions:
            ses.session_status = SessionStatus.CANCELLED
            ses.confirmation_expires_at = None
            db.add(ses)

    elif target == RequestStatus.CANCELLED:
        if current not in (RequestStatus.PENDING, RequestStatus.ACCEPTED):
            raise AppException(f"Cannot cancel a request in {current.value} status", code="INVALID_STATUS_TRANSITION")
        if current == RequestStatus.PENDING and not (is_learner or is_admin):
            raise ForbiddenException("Only the requester can cancel a pending request")
        if current == RequestStatus.ACCEPTED and not (is_learner or is_teacher or is_admin):
            raise ForbiddenException("Only participants can cancel an accepted request")
        for ses in pending_sessions:
            ses.session_status = SessionStatus.CANCELLED
            ses.confirmation_expires_at = None
            db.add(ses)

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


def accept_learning_request(
    db: Session,
    request_id: int,
    current_user: User,
    payload: LearningRequestAcceptPayload | None = None,
) -> LearningRequest:
    req = get_request_for_participant(db, request_id, current_user)
    if req.request_status == RequestStatus.EXPIRED:
        raise ConflictException("This booking request has expired", code="REQUEST_EXPIRED")
    if req.request_status != RequestStatus.PENDING:
        raise AppException(
            f"Cannot ACCEPT a request in {req.request_status.value} status",
            code="INVALID_STATUS_TRANSITION",
        )
    if current_user.role != UserRole.ADMIN and current_user.user_id != req.teacher_id:
        raise ForbiddenException("Only the requested teacher can accept this request")

    if payload is not None and payload.request_type is not None:
        if payload.request_type == RequestType.SWAP:
            offered_id = payload.offered_skill_id or req.offered_skill_id
            if offered_id is None:
                raise AppException(
                    "offered_skill_id is required when accepting as SWAP",
                    code="OFFERED_SKILL_REQUIRED",
                )
            if offered_id == req.skill_id:
                raise AppException("Requested skill and offered skill cannot be the same", code="SAME_SKILL_SWAP")
            if db.get(Skill, offered_id) is None:
                raise NotFoundException("Offered skill not found", code="OFFERED_SKILL_NOT_FOUND")
            if not _has_user_skill(db, req.learner_id, offered_id, SkillType.TEACHING):
                raise AppException(
                    "Learner does not have the selected offered skill under TEACHING",
                    code="LEARNER_OFFERED_SKILL_MISMATCH",
                )
            req.request_type = RequestType.SWAP
            req.offered_skill_id = offered_id
        else:
            req.request_type = RequestType.PAID
            req.offered_skill_id = None
        db.add(req)
        db.flush()

    return update_request_status(
        db,
        request_id,
        current_user,
        LearningRequestStatusUpdate(request_status=RequestStatus.ACCEPTED),
    )


def get_course_progress(db: Session, request_id: int, current_user: User) -> CourseProgressOut:
    req = get_request_for_participant(db, request_id, current_user)
    weeks = req.planned_duration_weeks or 4
    per_week = req.planned_sessions_per_week or 2
    total_planned = req.planned_sessions_count or (weeks * per_week)

    completed_sessions = list(
        db.scalars(
            select(LearningSession).where(
                LearningSession.request_id == req.request_id,
                LearningSession.session_status == SessionStatus.COMPLETED,
            )
        ).all()
    )

    if req.request_type == RequestType.SWAP and req.offered_skill_id is not None:
        main_planned = max(1, total_planned // 2)
        exch_planned = max(1, total_planned - main_planned)
        main_done = sum(
            1
            for s in completed_sessions
            if s.teacher_id == req.teacher_id and s.session_skill_id == req.skill_id
        )
        exch_done = sum(
            1
            for s in completed_sessions
            if s.teacher_id == req.learner_id and s.session_skill_id == req.offered_skill_id
        )
        main_dir = DirectionProgressOut(
            skill_id=req.skill_id,
            teacher_id=req.teacher_id,
            learner_id=req.learner_id,
            planned_sessions=main_planned,
            completed_sessions=main_done,
            remaining_sessions=max(0, main_planned - main_done),
            progress_percentage=round(min(100.0, (main_done / main_planned) * 100), 1),
        )
        exch_dir = DirectionProgressOut(
            skill_id=req.offered_skill_id,
            teacher_id=req.learner_id,
            learner_id=req.teacher_id,
            planned_sessions=exch_planned,
            completed_sessions=exch_done,
            remaining_sessions=max(0, exch_planned - exch_done),
            progress_percentage=round(min(100.0, (exch_done / exch_planned) * 100), 1),
        )
    else:
        main_done = len(completed_sessions)
        main_dir = DirectionProgressOut(
            skill_id=req.skill_id,
            teacher_id=req.teacher_id,
            learner_id=req.learner_id,
            planned_sessions=total_planned,
            completed_sessions=main_done,
            remaining_sessions=max(0, total_planned - main_done),
            progress_percentage=round(min(100.0, (main_done / total_planned) * 100), 1),
        )
        exch_dir = None

    total_done = len(completed_sessions)
    return CourseProgressOut(
        request_id=req.request_id,
        request_type=req.request_type,
        planned_duration_weeks=weeks,
        planned_sessions_per_week=per_week,
        total_planned_sessions=total_planned,
        completed_sessions=total_done,
        remaining_sessions=max(0, total_planned - total_done),
        progress_percentage=round(min(100.0, (total_done / total_planned) * 100), 1),
        main_direction=main_dir,
        exchange_direction=exch_dir,
    )


_PROFICIENCY_TO_BADGE = {
    ProficiencyLevel.BEGINNER: (BadgeLevel.BRONZE, "Bronze", 50),
    ProficiencyLevel.INTERMEDIATE: (BadgeLevel.SILVER, "Silver", 100),
    ProficiencyLevel.ADVANCED: (BadgeLevel.GOLD, "Gold", 150),
    ProficiencyLevel.EXPERT: (BadgeLevel.GOLD, "Gold", 150),
}
_BADGE_RANK = {BadgeLevel.BRONZE: 1, BadgeLevel.SILVER: 2, BadgeLevel.GOLD: 3}


def confirm_skill_completion_and_award_badge(
    db: Session,
    request_id: int,
    current_user: User,
    payload: ConfirmSkillCompletionRequest,
) -> UserBadgeOut:
    req = get_request_for_participant(db, request_id, current_user)
    if req.request_status not in (RequestStatus.ACCEPTED, RequestStatus.COMPLETED):
        raise AppException(
            "Skill completion can only be confirmed for ACCEPTED or COMPLETED requests",
            code="INVALID_REQUEST_STATUS",
        )

    is_main = payload.skill_id == req.skill_id and payload.learner_id == req.learner_id
    is_exchange = (
        req.request_type == RequestType.SWAP
        and req.offered_skill_id is not None
        and payload.skill_id == req.offered_skill_id
        and payload.learner_id == req.teacher_id
    )
    if not (is_main or is_exchange):
        raise AppException("Skill and learner do not match this learning request", code="INVALID_DIRECTION")

    expected_teacher_id = req.teacher_id if is_main else req.learner_id
    if current_user.role != UserRole.ADMIN and current_user.user_id != expected_teacher_id:
        raise ForbiddenException("Only the teacher of this skill can confirm proficiency and award the badge")

    planned_count = req.planned_sessions_count or 3
    completed_for_dir = list(
        db.scalars(
            select(LearningSession).where(
                LearningSession.request_id == req.request_id,
                LearningSession.session_skill_id == payload.skill_id,
                LearningSession.learner_id == payload.learner_id,
                LearningSession.session_status == SessionStatus.COMPLETED,
            )
        ).all()
    )
    if len(completed_for_dir) < planned_count:
        raise AppException(
            f"All {planned_count} planned sessions must be COMPLETED before awarding a badge (completed: {len(completed_for_dir)})",
            code="PLAN_NOT_COMPLETED",
        )

    skill = db.get(Skill, payload.skill_id)
    if skill is None:
        raise NotFoundException("Skill not found", code="SKILL_NOT_FOUND")

    badge_level, level_label, points = _PROFICIENCY_TO_BADGE[payload.achieved_proficiency]
    badge_name = f"{skill.skill_name} – {level_label}"

    badge = db.scalar(select(Badge).where(Badge.badge_name == badge_name))
    if badge is None:
        badge = Badge(
            badge_name=badge_name,
            description=f"Completed {skill.skill_name} learning plan at {payload.achieved_proficiency.value} level",
            points=points,
            skill_id=skill.skill_id,
            badge_level=badge_level,
        )
        db.add(badge)
        db.flush()

    existing_skill_badges = list(
        db.scalars(
            select(UserBadge)
            .join(Badge, Badge.badge_id == UserBadge.badge_id)
            .where(
                UserBadge.user_id == payload.learner_id,
                Badge.skill_id == skill.skill_id,
            )
            .options(joinedload(UserBadge.badge))
        ).all()
    )

    for ub in existing_skill_badges:
        if ub.badge_id == badge.badge_id:
            ub.achieved_proficiency = payload.achieved_proficiency
            db.add(ub)
            db.commit()
            db.refresh(ub)
            return UserBadgeOut.model_validate(ub)
        if ub.badge.badge_level and _BADGE_RANK[ub.badge.badge_level] < _BADGE_RANK[badge_level]:
            db.delete(ub)

    new_ub = UserBadge(
        user_id=payload.learner_id,
        badge_id=badge.badge_id,
        achieved_proficiency=payload.achieved_proficiency,
    )
    db.add(new_ub)
    db.commit()
    loaded = db.scalar(
        select(UserBadge).options(joinedload(UserBadge.badge)).where(UserBadge.user_badge_id == new_ub.user_badge_id)
    )
    return UserBadgeOut.model_validate(loaded)


def get_user_progress_overview(db: Session, current_user_id: int) -> ProgressOverviewOut:
    expire_stale_bookings(db)

    reqs = list(
        db.scalars(
            select(LearningRequest).where(
                or_(LearningRequest.learner_id == current_user_id, LearningRequest.teacher_id == current_user_id)
            )
        ).all()
    )
    pending_requests_count = sum(1 for r in reqs if r.request_status == RequestStatus.PENDING)

    all_sessions = list(
        db.scalars(
            select(LearningSession).where(
                or_(LearningSession.learner_id == current_user_id, LearningSession.teacher_id == current_user_id)
            )
        ).all()
    )
    upcoming_sessions_count = sum(
        1 for s in all_sessions if s.session_status in (SessionStatus.SCHEDULED, SessionStatus.IN_PROGRESS)
    )

    earned_badges_orm = list(
        db.scalars(
            select(UserBadge)
            .options(joinedload(UserBadge.badge))
            .where(UserBadge.user_id == current_user_id)
            .order_by(UserBadge.awarded_at.desc())
        ).all()
    )
    badge_by_skill = {
        ub.badge.skill_id: ub
        for ub in earned_badges_orm
        if ub.badge and ub.badge.skill_id is not None
    }

    active_learning: list[ActiveLearningItemOut] = []
    active_teaching: list[ActiveTeachingItemOut] = []
    completed_learning: list[CompletedLearningItemOut] = []
    total_sessions_planned = 0
    total_sessions_completed = 0

    for r in reqs:
        if r.request_status not in (RequestStatus.ACCEPTED, RequestStatus.COMPLETED):
            continue

        # Directions where current_user_id is the learner
        directions = []
        if r.learner_id == current_user_id:
            directions.append((r.skill_id, r.teacher_id))
        if r.request_type == RequestType.SWAP and r.offered_skill_id and r.teacher_id == current_user_id:
            directions.append((r.offered_skill_id, r.learner_id))

        for skill_id, teacher_id in directions:
            skill = db.get(Skill, skill_id)
            teacher = db.get(User, teacher_id)
            if not skill or not teacher:
                continue

            planned = r.planned_sessions_count or 3
            dir_sessions = [
                s
                for s in all_sessions
                if s.request_id == r.request_id
                and s.session_skill_id == skill_id
                and s.learner_id == current_user_id
            ]
            done_sessions = [s for s in dir_sessions if s.session_status == SessionStatus.COMPLETED]
            done_count = len(done_sessions)
            total_sessions_planned += planned
            total_sessions_completed += done_count

            if done_count >= planned:
                latest_date = max((s.session_date for s in done_sessions), default=None)
                ub = badge_by_skill.get(skill_id)
                done_ids = [s.session_id for s in done_sessions]
                rev = (
                    db.scalar(
                        select(Review)
                        .where(Review.session_id.in_(done_ids), Review.reviewer_id == current_user_id)
                        .order_by(Review.created_at.desc())
                    )
                    if done_ids
                    else None
                )
                completed_learning.append(
                    CompletedLearningItemOut(
                        request_id=r.request_id,
                        skill_id=skill_id,
                        skill_name=skill.skill_name,
                        teacher_id=teacher_id,
                        teacher_name=teacher.name,
                        planned_sessions=planned,
                        completed_sessions=done_count,
                        completion_date=latest_date,
                        achieved_proficiency=ub.achieved_proficiency if ub else None,
                        badge_name=ub.badge.badge_name if ub else None,
                        badge_level=ub.badge.badge_level if ub else None,
                        rating=rev.rating if rev else None,
                        review_comment=rev.comment if rev else None,
                        review_session_id=max(done_ids) if done_ids else None,
                    )
                )
            else:
                next_ses = min(
                    (
                        s
                        for s in dir_sessions
                        if s.session_status in (SessionStatus.SCHEDULED, SessionStatus.IN_PROGRESS)
                    ),
                    key=lambda s: (s.session_date, s.start_time),
                    default=None,
                )
                active_learning.append(
                    ActiveLearningItemOut(
                        request_id=r.request_id,
                        request_type=r.request_type,
                        skill_id=skill_id,
                        skill_name=skill.skill_name,
                        teacher_id=teacher_id,
                        teacher_name=teacher.name,
                        planned_sessions=planned,
                        completed_sessions=done_count,
                        remaining_sessions=max(0, planned - done_count),
                        progress_percentage=round(min(100.0, (done_count / planned) * 100), 1),
                        next_session_date=next_ses.session_date if next_ses else None,
                        next_session_time=next_ses.start_time if next_ses else None,
                    )
                )

        # Directions where current_user_id is the teacher
        teaching_directions = []
        if r.teacher_id == current_user_id:
            teaching_directions.append((r.skill_id, r.learner_id))
        if r.request_type == RequestType.SWAP and r.offered_skill_id and r.learner_id == current_user_id:
            teaching_directions.append((r.offered_skill_id, r.teacher_id))

        for skill_id, learner_id in teaching_directions:
            skill = db.get(Skill, skill_id)
            learner = db.get(User, learner_id)
            if not skill or not learner:
                continue

            planned = r.planned_sessions_count or 3
            dir_sessions = [
                s
                for s in all_sessions
                if s.request_id == r.request_id
                and s.session_skill_id == skill_id
                and s.teacher_id == current_user_id
                and s.learner_id == learner_id
            ]
            done_count = sum(1 for s in dir_sessions if s.session_status == SessionStatus.COMPLETED)
            next_ses = min(
                (
                    s
                    for s in dir_sessions
                    if s.session_status in (SessionStatus.SCHEDULED, SessionStatus.IN_PROGRESS)
                ),
                key=lambda s: (s.session_date, s.start_time),
                default=None,
            )
            awarded_ub = db.scalar(
                select(UserBadge)
                .join(Badge, Badge.badge_id == UserBadge.badge_id)
                .where(
                    UserBadge.user_id == learner_id,
                    Badge.skill_id == skill_id,
                )
                .options(joinedload(UserBadge.badge))
                .order_by(UserBadge.awarded_at.desc())
            )
            active_teaching.append(
                ActiveTeachingItemOut(
                    request_id=r.request_id,
                    request_type=r.request_type,
                    skill_id=skill_id,
                    skill_name=skill.skill_name,
                    learner_id=learner_id,
                    learner_name=learner.name,
                    planned_sessions=planned,
                    completed_sessions=done_count,
                    remaining_sessions=max(0, planned - done_count),
                    progress_percentage=round(min(100.0, (done_count / planned) * 100), 1),
                    all_completed=done_count >= planned,
                    next_session_date=next_ses.session_date if next_ses else None,
                    next_session_time=next_ses.start_time if next_ses else None,
                    awarded_badge_name=awarded_ub.badge.badge_name if awarded_ub and awarded_ub.badge else None,
                    awarded_badge_level=awarded_ub.badge.badge_level if awarded_ub and awarded_ub.badge else None,
                    achieved_proficiency=awarded_ub.achieved_proficiency if awarded_ub else None,
                )
            )

    return ProgressOverviewOut(
        overall=OverallProgressStatsOut(
            active_skills_count=len(active_learning),
            completed_skills_count=len(completed_learning),
            total_sessions_planned=total_sessions_planned,
            total_sessions_completed=total_sessions_completed,
            upcoming_sessions_count=upcoming_sessions_count,
            pending_requests_count=pending_requests_count,
        ),
        active_learning=active_learning,
        active_teaching=active_teaching,
        completed_learning=completed_learning,
        earned_badges=[UserBadgeOut.model_validate(ub) for ub in earned_badges_orm],
    )
