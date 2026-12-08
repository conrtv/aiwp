import hashlib
import os
import secrets
from uuid import UUID

from fastapi import Depends, FastAPI, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from psycopg import OperationalError
from psycopg.types.json import Jsonb

from . import models as m
from .auth import Member, identity
from .db import connect, event
from .domain import (
    changes_since,
    check_revision,
    context_for,
    due_date,
    job_for,
    queue_again,
    save_profile,
    task_rows,
    wedding_for,
)
from .photo import research
from .photo.routes import router as photo_router
from .photo.service import current_search, exclusions_for
from .workflow.provider import model_id, validate
from .workflow.schema import VERSION, Key, Profile, Proposal

app = FastAPI(
    title="AI Wedding Planner",
    version="1.0.0",
    responses={code: {"model": m.ApiError} for code in (401, 403, 404, 409, 422, 503)},
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("WEB_ORIGIN", "http://localhost:3000,http://localhost:8081").split(","),
    allow_methods=["GET", "POST", "PUT", "PATCH"],
    allow_headers=["Authorization", "Content-Type"],
)
User = Depends(identity)
app.include_router(photo_router)


@app.exception_handler(OperationalError)
async def database_unavailable(request, exc):
    return JSONResponse({"detail": "The workspace database is unavailable. Try again."}, status_code=503)


@app.exception_handler(RequestValidationError)
async def invalid(request, exc):
    fields = [".".join(str(i) for i in e["loc"][1:]) for e in exc.errors()]
    return JSONResponse({"detail": "Check these fields: " + ", ".join(fields)}, status_code=422)


@app.get("/health", response_model=m.Health)
def health():
    with connect() as db:
        db.execute("select 1")
    return {"status": "online", "provider": model_id()}


@app.get("/weddings", response_model=list[m.Wedding])
def weddings(user: Member = User):
    with connect() as db:
        return db.execute(
            """select w.id,w.name from weddings w join members m on w.id=m.wedding_id
                             where m.user_id=%s order by w.name""",
            (user.id,),
        ).fetchall()


@app.post("/weddings", response_model=m.Wedding, status_code=201)
def create(body: m.WeddingName, user: Member = User):
    with connect() as db:
        row = db.execute(
            "insert into weddings(name,updated_by) values (%s,%s) returning *", (body.name, user.id)
        ).fetchone()
        db.execute("insert into members values (%s,%s,%s)", (row["id"], user.id, user.email))
        event(db, row["id"], user.id, "created", "Created the wedding workspace.")
        return row


@app.get("/weddings/{wid}", response_model=m.Workspace)
def workspace(wid: UUID, user: Member = User):
    with connect() as db:
        db.execute("set transaction isolation level repeatable read, read only")
        wedding = wedding_for(db, wid, user)
        tasks = task_rows(db, wid)
        jobs = db.execute(
            "select * from jobs where wedding_id=%s and workflow=%s order by created_at desc", (wid, VERSION)
        ).fetchall()
        events = db.execute(
            """select a.*, coalesce(m.email,'Planner') as actor_name from activity a
                            left join members m on m.wedding_id=a.wedding_id and m.user_id=a.actor
                            where a.wedding_id=%s order by a.id desc limit 150""",
            (wid,),
        ).fetchall()
        members = db.execute(
            "select email from members where wedding_id=%s order by email", (wid,)
        ).fetchall()
        current = context_for(wedding, tasks)
        stale = []
        if jobs and jobs[0]["state"] == "ready_for_review" and jobs[0]["revision"] != wedding["revision"]:
            stale = changes_since(jobs[0]["snapshot"], current) or ["workspace revision"]
        return dict(
            **wedding,
            photography=current_search(db, wedding),
            photography_provider=research.provider(),
            photography_exclusions=exclusions_for(db, wid),
            tasks=[{k: t[k] for k in m.Task.model_fields} for t in tasks],
            jobs=jobs,
            members=[r["email"] for r in members],
            stale_fields=stale,
            activity=[dict(e, actor=e["actor_name"]) for e in events],
        )


@app.put("/weddings/{wid}/profile", response_model=m.Revision)
def profile(wid: UUID, body: m.ProfileEdit, user: Member = User):
    with connect() as db:
        w = wedding_for(db, wid, user, True)
        check_revision(w, body.revision)
        # Older full-profile editors do not know about the consultation fields.
        current = Profile.model_validate(w["profile"])
        protected = {"consultation_step", "planning_stage", "aesthetic", "traditions", "delegation"}
        retained = {key: getattr(current, key) for key in protected - body.profile.model_fields_set}
        saved = save_profile(db, w, body.profile.model_copy(update=retained), user.id)
        return {"revision": saved["revision"]}


