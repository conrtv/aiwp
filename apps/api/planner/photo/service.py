from datetime import UTC, datetime

from fastapi import HTTPException
from psycopg.types.json import Jsonb

from ..db import event
from ..workflow.schema import Profile
from .research import discover, identity, normalized, provider
from .schema import VERSION, Brief, Exclusion, Snapshot


def exclusions_for(db, wid):
    return [
        Exclusion(**r)
        for r in db.execute(
            "select name, reason from photo_exclusions where wedding_id=%s order by name_key", (wid,)
        ).fetchall()
    ]


def snapshot(wedding, brief: Brief, exclusions, mode):
    profile = Profile.model_validate(wedding["profile"])
    return Snapshot(
        brief=brief,
        provider=mode,
        area=brief.area or profile.location,
        style=brief.style or ", ".join(s for s in (profile.aesthetic, profile.priorities) if s) or None,
        date=profile.wedding_date,
        season=None if profile.wedding_date else profile.season,
        currency=profile.currency,
        booked="photography" in profile.completed,
        exclusions=exclusions,
    )


def changed(wedding, ctx):
    current = snapshot(wedding, ctx.brief, ctx.exclusions, ctx.provider)
    return [
        k
        for k in ("area", "style", "date", "season", "booked", "currency")
        if getattr(ctx, k) != getattr(current, k) and (k != "currency" or ctx.brief.ceiling is not None)
    ]


def current_search(db, wedding):
    row = db.execute(
        "select * from jobs where wedding_id=%s and workflow=%s order by created_at desc limit 1",
        (wedding["id"], VERSION),
    ).fetchone()
    if not row:
        return None
    ctx = Snapshot.model_validate(row["snapshot"])
    candidates = db.execute(
        """select c.*,m.email as contact_actor from photographers c join jobs j on j.id=c.job_id
        left join members m on m.wedding_id=j.wedding_id and m.user_id=c.contacted_by
        where j.wedding_id=%s and c.job_id=%s and (c.active or c.contacted_at is not null) order by c.checked_at,c.name""",
        (wedding["id"], row["id"]),
    ).fetchall()
    return {
        **row,
        "snapshot": ctx,
        "candidates": [
            {
                k: c[k]
                for k in (
                    "id",
                    "name",
                    "fit",
                    "evidence",
                    "checked_at",
                    "draft",
                    "contacted_at",
                    "contact_actor",
                    "contact_method",
                )
            }
            for c in candidates
        ],
        "changed": changed(wedding, ctx),
    }


def save_exclusions(db, wid, actor, items):
    unique = {normalized(i.name): i for i in items}
    if "" in unique:
        raise HTTPException(422, "Use a studio name with letters or numbers.")
    db.execute(
        "delete from photo_exclusions where wedding_id=%s and not(name_key=any(%s::text[]))",
        (wid, list(unique)),
    )
    for key, item in unique.items():
        db.execute(
            """insert into photo_exclusions(wedding_id,name_key,name,reason,actor) values (%s,%s,%s,%s,%s)
            on conflict(wedding_id,name_key) do update set name=excluded.name,reason=excluded.reason,actor=excluded.actor,
            updated_at=now() where photo_exclusions.reason<>excluded.reason or photo_exclusions.name<>excluded.name""",
            (wid, key, item.name, item.reason, actor),
        )


def record_results(db, job, findings, state):
    # Called only after the worker's fenced state transition acquired the job lock.
    stamp = datetime.now(UTC)
    db.execute("update photographers set active=false where job_id=%s and contacted_at is null", (job["id"],))
    for finding in findings:
        db.execute(
            """insert into photographers(job_id,identity_key,name,evidence,fit,checked_at)
            values (%s,%s,%s,%s,%s,%s) on conflict(job_id,identity_key) do update set
            active=true,name=excluded.name,evidence=excluded.evidence,fit=excluded.fit,checked_at=excluded.checked_at,
            draft=null where photographers.contacted_at is null""",
            (
                job["id"],
                identity(finding),
                finding.name,
                Jsonb(finding.evidence.model_dump(mode="json")),
                finding.fit,
                stamp,
            ),
        )
    if db.execute(
        "select 1 from photographers where job_id=%s and contacted_at is not null limit 1", (job["id"],)
    ).fetchone():
        db.execute("update jobs set state='waiting_external' where id=%s", (job["id"],))
        return "waiting_external"
    return state


def run_search(job):
    ctx = Snapshot.model_validate(job["snapshot"])
    if not ctx.area and not ctx.brief.names:
        return ctx, [], "needs_input", "Which city or region should we search?"
    findings = discover(ctx)
    if not findings:
        return (
            ctx,
            [],
            "needs_input",
            "No matching studios found. Adjust the search area or provide names you already have.",
        )
    return ctx, findings, "ready_for_review", None


def check_version(job, body):
    if job["updated_at"] != body.updated_at:
        raise HTTPException(409, "This search changed. Review the latest version and try again.")


def prepare(db, wedding, brief, exclusions, actor):
    ctx = snapshot(wedding, brief, exclusions, provider())
    if ctx.booked:
        raise HTTPException(409, "Your wedding profile already records a booked photographer.")
    save_exclusions(db, wedding["id"], actor, exclusions)
    return ctx


def advance(db, job, actor, state, detail):
    db.execute("update jobs set state=%s,updated_at=clock_timestamp() where id=%s", (state, job["id"]))
    event(db, job["wedding_id"], actor, "photography", detail)
