from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.exceptions import AppException, ConflictException, ForbiddenException, NotFoundException
from app.models.communication import Review
from app.models.enums import SessionStatus
from app.models.learning import LearningSession
from app.models.user import User
from app.schemas.communication import ReviewCreateRequest, ReviewOut, UserRatingSummaryOut


def create_review(db: Session, reviewer_id: int, payload: ReviewCreateRequest) -> Review:
    session = db.get(LearningSession, payload.session_id)
    if session is None:
        raise NotFoundException("Learning session not found", code="SESSION_NOT_FOUND")

    if session.session_status != SessionStatus.COMPLETED:
        raise AppException("Only COMPLETED sessions can be reviewed", code="SESSION_NOT_COMPLETED")

    if reviewer_id not in (session.teacher_id, session.learner_id):
        raise ForbiddenException("Only participants of the session can submit a review")

    existing = db.scalar(
        select(Review.review_id).where(
            Review.session_id == payload.session_id,
            Review.reviewer_id == reviewer_id,
        )
    )
    if existing is not None:
        raise ConflictException("You have already reviewed this session", code="DUPLICATE_REVIEW")

    reviewee_id = session.learner_id if reviewer_id == session.teacher_id else session.teacher_id
    review = Review(
        session_id=payload.session_id,
        reviewer_id=reviewer_id,
        reviewee_id=reviewee_id,
        rating=payload.rating,
        comment=payload.comment,
    )
    db.add(review)
    db.commit()
    db.refresh(review)
    return review


def get_user_reviews(db: Session, user_id: int) -> UserRatingSummaryOut:
    if db.get(User, user_id) is None:
        raise NotFoundException("User not found", code="USER_NOT_FOUND")

    reviews = list(
        db.scalars(
            select(Review)
            .where(Review.reviewee_id == user_id)
            .order_by(Review.created_at.desc())
        ).all()
    )
    avg_val, count_val = db.execute(
        select(func.avg(Review.rating), func.count(Review.review_id)).where(Review.reviewee_id == user_id)
    ).one()

    reviewer_ids = {r.reviewer_id for r in reviews}
    reviewer_names = (
        {
            u.user_id: u.name
            for u in db.scalars(select(User).where(User.user_id.in_(reviewer_ids))).all()
        }
        if reviewer_ids
        else {}
    )

    review_items = []
    for r in reviews:
        item = ReviewOut.model_validate(r)
        item.reviewer_name = reviewer_names.get(r.reviewer_id)
        review_items.append(item)

    return UserRatingSummaryOut(
        user_id=user_id,
        average_rating=round(float(avg_val), 2) if avg_val is not None else None,
        review_count=int(count_val or 0),
        reviews=review_items,
    )
