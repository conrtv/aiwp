from datetime import date
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
Key = Literal["budget", "guests", "venue", "photography", "catering", "ceremony", "music", "invitations"]
Priority = Literal["high", "normal", "low"]
VERSION = "build-wedding-plan/v1"


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Profile(Strict):
    consultation_step: Literal["stage", "bookings", "setting", "vision", "priorities", "budget", "handoff"] | None = None
    planning_stage: Literal["newly_engaged", "already_planning", "coming_up"] | None = None
    aesthetic: Text | None = None
    traditions: Text | None = None
    delegation: Text | None = None
    wedding_date: date | None = Field(None, ge=date(1900, 1, 1))
    season: Text | None = None
    location: Text | None = None
    guests: int | None = Field(None, ge=0, le=100000)
    budget: float | None = Field(None, ge=0, le=100000000, allow_inf_nan=False)
    currency: str = Field("USD", pattern="^[A-Z]{3}$")
    priorities: Text | None = None
    completed: list[Key] = Field(default_factory=list, max_length=8)
    decisions: Text | None = None
    unassigned_deposit: bool = False


class Draft(Strict):
    key: Key
    title: Text
    priority: Priority
    weeks_before: int = Field(ge=0, le=104)
    dependencies: list[Key] = Field(max_length=7)
    reason: Text


class Existing(Draft):
    completed: bool
    manual: bool
    due_date: date | None = None


class Context(Strict):
    profile: Profile
    tasks: list[Existing]


class Proposal(Strict):
    assumptions: list[Text] = Field(max_length=8)
    tasks: list[Draft] = Field(max_length=8)
