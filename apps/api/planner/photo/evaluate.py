"""Opt-in live adapter check using a fictional wedding brief."""

import os

from .. import config  # noqa: F401 - load the repository environment before checking credentials
from .research import discover
from .schema import Brief, Snapshot


def main():
    if not os.getenv("BRAVE_SEARCH_API_KEY"):
        raise SystemExit("Set BRAVE_SEARCH_API_KEY in the server environment to verify live discovery.")
    ctx = Snapshot(
        brief=Brief(hours=8, ceiling="2500"),
        provider="brave",
        area="Madison, Wisconsin",
        style="documentary",
        date=None,
        season="autumn",
        currency="USD",
        booked=False,
        exclusions=[],
    )
    findings = discover(ctx)
    if not findings:
        raise SystemExit(
            "Search returned no eligible studio pages. Inspect the region and adapter before release."
        )
    for finding in findings:
        print(finding.model_dump_json(indent=2))
    print(
        "Review each source for studio identity, service area, style, and price basis. Availability requires a reply."
    )


if __name__ == "__main__":
    main()
