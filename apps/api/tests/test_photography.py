from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import httpx
from test_journey import OUTSIDER, PARTNER, setup_wedding

from planner import worker
from planner.db import connect
from planner.photo import research
from planner.photo.schema import Brief, Snapshot


def job(c, path):
    return c.get(path, headers=PARTNER).json()["photography"]


def update_profile(c, path, **values):
    view = c.get(path).json()
    assert (
        c.put(
            path + "/profile", json={"revision": view["revision"], "profile": {**view["profile"], **values}}
        ).status_code
        == 200
    )


def start(c, path, brief=None, exclusions=None):
    body = {"request_id": str(uuid4()), "brief": brief or {}}
    if exclusions is not None:
        body["exclusions"] = exclusions
    r = c.post(path + "/photography", json=body)
    assert r.status_code == 202, r.text
    assert c.post(path + "/photography", json=body).json() == r.json()
    return path + "/photography/" + r.json()


def test_shared_research_lifecycle(client, monkeypatch):
    monkeypatch.setenv("PHOTO_RESEARCH_PROVIDER", "fixture")
    c = client
    path = setup_wedding(c)
    update_profile(c, path, location="Madison", season="Autumn", priorities="Documentary", budget=30000)
    url = start(
        c, path, {"hours": 8, "ceiling": "2500"}, [{"name": "Orchard Street", "reason": "Already ruled out"}]
    )
    # The original workflow can run concurrently and never interprets this search as a plan job.
    plan = c.post(path + "/jobs", json={"request_id": str(uuid4())}).json()
    assert plan["id"] != url.split("/")[-1]
    abandoned = worker.claim()
    with connect() as db:
        db.execute("update jobs set lease_until=now()-interval '1 minute' where id=%s", (abandoned["id"],))
    assert worker.run_once()
    worker.process(abandoned)
    view = job(c, path)
    assert view["state"] == "ready_for_review" and len(view["candidates"]) == 2
    assert all(t["evidence"]["origin"] == "fixture" and t["checked_at"] for t in view["candidates"])
    assert worker.run_once()
    assert c.get(path).json()["jobs"][0]["workflow"] == "build-wedding-plan/v1"
    ids = [t["id"] for t in view["candidates"]]
    body = {"ids": ids, "updated_at": view["updated_at"]}
    assert c.post(url + "/drafts", json=body, headers=OUTSIDER).status_code == 404
    assert c.post(url + "/drafts", json=body, headers=PARTNER).status_code == 200
    v = job(c, path)
    assert all(
        "8 hours" in t["draft"] and "2,500" in t["draft"] and "Autumn" in t["draft"] and not t["contacted_at"]
        for t in v["candidates"]
    )
    endpoint = url + "/candidates/" + ids[0] + "/contact"
    body = {"method": "Contact form", "updated_at": v["updated_at"]}
    with ThreadPoolExecutor(2) as pool:
        calls = list(pool.map(lambda h: c.post(endpoint, json=body, headers=h), [{}, PARTNER]))
    assert [r.status_code for r in calls] == [200, 200]
    contacted = job(c, path)
    assert contacted["state"] == "waiting_external"
    assert sum(bool(t["contacted_at"]) for t in contacted["candidates"]) == 1
    assert len([e for e in c.get(path).json()["activity"] if "Recorded manual" in e["detail"]]) == 1
    update_profile(c, path, guests=120)
    assert not job(c, path)["changed"]
    update_profile(c, path, wedding_date="2028-10-10")
    assert "date" in job(c, path)["changed"]
    assert (
        c.post(url + "/drafts", json={"updated_at": contacted["updated_at"], "ids": [ids[1]]}).status_code
        == 409
    )
    assert (
        c.post(
            url + "/revise",
            json={
                "brief": contacted["snapshot"]["brief"],
                "exclusions": contacted["snapshot"]["exclusions"],
                "updated_at": contacted["updated_at"],
            },
        ).status_code
        == 202
    )
    assert worker.run_once()
    current = job(c, path)
    assert current["state"] == "waiting_external" and not current["changed"]
    assert (
        next(t for t in current["candidates"] if t["id"] == ids[0])["draft"]
        == next(t for t in contacted["candidates"] if t["id"] == ids[0])["draft"]
    )
    assert next(t for t in current["candidates"] if t["id"] == ids[1])["draft"] is None


