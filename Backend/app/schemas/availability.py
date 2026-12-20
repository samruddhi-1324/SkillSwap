from datetime import date, time
from pydantic import BaseModel, Field, model_validator

from app.models.enums import DayOfWeek
from app.schemas.common import ORMModel


class AvailabilityCreateRequest(BaseModel):
    day_of_week: DayOfWeek
    start_time: time
    end_time: time
    timezone: str = Field(default="UTC", min_length=1, max_length=64)

    @model_validator(mode="after")
    def validate_time_range(self) -> "AvailabilityCreateRequest":
        if self.end_time <= self.start_time:
            raise ValueError("end_time must be later than start_time")
        return self


class AvailabilityUpdateRequest(BaseModel):
    day_of_week: DayOfWeek | None = None
    start_time: time | None = None
    end_time: time | None = None
    timezone: str | None = Field(default=None, min_length=1, max_length=64)


class AvailabilityOut(ORMModel):
    availability_id: int
    user_id: int
    day_of_week: DayOfWeek
    start_time: time
    end_time: time
    timezone: str


class OverlappingSlotOut(BaseModel):
    day_of_week: DayOfWeek
    start_time: time
    end_time: time
    timezone: str


class AvailableSlotOut(BaseModel):
    session_date: date
    day_of_week: DayOfWeek
    start_time: time
    end_time: time
    duration_minutes: int
    timezone: str
