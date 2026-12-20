from datetime import date, datetime, time
from pydantic import BaseModel, Field, model_validator

from app.models.enums import BadgeLevel, ProficiencyLevel, RequestStatus, RequestType, SessionMode, SessionStatus
from app.schemas.badge_admin import UserBadgeOut
from app.schemas.common import ORMModel


class LearningRequestCreate(BaseModel):
    teacher_id: int = Field(gt=0)
    skill_id: int = Field(gt=0)
    request_type: RequestType
    offered_skill_id: int | None = Field(default=None, gt=0)
    request_message: str | None = None
    planned_duration_weeks: int | None = Field(default=4, ge=1, le=52)
    planned_sessions_per_week: int | None = Field(default=2, ge=1, le=14)
    planned_sessions_count: int | None = Field(default=None, ge=1, le=50)

    # Optional initial slot booking attached to the request
    session_date: date | None = None
    start_time: time | None = None
    duration_minutes: int = Field(default=60)
    session_mode: SessionMode = SessionMode.ONLINE
    meeting_link: str | None = Field(default=None, max_length=500)
    meeting_location: str | None = Field(default=None, max_length=255)
    timezone: str = Field(default="UTC", max_length=64)

    @model_validator(mode="after")
    def validate_request_type_rules(self) -> "LearningRequestCreate":
        if self.request_type == RequestType.SWAP and self.offered_skill_id is None:
            raise ValueError("offered_skill_id is mandatory for SWAP requests")
        if self.request_type == RequestType.PAID and self.offered_skill_id is not None:
            raise ValueError("offered_skill_id must be null for PAID requests")
        if self.offered_skill_id is not None and self.offered_skill_id == self.skill_id:
            raise ValueError("skill_id and offered_skill_id cannot be the same")
        if (self.session_date is None) != (self.start_time is None):
            raise ValueError("Both session_date and start_time must be provided together")
        if self.duration_minutes not in (30, 60, 90):
            raise ValueError("duration_minutes must be 30, 60, or 90")
        return self


class LearningRequestStatusUpdate(BaseModel):
    request_status: RequestStatus


class LearningRequestAcceptPayload(BaseModel):
    request_type: RequestType | None = None
    offered_skill_id: int | None = Field(default=None, gt=0)


class LearningRequestOut(ORMModel):
    request_id: int
    learner_id: int
    teacher_id: int
    skill_id: int
    offered_skill_id: int | None
    request_message: str | None
    request_status: RequestStatus
    request_type: RequestType
    planned_duration_weeks: int | None
    planned_sessions_per_week: int | None
    planned_sessions_count: int | None
    created_at: datetime


class LearningSessionCreate(BaseModel):
    request_id: int = Field(gt=0)
    session_skill_id: int = Field(gt=0)
    teacher_id: int = Field(gt=0)
    learner_id: int = Field(gt=0)
    session_date: date
    start_time: time
    end_time: time | None = None
    duration_minutes: int = Field(default=60)
    session_mode: SessionMode = SessionMode.ONLINE
    meeting_link: str | None = Field(default=None, max_length=500)
    meeting_location: str | None = Field(default=None, max_length=255)
    timezone: str = Field(default="UTC", max_length=64)

    @model_validator(mode="after")
    def validate_session(self) -> "LearningSessionCreate":
        if self.end_time is not None and self.end_time <= self.start_time:
            raise ValueError("end_time must be later than start_time")
        if self.end_time is None and self.duration_minutes not in (30, 60, 90):
            raise ValueError("duration_minutes must be 30, 60, or 90")
        if self.teacher_id == self.learner_id:
            raise ValueError("teacher_id and learner_id must be different users")
        return self


class LearningSessionReschedule(BaseModel):
    session_date: date
    start_time: time
    end_time: time | None = None
    duration_minutes: int = Field(default=60)

    @model_validator(mode="after")
    def validate_time_range(self) -> "LearningSessionReschedule":
        if self.end_time is not None and self.end_time <= self.start_time:
            raise ValueError("end_time must be later than start_time")
        if self.end_time is None and self.duration_minutes not in (30, 60, 90):
            raise ValueError("duration_minutes must be 30, 60, or 90")
        return self


