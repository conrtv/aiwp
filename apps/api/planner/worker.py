"""Run one or more independent workers against the PostgreSQL queue."""

import logging
import time
from uuid import uuid4

import httpx
from psycopg import OperationalError
from psycopg.types.json import Jsonb

from .db import connect, event
from .photo.schema import VERSION as PHOTO_VERSION
from .photo.service import record_results, run_search
from .workflow.provider import generate, model_id
from .workflow.schema import Context

log = logging.getLogger("planner.worker")
MAX_ATTEMPTS = 3


def claim():
    with connect() as db:
        row = db.execute("""select * from jobs where state='queued' or
                         (state='running' and lease_until<now()) order by created_at
                         limit 1 for update skip locked""").fetchone()
        if not row:
            return None
        if row["attempts"] >= MAX_ATTEMPTS:
            db.execute(
                """update jobs set state='failed',lease_id=null,lease_until=null,
                       updated_at=now(),failure='Worker interrupted repeatedly. Retry the plan.' where id=%s""",
                (row["id"],),
            )
            event(db, row["wedding_id"], None, "failed", "Planning stopped after repeated interruptions.")
            log.warning(
                "job=%s workflow=%s model=%s outcome=failed latency_ms=0",
                row["id"],
                row["workflow"],
                row["model"],
            )
            return None
        photo = row["workflow"] == PHOTO_VERSION
        model = row["snapshot"]["provider"] if photo else model_id()
        event(
            db,
            row["wedding_id"],
            None,
            "running",
            "Started researching photography options." if photo else "Started preparing the proposal.",
        )
        return db.execute(
            """update jobs set state='running', attempts=attempts+1, lease_id=%s,
                          lease_until=now()+interval '2 minutes',updated_at=now(),model=%s where id=%s returning *""",
            (uuid4(), model, row["id"]),
        ).fetchone()


def process(job):
    start = time.monotonic()
    proposal = question = failure = None
    findings = None
    error_kind = None
    photo = job["workflow"] == PHOTO_VERSION
    try:
        if photo:
            context, findings, state, question = run_search(job)
            detail = question or f"Prepared {len(findings)} photography options for review."
        elif (context := Context.model_validate(job["snapshot"])).profile.unassigned_deposit:
            state = "needs_input"
            question = "Which booking did your deposit secure?"
            detail = "Asked which booking was secured to avoid proposing the same work."
        else:
            proposal = generate(context)
            state = "ready_for_review"
            detail = f"Proposed {len(proposal.tasks)} task changes for review."
    except (ValueError, KeyError, IndexError, TypeError, httpx.HTTPError) as exc:
        error_kind = type(exc).__name__
        if job["attempts"] < MAX_ATTEMPTS:
            state, detail = "queued", "Queued another attempt after a provider or validation error."
        else:
            state = "failed"
            failure = "The planner could not produce a valid proposal. Retry when ready."
            if photo:
                failure = "Research is unavailable. Retry the search or enter photographer names to continue."
            detail = failure
    elapsed = round(1000 * (time.monotonic() - start))
    with connect() as db:
        updated = db.execute(
            """update jobs set state=%s,proposal=%s,question=%s,failure=%s,latency_ms=%s,
                             lease_id=null,lease_until=null,updated_at=now() where id=%s and state='running'
                             and lease_id=%s returning id""",
            (
                state,
                Jsonb(proposal.model_dump(mode="json")) if proposal else None,
                question,
                failure,
                elapsed,
                job["id"],
                job["lease_id"],
            ),
        ).fetchone()
        if updated:
            if photo and findings is not None:
                state = record_results(db, job, findings, state)
            event(db, job["wedding_id"], None, state, detail)
    log.info(
        "job=%s workflow=%s model=%s latency_ms=%s outcome=%s attempt=%s error_kind=%s",
        job["id"],
        job["workflow"],
        job["model"],
        elapsed,
        state if updated else "superseded",
        job["attempts"],
        error_kind,
    )


def run_once():
    job = claim()
    if job:
        process(job)
    return bool(job)


def main():
    logging.basicConfig(level=logging.INFO)
    while True:
        try:
            if not run_once():
                time.sleep(1)
        except OperationalError:
            log.warning("Database unavailable. Reconnecting.")
            time.sleep(3)


if __name__ == "__main__":
    main()
