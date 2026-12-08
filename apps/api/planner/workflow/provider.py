import json
import os
import re
from datetime import date, timedelta
from graphlib import CycleError, TopologicalSorter
from pathlib import Path

import httpx

from .schema import Context, Draft, Proposal

CATALOG = {
    "budget": ("Set your spending priorities", 48, []),
    "guests": ("Draft your guest list", 44, []),
    "venue": ("Shortlist ceremony and reception spaces", 40, ["guests"]),
    "photography": ("Shortlist photographers", 32, ["budget"]),
    "catering": ("Compare menus and catering quotes", 24, ["guests"]),
    "ceremony": ("Outline your ceremony", 16, []),
    "music": ("Plan music for the day", 16, []),
    "invitations": ("Prepare your invitations", 12, ["guests", "venue"]),
}
TERMS = {
    "photography": ("photo", "candid", "portrait"),
    "catering": ("food", "menu", "catering"),
    "music": ("music", "band", "dj"),
    "venue": ("venue", "space"),
    "ceremony": ("ceremony",),
}
CALENDAR = re.compile(
    r"\b(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}/\d{1,2}/\d{2,4}|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2})\b",
    re.IGNORECASE,
)


def validate(context: Context, proposal: Proposal):
    existing = {t.key: t for t in context.tasks}
    graph = {k: set(t.dependencies) for k, t in existing.items()}
    proposed = {t.key for t in proposal.tasks}
    if len(proposed) != len(proposal.tasks):
        raise ValueError("Duplicate task")
    for task in proposal.tasks:
        old = existing.get(task.key)
        if task.key in context.profile.completed or old and (old.manual or old.completed):
            raise ValueError("Protected task")
        if len(set(task.dependencies)) != len(task.dependencies):
            raise ValueError("Duplicate prerequisite")
        if set(task.dependencies) - (existing.keys() | proposed):
            raise ValueError("Missing prerequisite")
        graph[task.key] = set(task.dependencies)
    if not context.profile.wedding_date and CALENDAR.search(proposal.model_dump_json()):
        raise ValueError("Unconfirmed calendar deadline")
    try:
        tuple(TopologicalSorter(graph).static_order())
    except CycleError as exc:
        raise ValueError("Circular prerequisites") from exc
    return proposal


def deterministic(context: Context):
    p = context.profile
    existing = {t.key: t for t in context.tasks}
    items = []
    for key, (title, weeks, deps) in CATALOG.items():
        old = existing.get(key)
        if key in p.completed or old and (old.manual or old.completed):
            continue
        priority = "high" if key in ("budget", "guests") else "normal"
        reason = {
            "budget": "Set a spending ceiling before requesting quotes.",
            "guests": "A working headcount guides venue and meal estimates.",
            "venue": "Capacity and location narrow the search.",
            "photography": "Compare portfolios before choosing a photographer.",
            "catering": "Ask for itemized menus using your working headcount.",
            "ceremony": "Agree on the moments you want to include.",
            "music": "Decide which parts of the day need music.",
            "invitations": "Gather addresses once the guest list and location are settled.",
        }[key]
        if key == "budget" and p.budget is not None:
            title = f"Allocate your {p.currency} {p.budget:,.0f} budget"
            reason = "Use your confirmed ceiling to reserve essentials before optional extras."
        if key == "guests" and p.guests is not None:
            title = f"Draft a guest list for about {p.guests} people"
        if key == "venue" and p.location:
            title = f"Shortlist wedding spaces in {p.location[:120]}"
        if any(term in (p.priorities or "").lower() for term in TERMS.get(key, ())):
            priority = "high"
            reason = f"Your stated priorities include “{p.priorities[:180]}”. Compare options early."
        if key == "photography" and p.currency == "USD" and p.budget is not None and p.budget <= 10000:
            title = "Compare shorter photography coverage options"
            reason += " Request shorter coverage quotes to protect your budget."
        if p.planning_stage == "coming_up":
            # Compress suggested lead times for late arrivals. Keep relative timing if their date is open.
            weeks = weeks // 8
            if p.wedding_date:
                remaining_weeks = max(0, (p.wedding_date - date.today()).days // 7)
                weeks = min(weeks, remaining_weeks)
        item = Draft(
            key=key,
            title=title,
            priority=priority,
            weeks_before=weeks,
            dependencies=[d for d in deps if d not in p.completed],
            reason=reason,
        )
        target_date = p.wedding_date - timedelta(weeks=weeks) if p.wedding_date else None
        if (
            old is None
            or old.due_date != target_date
            or any(getattr(old, field) != getattr(item, field) for field in Draft.model_fields)
        ):
            items.append(item)
    assumptions = []
    if p.planning_stage == "coming_up":
        assumptions.append("Timing is condensed for the final stretch. Review each milestone against your booked vendors’ deadlines.")
    if not p.wedding_date:
        assumptions.append(
            "Timing is relative to your wedding" + (f" in {p.season[:120]}." if p.season else ".")
        )
    if p.budget is None:
        assumptions.append("Spending is open. Set a ceiling before seeking quotes.")
    if p.decisions:
        assumptions.append("Check the proposal against your additional decision notes before applying it.")
    return Proposal(tasks=items, assumptions=assumptions)


def model_id():
    if os.getenv("PLAN_PROVIDER", "deterministic") == "deterministic":
        return "deterministic/v1"
    return os.getenv("PLAN_MODEL", "gpt-4.1-mini")


def generate(context: Context):
    mode = os.getenv("PLAN_PROVIDER", "deterministic")
    if mode == "deterministic":
        return validate(context, deterministic(context))
    if mode != "openai":
        raise ValueError("Unknown provider")
    prompt = Path(__file__).with_name("prompt_v1.txt").read_text(encoding="utf-8")
    response = httpx.post(
        "https://api.openai.com/v1/chat/completions",
        timeout=30,
        headers={"Authorization": "Bearer " + os.environ["OPENAI_API_KEY"]},
        json={
            "model": model_id(),
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": prompt + "\n" + json.dumps(Proposal.model_json_schema())},
                {"role": "user", "content": context.model_dump_json()},
            ],
        },
    )
    response.raise_for_status()
    proposal = Proposal.model_validate_json(response.json()["choices"][0]["message"]["content"])
    return validate(context, proposal)
