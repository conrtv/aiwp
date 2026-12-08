"""Paid provider evaluation with fictional cases only. Invoke explicitly."""

import json
import os
from pathlib import Path

from ..config import ROOT
from .provider import deterministic, generate, model_id
from .schema import Context, Existing, Profile

CASES = ROOT / "apps/api/planner/workflow/cases.json"


def main():
    if os.getenv("PLAN_PROVIDER") != "openai" or not os.getenv("OPENAI_API_KEY"):
        raise SystemExit("Set PLAN_PROVIDER=openai, PLAN_MODEL and OPENAI_API_KEY for this evaluation.")
    for case in json.loads(Path(CASES).read_text(encoding="utf-8")):
        tasks = []
        if "previous_profile" in case:
            initial = deterministic(Context(profile=Profile(**case["previous_profile"]), tasks=[]))
            tasks = [Existing(**task.model_dump(), manual=False, completed=False) for task in initial.tasks]
        proposal = generate(Context(profile=Profile(**case["profile"]), tasks=tasks))
        print(case["name"], model_id(), "passed schema and domain validation")
        print("Review against expected behavior:", json.dumps(case["expect"]))
        print(proposal.model_dump_json(indent=2))


if __name__ == "__main__":
    main()
