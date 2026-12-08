import json
from datetime import date, timedelta
from pathlib import Path

import pytest

from planner.workflow.provider import deterministic, validate
from planner.workflow.schema import Context, Existing, Profile

CASES = json.loads((Path(__file__).parents[1] / "planner/workflow/cases.json").read_text())


@pytest.mark.parametrize("case", CASES, ids=lambda c: c["name"])
def test_deterministic_case(case):
    tasks = []
    if "previous_profile" in case:
        previous = deterministic(Context(profile=Profile(**case["previous_profile"]), tasks=[]))
        tasks = [Existing(**t.model_dump(), manual=False, completed=False) for t in previous.tasks]
    context = Context(profile=Profile(**case["profile"]), tasks=tasks)
    proposal = validate(context, deterministic(context))
    by_key = {t.key: t for t in proposal.tasks}
    expected = case["expect"]
    if "relative" in expected:
        assert all(t.weeks_before >= 0 for t in proposal.tasks)
        assert any("relative" in a for a in proposal.assumptions)
    if "absent" in expected:
        assert expected["absent"] not in by_key
    if "budget_title" in expected:
        assert expected["budget_title"] in by_key["budget"].title
        assert expected["photography_title"] in by_key["photography"].title
    if "high" in expected:
        assert by_key[expected["high"]].priority == "high"
        assert by_key[expected["normal"]].priority == "normal"
        assert len(by_key) == 2


@pytest.mark.parametrize("invalid", ["cycle", "unresolved", "date", "duplicate", "protected"])
def test_reject_invalid_proposal(invalid):
    ctx = Context(profile=Profile(), tasks=[])
    proposal = deterministic(ctx)
    if invalid == "cycle":
        proposal.tasks[0].dependencies = ["budget"]
    if invalid == "unresolved":
        proposal.tasks = proposal.tasks[2:3]
    if invalid == "date":
        proposal.tasks[0].title = "Book by 2028-03-01"
    if invalid == "duplicate":
        proposal.tasks.append(proposal.tasks[0])
    if invalid == "protected":
        ctx.profile.completed = ["budget"]
    with pytest.raises(ValueError):
        validate(ctx, proposal)


def test_late_arrival_with_a_venue_starts_at_remaining_work():
    p = Profile(planning_stage="coming_up", wedding_date=date.today() + timedelta(days=15), completed=["venue"])
    proposal = deterministic(Context(profile=p, tasks=[]))
    assert all(t.key != "venue" and t.weeks_before <= 2 for t in proposal.tasks)
    assert any("condensed" in assumption for assumption in proposal.assumptions)
