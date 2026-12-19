from datetime import date, datetime, time
from pydantic import BaseModel, Field, model_validator

from app.models.enums import RequestStatus, RequestType, SessionStatus
from app.schemas.common import ORMModel


class LearningRequestCreate(BaseModel):
    teacher_id: int = Field(gt=0)
    skill_id: int = Field(gt=0)
    request_type: RequestType
    offered_skill_id: int | None = Field(default=None, gt=0)
    request_message: str | None = None

    @model_validator(mode="after")
    def validate_request_type_rules(self) -> "LearningRequestCreate":
        if self.request_type == RequestType.SWAP and self.offered_skill_id is None:
            raise ValueError("offered_skill_id is mandatory for SWAP requests")
        if self.request_type == RequestType.PAID and self.offered_skill_id is not None:
            raise ValueError("offered_skill_id must be null for PAID requests")
        if self.offered_skill_id is not None and self.offered_skill_id == self.skill_id:
            raise ValueError("skill_id and offered_skill_id cannot be the same")
        return self


class LearningRequestStatusUpdate(BaseModel):
    request_status: RequestStatus


class LearningRequestOut(ORMModel):
    request_id: int
    learner_id: int
    teacher_id: int
    skill_id: int
    offered_skill_id: int | None
    request_message: str | None
    request_status: RequestStatus
    request_type: RequestType
    created_at: datetime


class LearningSessionCreate(BaseModel):
    request_id: int = Field(gt=0)
    session_skill_id: int = Field(gt=0)
    teacher_id: int = Field(gt=0)
    learner_id: int = Field(gt=0)
    session_date: date
    start_time: time
    end_time: time

    @model_validator(mode="after")
    def validate_session(self) -> "LearningSessionCreate":
        if self.end_time <= self.start_time:
            raise ValueError("end_time must be later than start_time")
        if self.teacher_id == self.learner_id:
            raise ValueError("teacher_id and learner_id must be different users")
        return self


class LearningSessionReschedule(BaseModel):
    session_date: date
    start_time: time
    end_time: time

    @model_validator(mode="after")
    def validate_time_range(self) -> "LearningSessionReschedule":
        if self.end_time <= self.start_time:
            raise ValueError("end_time must be later than start_time")
        return self


class LearningSessionStatusUpdate(BaseModel):
    session_status: SessionStatus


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
    created_at: datetime
