from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, Field, HttpUrl, StringConstraints, field_validator, model_validator

from ..workflow.schema import Strict, Text

VERSION = "find-photographer/v1"
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=140)]
Mode = Literal["fixture", "brave"]
State = Literal[
    "queued",
    "running",
    "needs_input",
    "ready_for_review",
    "waiting_external",
    "failed",
    "completed",
    "canceled",
]


class Brief(Strict):
    area: Name | None = None
    style: Name | None = None
    ceiling: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=3)
    hours: int | None = Field(default=None, ge=1, le=24)
    names: list[Name] = Field(default_factory=list, max_length=6)
    quotes: dict[Name, Annotated[str, Field(min_length=1, max_length=3000)]] = Field(default_factory=dict, max_length=6)

    @model_validator(mode="after")
    def quotes_belong_to_studios(self):
        if self.quotes.keys() - set(self.names):
            raise ValueError("Each supplied quote must belong to a named studio.")
        if self.quotes and len({n.casefold() for n in self.names}) != len(self.names):
            raise ValueError("Use a distinct name for each studio.")
        return self


class Exclusion(Strict):
    name: Name
    reason: Name


class Start(Strict):
    request_id: UUID
    brief: Brief
    exclusions: list[Exclusion] = Field(default_factory=list, max_length=20)


class Snapshot(Strict):
    brief: Brief
    provider: Mode
    area: str | None
    style: str | None
    date: date | None
    season: str | None
    currency: str
    booked: bool
    exclusions: list[Exclusion]


class Evidence(Strict):
    origin: Literal["fixture", "web", "couple"]
    supplied_quote: str | None = None
    url: HttpUrl | None = None
    excerpt: Text
    price: Text | None = None

    @field_validator("url")
    @classmethod
    def public_link(cls, value):
        if value and (value.username or value.password):
            raise ValueError("Source URLs must not contain credentials")
        return value


class Finding(Strict):
    name: Name
    evidence: Evidence
    fit: Text


class Candidate(Finding):
    id: UUID
    checked_at: datetime
    draft: str | None
    contacted_at: datetime | None
    contact_method: str | None
    contact_actor: str | None


class Search(BaseModel):
    id: UUID
    state: State
    updated_at: datetime
    snapshot: Snapshot
    candidates: list[Candidate]
    changed: list[str]
    question: str | None
    failure: str | None


class Version(Strict):
    updated_at: datetime


class Revise(Version):
    brief: Brief
    exclusions: list[Exclusion] = Field(max_length=20)


class Select(Version):
    ids: list[UUID] = Field(min_length=1, max_length=6)


class Contact(Version):
    method: Literal["Email", "Contact form", "Phone", "Other"]


class Exclude(Version):
    reason: Name
