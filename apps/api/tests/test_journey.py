from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

from planner import worker
from planner.db import connect

PARTNER = {"x-test-member": "2"}
OUTSIDER = {"x-test-member": "3"}


def setup_wedding(c):
    row = c.post("/weddings", json={"name": "Rowan & Jules"}).json()
    path = "/weddings/" + row["id"]
    ticket = c.post(path + "/invitations", json={"email": "member2@example.test"}).json()["token"]
    assert c.post("/invitations/redeem", json={"token": ticket}, headers=OUTSIDER).status_code == 404
    assert c.post("/invitations/redeem", json={"token": ticket}, headers=PARTNER).status_code == 200
    assert c.post("/invitations/redeem", json={"token": ticket}, headers=PARTNER).status_code == 404
    return path


def submit(c, path):
    body = {"request_id": str(uuid4())}
    job = c.post(path + "/jobs", json=body)
    assert job.status_code == 202, job.text
    jid = job.json()["id"]
    assert c.post(path + "/jobs", json=body).json()["id"] == jid
    return path + "/jobs/" + jid


def selection(job):
    return {
        "proposal_updated_at": job["updated_at"],
        "selected": [
            {k: t[k] for k in ("key", "priority", "title", "weeks_before")} for t in job["proposal"]["tasks"]
        ],
    }


def test_shared_plan_with_question_crash_and_concurrent_approval(client):
    c = client
    path = setup_wedding(c)
    assert (
        c.put(
            path + "/profile",
            json={"revision": 0, "profile": {"unassigned_deposit": True, "priorities": "candid photos"}},
        ).status_code
        == 200
    )
    url = submit(c, path)
    worker.run_once()
    view = lambda: c.get(path, headers=PARTNER).json()
    assert view()["jobs"][0]["state"] == "needs_input"
    assert (
        c.post(url + "/answer", json={"booking": "venue"}, headers=PARTNER).json()["id"] == url.split("/")[-1]
    )
    lost = worker.claim()
    assert worker.claim() is None
    with connect() as db:
        db.execute("update jobs set lease_until=now()-interval '1 second' where id=%s", (lost["id"],))
    assert worker.run_once()
    worker.process(lost)
    w = view()
    assert w["jobs"][0]["state"] == "ready_for_review"
    assert len([e for e in w["activity"] if e["kind"] == "ready_for_review"]) == 1
    assert not w["tasks"]
    selected = selection(w["jobs"][0])
    assert "venue" not in [t["key"] for t in selected["selected"]]
    selected["selected"] = [t for t in selected["selected"] if t["key"] != "music"]
    selected["selected"][0]["title"] = "Our own spending plan"
    with ThreadPoolExecutor(2) as pool:
        responses = list(
            pool.map(lambda headers: c.post(url + "/approve", json=selected, headers=headers), [{}, PARTNER])
        )
    assert all(r.status_code == 200 for r in responses)
    assert responses[0].json()["approved_by"] == responses[1].json()["approved_by"]
    assert responses[0].json()["approved_at"] == responses[1].json()["approved_at"]
    final = view()
    assert len(final["tasks"]) == len(selected["selected"])
    assert c.get(path).json()["tasks"] == final["tasks"]
    assert len([e for e in final["activity"] if e["kind"] == "approved"]) == 1
    assert next(t for t in final["tasks"] if t["key"] == "budget")["manual"]


def test_membership_on_direct_ids_and_invite_expiry(client):
    c = client
    path = setup_wedding(c)
    url = submit(c, path)
    worker.run_once()
    assert c.get("/weddings", headers=OUTSIDER).json() == []
    for method, route, body in [
        ("GET", path, None),
        ("PUT", path + "/profile", {"revision": 0, "profile": {}}),
        ("POST", path + "/invitations", {"email": "a@example.test"}),
        ("POST", path + "/jobs", {"request_id": str(uuid4())}),
        ("POST", url + "/answer", {"booking": "venue"}),
        ("POST", url + "/retry", None),
        ("POST", url + "/cancel", None),
        ("POST", url + "/approve", {"selected": [], "proposal_updated_at": "2026-12-01T00:00:00Z"}),
        (
            "PATCH",
            path + "/tasks/budget",
            {"revision": 0, "title": "Edit", "priority": "high", "completed": True, "weeks_before": 2},
        ),
    ]:
        assert c.request(method, route, json=body, headers=OUTSIDER).status_code == 404
    second = c.post("/weddings", json={"name": "Another wedding"}, headers=OUTSIDER).json()
    other = "/weddings/" + second["id"] + "/jobs/" + url.split("/")[-1]
    assert (
        c.post(
            other + "/approve",
            json={"selected": [], "proposal_updated_at": "2026-12-01T00:00:00Z"},
            headers=OUTSIDER,
        ).status_code
        == 404
    )
    expired = c.post(path + "/invitations", json={"email": "member3@example.test"}).json()
    with connect() as db:
        db.execute("update invitations set expires_at=now()-interval '1 hour'")
    assert (
        c.post("/invitations/redeem", json={"token": expired["token"]}, headers=OUTSIDER).status_code == 404
    )