class LearningSessionStatusUpdate(BaseModel):
    session_status: SessionStatus


class LearningSessionMeetingUpdate(BaseModel):
    session_mode: SessionMode | None = None
    meeting_link: str | None = Field(default=None, max_length=500)
    meeting_location: str | None = Field(default=None, max_length=255)
    timezone: str | None = Field(default=None, max_length=64)


class LearningSessionOut(ORMModel):
    session_id: int
    request_id: int
    session_skill_id: int
    teacher_id: int
    learner_id: int
    session_date: date
    start_time: time
    end_time: time
    session_status: SessionStatus
    session_mode: SessionMode
    meeting_link: str | None
    meeting_location: str | None
    timezone: str
    confirmation_expires_at: datetime | None
    created_at: datetime


class DirectionProgressOut(BaseModel):
    skill_id: int
    teacher_id: int
    learner_id: int
    planned_sessions: int
    completed_sessions: int
    remaining_sessions: int
    progress_percentage: float


class CourseProgressOut(BaseModel):
    request_id: int
    request_type: RequestType
    planned_duration_weeks: int
    planned_sessions_per_week: int
    total_planned_sessions: int
    completed_sessions: int
    remaining_sessions: int
    progress_percentage: float
    main_direction: DirectionProgressOut
    exchange_direction: DirectionProgressOut | None = None


class LearningSessionBatchItem(BaseModel):
    session_skill_id: int = Field(gt=0)
    teacher_id: int = Field(gt=0)
    learner_id: int = Field(gt=0)
    session_date: date
    start_time: time
    duration_minutes: int = Field(default=60)
    session_mode: SessionMode = SessionMode.ONLINE
    meeting_link: str | None = Field(default=None, max_length=500)
    meeting_location: str | None = Field(default=None, max_length=255)
    timezone: str = Field(default="UTC", max_length=64)


class LearningSessionBatchCreate(BaseModel):
    sessions: list[LearningSessionBatchItem] = Field(min_length=1, max_length=20)


class ConfirmSkillCompletionRequest(BaseModel):
    skill_id: int = Field(gt=0)
    learner_id: int = Field(gt=0)
    achieved_proficiency: ProficiencyLevel


class OverallProgressStatsOut(BaseModel):
    active_skills_count: int
    completed_skills_count: int
    total_sessions_planned: int
    total_sessions_completed: int
    upcoming_sessions_count: int
    pending_requests_count: int


class ActiveLearningItemOut(BaseModel):
    request_id: int
    request_type: RequestType
    skill_id: int
    skill_name: str
    teacher_id: int
    teacher_name: str
    planned_sessions: int
    completed_sessions: int
    remaining_sessions: int
    progress_percentage: float
    next_session_date: date | None = None
    next_session_time: time | None = None


class CompletedLearningItemOut(BaseModel):
    request_id: int
    skill_id: int
    skill_name: str
    teacher_id: int
    teacher_name: str
    planned_sessions: int
    completed_sessions: int
    completion_date: date | None = None
    achieved_proficiency: ProficiencyLevel | None = None
    badge_name: str | None = None
    badge_level: BadgeLevel | None = None
    rating: int | None = None
    review_comment: str | None = None
    review_session_id: int | None = None


class ActiveTeachingItemOut(BaseModel):
    request_id: int
    request_type: RequestType
    skill_id: int
    skill_name: str
    learner_id: int
    learner_name: str
    planned_sessions: int
    completed_sessions: int
    remaining_sessions: int
    progress_percentage: float
    all_completed: bool
    next_session_date: date | None = None
    next_session_time: time | None = None
    awarded_badge_name: str | None = None
    awarded_badge_level: BadgeLevel | None = None
    achieved_proficiency: ProficiencyLevel | None = None


class ProgressOverviewOut(BaseModel):
    overall: OverallProgressStatsOut
    active_learning: list[ActiveLearningItemOut]
    active_teaching: list[ActiveTeachingItemOut] = []
    completed_learning: list[CompletedLearningItemOut]
    earned_badges: list[UserBadgeOut]
