from datetime import datetime
from pydantic import BaseModel, Field

from app.schemas.common import ORMModel


class MessageCreateRequest(BaseModel):
    receiver_id: int = Field(gt=0)
    request_id: int | None = Field(default=None, gt=0)
    message_content: str = Field(min_length=1, max_length=5000)


class MessageOut(ORMModel):
    message_id: int
    sender_id: int
    receiver_id: int
    request_id: int | None
    message_content: str
    sent_at: datetime
    is_read: bool


class ReviewCreateRequest(BaseModel):
    session_id: int = Field(gt=0)
    rating: int = Field(ge=1, le=5)
    comment: str | None = Field(default=None, max_length=2000)


class ReviewOut(ORMModel):
    review_id: int
    session_id: int
    reviewer_id: int
    reviewee_id: int
    rating: int
    comment: str | None
    created_at: datetime
    reviewer_name: str | None = None


class UserRatingSummaryOut(BaseModel):
    user_id: int
    average_rating: float | None
    review_count: int
    reviews: list[ReviewOut]
