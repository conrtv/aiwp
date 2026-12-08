from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from psycopg.types.json import Jsonb

from ..auth import Member, identity
from ..db import connect, event
from ..domain import job_for, wedding_for
from . import schema as s
from .research import inquiry
from .service import advance, changed, check_version, exclusions_for, prepare, save_exclusions

router = APIRouter(prefix="/weddings/{wid}/photography", tags=["Photography"])
User = Depends(identity)


def locked(db, wid, jid, user):
    wedding = wedding_for(db, wid, user, True)
    job = job_for(db, wid, jid, s.VERSION)
    return wedding, job


def actionable(wedding, job, body):
    check_version(job, body)
    if job["state"] not in ("ready_for_review", "waiting_external"):
        raise HTTPException(409, "The shortlist is not open for this action.")
    ctx = s.Snapshot.model_validate(job["snapshot"])
    if changed(wedding, ctx):
        raise HTTPException(
            409, "Wedding details changed. Refresh the search before preparing or recording new inquiries."
        )
    return ctx


@router.post("", status_code=202, response_model=UUID)
def start(wid: UUID, body: s.Start, user: Member = User):
    with connect() as db:
        w = wedding_for(db, wid, user, True)
        prior = db.execute(
            """select j.id,j.workflow from job_requests r join jobs j on j.id=r.job_id
            where r.wedding_id=%s and r.request_id=%s""",
            (wid, body.request_id),
        ).fetchone()
        if prior:
            if prior["workflow"] != s.VERSION:
                raise HTTPException(409, "This request ID belongs to another workflow.")
            return prior["id"]
        if db.execute(
            "select 1 from jobs where wedding_id=%s and workflow=%s and state not in ('completed','canceled')",
            (wid, s.VERSION),
        ).fetchone():
            raise HTTPException(409, "Your photographer job is already open. Continue it from Photography.")
        exclusions = body.exclusions if "exclusions" in body.model_fields_set else exclusions_for(db,wid)
        ctx = prepare(db, w, body.brief, exclusions, user.id)
        row = db.execute(
            """insert into jobs(wedding_id,state,requested_by,revision,snapshot,workflow,model)
            values (%s,'queued',%s,%s,%s,%s,%s) returning id""",
            (wid, user.id, w["revision"], Jsonb(ctx.model_dump(mode="json")), s.VERSION, ctx.provider),
        ).fetchone()
        db.execute("insert into job_requests values (%s,%s,%s)", (wid, body.request_id, row["id"]))
        event(db, wid, user.id, "photography", "Delegated Find our photographer.")
        return row["id"]


@router.post("/{jid}/revise", status_code=202, response_model=UUID)
def revise(wid: UUID, jid: UUID, body: s.Revise, user: Member = User):
    with connect() as db:
        w, job = locked(db, wid, jid, user)
        check_version(job, body)
        if job["state"] in ("completed", "canceled"):
            raise HTTPException(409, "This search is closed.")
        ctx = prepare(db, w, body.brief, body.exclusions, user.id)
        db.execute(
            """update jobs set state='queued',snapshot=%s,attempts=0,lease_id=null,lease_until=null,
            revision=%s,question=null,failure=null,model=%s,updated_at=clock_timestamp() where id=%s""",
            (Jsonb(ctx.model_dump(mode="json")), w["revision"], ctx.provider, jid),
        )
        event(db, wid, user.id, "photography", "Updated the photography brief and queued research.")
        return jid


@router.post("/{jid}/drafts", response_model=UUID)
def drafts(wid: UUID, jid: UUID, body: s.Select, user: Member = User):
    with connect() as db:
        w, job = locked(db, wid, jid, user)
        ctx = actionable(w, job, body)
        rows = db.execute(
            "select * from photographers where job_id=%s and id=any(%s) and active and contacted_at is null",
            (jid, body.ids),
        ).fetchall()
        if len(rows) != len(set(body.ids)):
            raise HTTPException(409, "Select current candidates who have not been contacted.")
        for row in rows:
            db.execute(
                "update photographers set draft=%s where id=%s", (inquiry(ctx, row["name"]), row["id"])
            )
        advance(
            db,
            job,
            user.id,
            job["state"],
            "Prepared photography inquiries for " + ", ".join(r["name"] for r in rows) + ".",
        )
        return jid


@router.post("/{jid}/candidates/{cid}/contact", response_model=UUID)
def contact(wid: UUID, jid: UUID, cid: UUID, body: s.Contact, user: Member = User):
    with connect() as db:
        w, job = locked(db, wid, jid, user)
        row = db.execute("select * from photographers where job_id=%s and id=%s", (jid, cid)).fetchone()
        if not row:
            raise HTTPException(404, "Candidate not found.")
        if row["contacted_at"]:
            return jid
        actionable(w, job, body)
        if not row["active"] or not row["draft"]:
            raise HTTPException(409, "Review the candidate and prepare an inquiry first.")
        db.execute(
            "update photographers set contacted_at=now(),contacted_by=%s,contact_method=%s where id=%s",
            (user.id, body.method, cid),
        )
        advance(
            db,
            job,
            user.id,
            "waiting_external",
            f"Recorded manual photography contact with {row['name']} by {body.method.lower()}. Waiting for a reply.",
        )
        return jid


@router.post("/{jid}/candidates/{cid}/exclude", response_model=UUID)
def exclude(wid: UUID, jid: UUID, cid: UUID, body: s.Exclude, user: Member = User):
    with connect() as db:
        w, job = locked(db, wid, jid, user)
        ctx = actionable(w, job, body)
        row = db.execute(
            "select * from photographers where id=%s and job_id=%s and active and contacted_at is null",
            (cid, jid),
        ).fetchone()
        if not row:
            raise HTTPException(404, "Open candidate not found.")
        items = [*exclusions_for(db, wid), s.Exclusion(name=row["name"], reason=body.reason)]
        if len(items) > 20:
            raise HTTPException(422, "Review the existing exclusions before adding another.")
        save_exclusions(db, wid, user.id, items)
        ctx.exclusions = items
        db.execute("update photographers set active=false,draft=null where id=%s", (cid,))
        db.execute("update jobs set snapshot=%s where id=%s", (Jsonb(ctx.model_dump(mode="json")), jid))
        advance(
            db, job, user.id, job["state"], f"Excluded {row['name']} from photography searches: {body.reason}"
        )
        return jid


@router.post("/{jid}/cancel", response_model=UUID)
def cancel(wid: UUID, jid: UUID, body: s.Version, user: Member = User):
    with connect() as db:
        _, job = locked(db, wid, jid, user)
        if job["state"] == "canceled":
            return jid
        check_version(job, body)
        db.execute("update jobs set lease_id=null,lease_until=null where id=%s", (jid,))
        advance(db, job, user.id, "canceled", "Closed the photography search. Contact history is retained.")
        return jid