def test_missing_area_existing_options_exclusions_and_scope(client, monkeypatch):
    monkeypatch.setenv("PHOTO_RESEARCH_PROVIDER", "fixture")
    c = client
    path = setup_wedding(c)
    url = start(c, path)
    assert worker.run_once() and job(c, path)["state"] == "needs_input"
    options = {"names": ["Fictional Oak Studio", "Fictional Wave Photo"]}

    def revise(brief):
        v = job(c, path)
        return c.post(
            url + "/revise",
            json={"updated_at": v["updated_at"], "brief": brief, "exclusions": v["snapshot"]["exclusions"]},
        )

    assert revise({"area": "Paris"}).status_code == 202
    worker.run_once()
    assert not job(c, path)["candidates"] and "No matching" in job(c, path)["question"]
    assert revise(options).status_code == 202
    worker.run_once()
    v = job(c, path)
    assert all(t["evidence"]["origin"] == "couple" for t in v["candidates"])
    t = v["candidates"][0]
    assert (
        c.post(
            url + "/candidates/" + t["id"] + "/exclude",
            json={"reason": "Wrong style", "updated_at": v["updated_at"]},
        ).status_code
        == 200
    )
    assert len(job(c, path)["candidates"]) == 1
    assert c.post(url + "/cancel", json={"updated_at": job(c, path)["updated_at"]}).status_code == 200
    url = start(c, path, options)
    worker.run_once()
    v = job(c, path)
    assert len(v["candidates"]) == 1 and v["candidates"][0]["name"] != t["name"]
    jid = url.split("/")[-1]
    assert c.post(path + "/jobs/" + jid + "/cancel").status_code == 404
    other = c.post("/weddings", headers=OUTSIDER, json={"name": "Other"}).json()["id"]
    for headers, parent in [(OUTSIDER, path), (OUTSIDER, "/weddings/" + other)]:
        wrong = parent + "/photography/" + jid
        for suffix, body in [
            ("/revise", {"brief": {}, "exclusions": []}),
            ("/drafts", {"ids": [t["id"]]}),
            ("/cancel", {}),
            ("/candidates/" + t["id"] + "/contact", {"method": "Email"}),
            ("/candidates/" + t["id"] + "/exclude", {"reason": "wrong"}),
        ]:
            assert (
                c.post(
                    wrong + suffix, headers=headers, json={"updated_at": v["updated_at"], **body}
                ).status_code
                == 404
            )


def test_correct_exclusions_and_respect_existing_booking(client, monkeypatch):
    monkeypatch.setenv("PHOTO_RESEARCH_PROVIDER", "fixture")
    path = setup_wedding(client)
    brief = {"area": "Madison"}
    url = start(client, path, brief, [{"name": "Linden Frame Studio", "reason": "Initially excluded"}])
    worker.run_once()
    v = job(client, path)
    assert len(v["candidates"]) == 2
    client.post(url + "/cancel", json={"updated_at": v["updated_at"]})
    start(client, path, brief, [])
    worker.run_once()
    assert len(job(client, path)["candidates"]) == 3
    assert client.get(path).json()["photography_exclusions"] == []
    update_profile(client, path, completed=["photography"])
    v = job(client, path)
    assert "booked" in v["changed"]
    url = path + "/photography/" + v["id"]
    assert (
        client.post(
            url + "/revise", json={"updated_at": v["updated_at"], "brief": brief, "exclusions": []}
        ).status_code
        == 409
    )
    client.post(url + "/cancel", json={"updated_at": v["updated_at"]})
    assert (
        client.post(path + "/photography", json={"request_id": str(uuid4()), "brief": brief}).status_code
        == 409
    )


def test_live_adapter_with_recorded_shape(monkeypatch):
    ctx = Snapshot(
        brief=Brief(hours=8),
        area="Madison",
        style="candid portraits",
        currency="USD",
        provider="brave",
        date=None,
        season=None,
        booked=False,
        exclusions=[],
    )
    monkeypatch.setenv("BRAVE_SEARCH_API_KEY", "fixture-credential")

    def search(url, headers, params, timeout):
        assert "Madison" in params["q"] and "candid" in params["q"] and params["count"] <= 20
        hit = {
            "title": "Fictional Example Studio | Madison Wedding Photographer",
            "url": "https://studio.example/",
            "description": "Candid wedding photography in Madison. Collections from $2000.",
        }
        return httpx.Response(
            200,
            request=httpx.Request("GET", url),
            json={
                "web": {
                    "results": [
                        hit,
                        hit,
                        {**hit, "url": "https://www.theknot.com/page"},
                        {**hit, "url": "javascript:bogus"},
                    ]
                }
            },
        )

    monkeypatch.setattr(research.httpx, "get", search)
    found = research.discover(ctx)
    assert len(found) == 1 and found[0].evidence.origin == "web"
    assert (
        found[0].evidence.url.host == "studio.example"
        and found[0].evidence.price
        and "candid" in found[0].fit
    )


def test_unavailable_live_provider_manual_recovery_and_fenced_cancel(client, monkeypatch):
    c = client
    path = setup_wedding(c)
    monkeypatch.setenv("PHOTO_RESEARCH_PROVIDER", "brave")
    monkeypatch.delenv("BRAVE_SEARCH_API_KEY", raising=False)
    url = start(c, path, {"area": "Madison"})
    for _ in range(3):
        assert worker.run_once()
    v = job(c, path)
    assert v["state"] == "failed" and not v["candidates"]
    assert (
        c.post(
            url + "/revise",
            json={"updated_at": v["updated_at"], "exclusions": [], "brief": {"names": ["Sample name"]}},
        ).status_code
        == 202
    )
    assert worker.run_once()
    v = job(c, path)
    assert v["state"] == "ready_for_review" and v["candidates"][0]["evidence"]["origin"] == "couple"
    assert (
        c.post(
            url + "/revise",
            json={"updated_at": v["updated_at"], "exclusions": [], "brief": {"names": ["Another sample"]}},
        ).status_code
        == 202
    )
    old = worker.claim()
    assert c.post(url + "/cancel", json={"updated_at": job(c, path)["updated_at"]}).status_code == 200
    worker.process(old)
    assert job(c, path)["state"] == "canceled"