@app.post("/weddings/{wid}/invitations", response_model=m.InviteLink)
def invite(wid: UUID, body: m.Invite, user: Member = User):
    with connect() as db:
        wedding_for(db, wid, user, True)
        token = secrets.token_urlsafe(32)
        digest = hashlib.sha256(token.encode()).hexdigest()
        email = body.email.strip().lower()
        row = db.execute(
            """insert into invitations values (%s,%s,%s,now()+interval '48 hours',null,%s)
                            returning expires_at""",
            (digest, wid, email, user.id),
        ).fetchone()
        event(db, wid, user.id, "invited", f"Created a partner invitation for {email}.")
        return dict(token=token, **row)


@app.post("/invitations/redeem", response_model=m.Wedding)
def redeem(body: m.Ticket, user: Member = User):
    with connect() as db:
        digest = hashlib.sha256(body.token.encode()).hexdigest()
        row = db.execute(
            """update invitations set redeemed_at=now() where digest=%s and email=%s
                            and redeemed_at is null and expires_at>now() returning wedding_id""",
            (digest, user.email),
        ).fetchone()
        if not row:
            raise HTTPException(404, "Invitation unavailable. Check the account or request a fresh link.")
        wid = row["wedding_id"]
        db.execute("insert into members values (%s,%s,%s) on conflict do nothing", (wid, user.id, user.email))
        event(db, wid, user.id, "joined", "Joined the wedding workspace.")
        return wedding_for(db, wid, user)


@app.post("/weddings/{wid}/jobs", response_model=m.Job, status_code=202)
def submit(wid: UUID, body: m.RequestJob, user: Member = User):
    with connect() as db:
        w = wedding_for(db, wid, user, True)
        prior = db.execute(
            """select j.* from job_requests r join jobs j on j.id=r.job_id
                            where r.wedding_id=%s and r.request_id=%s""",
            (wid, body.request_id),
        ).fetchone()
        if prior:
            if prior["workflow"] != VERSION:
                raise HTTPException(409, "This request ID belongs to another workflow.")
            return prior
        row = db.execute(
            """select * from jobs where wedding_id=%s and workflow=%s and state in
                            ('queued','running','ready_for_review','needs_input')""",
            (wid, VERSION),
        ).fetchone()
        if body.consultation_revision is not None:
            check_revision(w, body.consultation_revision)
            profile = Profile.model_validate(w["profile"])
            if profile.consultation_step != "handoff" or row:
                raise HTTPException(409, "Review the latest consultation and plan before continuing.")
            profile.consultation_step = None
            w = save_profile(db, w, profile, user.id)
        if not row:
            snapshot = context_for(w, task_rows(db, wid)).model_dump(mode="json")
            row = db.execute(
                """insert into jobs(wedding_id,state,requested_by,revision,snapshot,workflow)
                                values (%s,'queued',%s,%s,%s,%s) returning *""",
                (wid, user.id, w["revision"], Jsonb(snapshot), VERSION),
            ).fetchone()
            event(db, wid, user.id, "queued", "Delegated Build our wedding plan.")
        db.execute("insert into job_requests values (%s,%s,%s)", (wid, body.request_id, row["id"]))
        return row


@app.post("/weddings/{wid}/jobs/{jid}/answer", response_model=m.Job)
def answer(wid: UUID, jid: UUID, body: m.Answer, user: Member = User):
    with connect() as db:
        w = wedding_for(db, wid, user, True)
        job = job_for(db, wid, jid)
        if job["state"] != "needs_input":
            raise HTTPException(409, "This question has already been resolved.")
        p = Profile.model_validate(w["profile"])
        if p.unassigned_deposit:
            p.unassigned_deposit = False
            if body.booking != "other" and body.booking not in p.completed:
                p.completed.append(body.booking)
            w = save_profile(db, w, p, user.id)
        return queue_again(db, w, job, user.id)


@app.post("/weddings/{wid}/jobs/{jid}/retry", response_model=m.Job)
def retry(wid: UUID, jid: UUID, user: Member = User):
    with connect() as db:
        w = wedding_for(db, wid, user, True)
        job = job_for(db, wid, jid)
        if job["state"] not in ("failed", "ready_for_review"):
            raise HTTPException(409, "This job cannot be regenerated in its current state.")
        if db.execute(
            """select 1 from jobs where wedding_id=%s and id<>%s and workflow=%s and state in
                      ('queued','running','ready_for_review','needs_input')""",
            (wid, jid, VERSION),
        ).fetchone():
            raise HTTPException(409, "Finish the active job first.")
        return queue_again(db, w, job, user.id)