def test_stale_changes_and_protected_tasks(client):
    c = client
    path = setup_wedding(c)
    view = lambda: c.get(path).json()
    job = lambda: view()["jobs"][0]
    url = submit(c, path)
    worker.run_once()
    original = selection(job())
    assert (
        c.put(
            path + "/profile",
            json={"revision": 0, "profile": {"wedding_date": "2028-10-15", "priorities": "music"}},
        ).status_code
        == 200
    )
    assert "wedding date" in view()["stale_fields"]
    assert c.post(url + "/approve", json=original).status_code == 409
    c.post(url + "/retry")
    worker.run_once()
    assert c.post(url + "/approve", json=original).status_code == 409
    assert c.post(url + "/approve", json=selection(job())).status_code == 200
    assert all(t["due_date"] for t in view()["tasks"])
    c.put(
        path + "/profile",
        json={
            "revision": view()["revision"],
            "profile": {"wedding_date": "2028-12-15", "priorities": "photography"},
        },
    )
    url = submit(c, path)
    worker.run_once()
    assert next(t for t in job()["proposal"]["tasks"] if t["key"] == "photography")["priority"] == "high"
    for key, done in [("photography", False), ("venue", True)]:
        patch = {
            "title": "Partner's " + key,
            "priority": "high",
            "completed": done,
            "weeks_before": 5,
            "revision": view()["revision"],
        }
        assert c.patch(path + "/tasks/" + key, json=patch, headers=PARTNER).status_code == 200
    assert "photography task" in view()["stale_fields"]
    assert c.post(url + "/approve", json=selection(job())).status_code == 409
    c.post(url + "/retry")
    worker.run_once()
    assert {"photography", "venue"}.isdisjoint(t["key"] for t in job()["proposal"]["tasks"])
    assert c.post(url + "/approve", json=selection(job())).status_code == 200
    assert next(t for t in view()["tasks"] if t["key"] == "photography")["title"] == "Partner's photography"


def test_bounded_failure_recovery_and_cancel(client, monkeypatch):
    path = setup_wedding(client)
    url = submit(client, path)
    with monkeypatch.context() as stub:
        stub.setattr(worker, "generate", lambda ctx: (_ for _ in ()).throw(ValueError("invalid output")))
        for _ in range(3):
            assert worker.run_once()
        assert not worker.run_once()
    assert client.get(path).json()["jobs"][0]["state"] == "failed"
    assert client.post(url + "/retry").json()["state"] == "queued"
    leased = worker.claim()
    assert client.post(url + "/cancel").json()["state"] == "canceled"
    worker.process(leased)
    assert client.get(path).json()["jobs"][0]["state"] == "canceled"


def test_consultation_handoff_preserves_shared_answers_and_replays_once(client):
    path = setup_wedding(client)
    initial = client.get(path).json()
    assert initial["profile"]["consultation_step"] == "stage"
    profile = {"planning_stage": "already_planning", "consultation_step": "handoff",
               "aesthetic": "Garden", "completed": ["venue"]}
    assert client.put(path + "/profile", json={"revision": 0, "profile": profile}).json()["revision"] == 1
    # A client from before the consultation rollout edits its known fields.
    legacy = {"completed": ["venue"], "guests": 60}
    assert client.put(path + "/profile", json={"revision": 1, "profile": legacy}, headers=PARTNER).status_code == 200
    request = {"request_id": str(uuid4()), "consultation_revision": 1}
    assert client.post(path + "/jobs", json=request).status_code == 409
    view = client.get(path).json()
    assert view["profile"]["consultation_step"] == "handoff" and not view["jobs"]
    assert view["profile"]["aesthetic"] == "Garden"
    request["consultation_revision"] = view["revision"]
    with ThreadPoolExecutor(2) as pool:
        jobs = list(pool.map(lambda h: client.post(path + "/jobs", json=request, headers=h), [{}, PARTNER]))
    assert [r.status_code for r in jobs] == [202, 202]
    assert jobs[0].json()["id"] == jobs[1].json()["id"]
    view = client.get(path, headers=PARTNER).json()
    assert view["profile"]["consultation_step"] is None and len(view["jobs"]) == 1
    assert view["profile"]["completed"] == ["venue"] and view["profile"]["guests"] == 60
