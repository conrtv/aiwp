from datetime import timedelta

from fastapi import HTTPException
from psycopg.types.json import Jsonb

from .db import event
from .workflow.schema import VERSION, Context, Existing, Profile


def wedding_for(db, wid, user, lock=False):
    row = db.execute(
        """select w.* from weddings w join members m on w.id=m.wedding_id
                        where w.id=%s and m.user_id=%s"""
        + (" for update of w" if lock else ""),
        (wid, user.id),
    ).fetchone()
    if not row:
        raise HTTPException(404, "Wedding not found.")
    return row


def job_for(db, wid, jid, workflow=VERSION):
    job = db.execute(
        "select * from jobs where wedding_id=%s and id=%s and workflow=%s for update", (wid, jid, workflow)
    ).fetchone()
    if not job:
        raise HTTPException(404, "Planning job not found.")
    return job


def check_revision(wedding, revision):
    if wedding["revision"] != revision:
        raise HTTPException(409, "The workspace changed. Refresh and review the latest version.")


def task_rows(db, wid):
    return db.execute(
        "select * from tasks where wedding_id=%s order by weeks_before desc,key", (wid,)
    ).fetchall()


def context_for(wedding, tasks):
    return Context(
        profile=Profile.model_validate(wedding["profile"]),
        tasks=[Existing(**{k: row[k] for k in Existing.model_fields}) for row in tasks],
    )


def changes_since(snapshot, current):
    previous = Context.model_validate(snapshot)
    changes = [
        key.replace("_", " ")
        for key in Profile.model_fields
        if getattr(previous.profile, key) != getattr(current.profile, key)
    ]
    old = {t.key: t for t in previous.tasks}
    new = {t.key: t for t in current.tasks}
    return changes + [
        f"{key} task" for key in sorted(old.keys() | new.keys()) if old.get(key) != new.get(key)
    ]


def save_profile(db, wedding, profile, actor):
    before = Profile.model_validate(wedding["profile"]).model_dump(mode="json")
    after = profile.model_dump(mode="json")
    changes = {k: {"from": before[k], "to": after[k]} for k in after if before[k] != after[k]}
    if not changes:
        return wedding
    row = db.execute(
        """update weddings set profile=%s, revision=revision+1, updated_by=%s, updated_at=now()
                        where id=%s returning *""",
        (Jsonb(after), actor, wedding["id"]),
    ).fetchone()
    event(
        db,
        wedding["id"],
        actor,
        "profile",
        "Updated " + ", ".join(k.replace("_", " ") for k in changes),
        changes,
    )
    return row


def queue_again(db, wedding, job, actor):
    snapshot = context_for(wedding, task_rows(db, wedding["id"])).model_dump(mode="json")
    row = db.execute(
        """update jobs set state='queued', revision=%s,snapshot=%s,attempts=0,
                     proposal=null,question=null,failure=null,lease_id=null,lease_until=null,updated_at=now()
                     where id=%s returning *""",
        (wedding["revision"], Jsonb(snapshot), job["id"]),
    ).fetchone()
    event(
        db,
        wedding["id"],
        actor,
        "queued",
        "Queued a fresh proposal using the current wedding profile and plan.",
    )
    return row


def due_date(profile, weeks):
    return profile.wedding_date - timedelta(weeks=weeks) if profile.wedding_date else None