@app.post("/weddings/{wid}/jobs/{jid}/cancel", response_model=m.Job)
def cancel(wid: UUID, jid: UUID, user: Member = User):
    with connect() as db:
        wedding_for(db, wid, user, True)
        job = job_for(db, wid, jid)
        if job["state"] not in ("queued", "running", "needs_input", "ready_for_review"):
            raise HTTPException(409, "This job is already closed.")
        event(db, wid, user.id, "canceled", "Canceled the planning job.")
        return db.execute(
            "update jobs set state='canceled',updated_at=now(),lease_id=null where id=%s returning *", (jid,)
        ).fetchone()


@app.post("/weddings/{wid}/jobs/{jid}/approve", response_model=m.Job)
def approve(wid: UUID, jid: UUID, body: m.Approval, user: Member = User):
    with connect() as db:
        w = wedding_for(db, wid, user, True)
        job = job_for(db, wid, jid)
        if job["state"] == "completed":
            return job
        if job["state"] != "ready_for_review":
            raise HTTPException(409, "This proposal is not ready for review.")
        if job["updated_at"] != body.proposal_updated_at:
            raise HTTPException(409, "The planner regenerated this proposal. Review the new version.")
        check_revision(w, job["revision"])
        proposal = Proposal.model_validate(job["proposal"])
        candidates = {t.key: t for t in proposal.tasks}
        chosen = []
        for choice in body.selected:
            if choice.key not in candidates:
                raise HTTPException(422, "Select tasks from this proposal.")
            chosen.append(candidates[choice.key].model_copy(update=choice.model_dump()))
        context = context_for(w, task_rows(db, wid))
        try:
            validate(context, Proposal(tasks=chosen, assumptions=[]))
        except ValueError:
            raise HTTPException(422, "Check selected prerequisites, timing and duplicate tasks.") from None
        for t in chosen:
            manual = t != candidates[t.key]
            db.execute(
                """insert into tasks(wedding_id,key,title,priority,weeks_before,due_date,dependencies,
                       reason,manual,job_id,updated_by) values (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
                       on conflict(wedding_id,key) do update set title=excluded.title,priority=excluded.priority,
                       weeks_before=excluded.weeks_before,due_date=excluded.due_date,dependencies=excluded.dependencies,
                       reason=excluded.reason, manual=excluded.manual,job_id=excluded.job_id,
                       updated_by=excluded.updated_by, updated_at=now()""",
                (
                    wid,
                    t.key,
                    t.title,
                    t.priority,
                    t.weeks_before,
                    due_date(context.profile, t.weeks_before),
                    t.dependencies,
                    t.reason,
                    manual,
                    jid,
                    user.id,
                ),
            )
        keys = [t.key for t in chosen]
        if keys:
            db.execute("update weddings set revision=revision+1 where id=%s", (wid,))
        event(
            db,
            wid,
            user.id,
            "approved",
            f"Approved {len(keys)} proposed tasks." + (" " + ", ".join(keys) if keys else ""),
        )
        return db.execute(
            """update jobs set state='completed',approved_by=%s,approved_at=now(),
                             selected_keys=%s,updated_at=now() where id=%s returning *""",
            (user.id, keys, jid),
        ).fetchone()


@app.patch("/weddings/{wid}/tasks/{key}", response_model=m.Wedding)
def edit_task(wid: UUID, key: Key, body: m.TaskEdit, user: Member = User):
    with connect() as db:
        w = wedding_for(db, wid, user, True)
        check_revision(w, body.revision)
        old = db.execute("select * from tasks where wedding_id=%s and key=%s", (wid, key)).fetchone()
        if not old:
            raise HTTPException(404, "Task not found.")
        db.execute(
            """update tasks set title=%s,priority=%s,weeks_before=%s,due_date=%s,completed=%s,
                      manual=true,updated_by=%s,updated_at=now() where wedding_id=%s and key=%s""",
            (
                body.title,
                body.priority,
                body.weeks_before,
                old["due_date"]
                if old["weeks_before"] == body.weeks_before
                else due_date(Profile.model_validate(w["profile"]), body.weeks_before),
                body.completed,
                user.id,
                wid,
                key,
            ),
        )
        db.execute("update weddings set revision=revision+1 where id=%s", (wid,))
        edits = {
            k: {"from": old[k], "to": v}
            for k, v in body.model_dump(exclude={"revision"}).items()
            if old[k] != v
        }
        verb = "Completed" if body.completed and not old["completed"] else "Edited"
        event(db, wid, user.id, "task", f"{verb} {body.title}.", edits)
        return w
