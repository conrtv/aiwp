from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

from .photo.schema import Exclusion, Mode, Search
from .workflow.schema import Draft, Key, Priority, Profile, Proposal, Strict, Text


class WeddingName(Strict):
    name: Text = Field(max_length=100)


class Wedding(BaseModel):
    id: UUID
    name: str


class Revision(Strict):
    revision: int = Field(ge=0)


class ApiError(BaseModel):
    detail: str


class ProfileEdit(Revision):
    profile: Profile


class Invite(Strict):
    email: str = Field(pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$", max_length=254)


class Ticket(Strict):
    token: str = Field(min_length=20, max_length=100)


class InviteLink(Ticket):
    expires_at: datetime


class RequestJob(Strict):
    request_id: UUID
    consultation_revision: int | None = Field(default=None, ge=0)


class Answer(Strict):
    booking: Key | Literal["other"]


class Choice(Strict):
    key: Key
    title: Text
    weeks_before: int = Field(ge=0, le=104)
    priority: Priority


class Approval(Strict):
    proposal_updated_at: datetime
    selected: list[Choice] = Field(max_length=8)


class TaskEdit(Revision):
    title: Text
    priority: Priority
    weeks_before: int = Field(ge=0, le=104)
    completed: bool


class Task(Draft):
    completed: bool
    manual: bool
    due_date: date | None
    updated_by: UUID
    updated_at: datetime


class Job(BaseModel):
    id: UUID
    updated_at: datetime
    state: Literal["queued", "running", "needs_input", "ready_for_review", "completed", "failed", "canceled"]
    revision: int
    workflow: str
    model: str | None
    question: str | None
    failure: str | None
    proposal: Proposal | None
    created_at: datetime
    approved_by: UUID | None
    approved_at: datetime | None
    selected_keys: list[Key] | None


class Event(BaseModel):
    id: int
    actor: str
    kind: str
    detail: str
    created_at: datetime


class Workspace(Wedding):
    photography: Search | None
    photography_provider: Mode
    photography_exclusions: list[Exclusion]
    revision: int
    profile: Profile
    updated_by: UUID
    updated_at: datetime
    tasks: list[Task]
    jobs: list[Job]
    activity: list[Event]
    members: list[str]
    stale_fields: list[str]


class Health(BaseModel):
    status: str
    provider: str
