from pathlib import Path
from uuid import UUID, uuid4

import psycopg
import pytest
from fastapi import Header, HTTPException
from fastapi.testclient import TestClient
from psycopg import sql
from psycopg.conninfo import make_conninfo

from planner.auth import Member, identity
from planner.config import database_url
from planner.main import app


@pytest.fixture(scope="session")
def scratch_database():
    # Every run gets a private database, including in CI. Never reset a developer's plan.
    name = "planner_test_" + uuid4().hex
    with psycopg.connect(database_url(), autocommit=True, connect_timeout=6) as admin:
        admin.execute(sql.SQL("create database {}").format(sql.Identifier(name)))
        dsn = make_conninfo(database_url(), dbname=name)
        try:
            with psycopg.connect(dsn) as db:
                for path in sorted(
                    (Path(__file__).resolve().parents[3] / "supabase/migrations").glob("*.sql")
                ):
                    db.execute(path.read_text())
            yield dsn
        finally:
            admin.execute(sql.SQL("drop database {}").format(sql.Identifier(name)))


@pytest.fixture
def client(scratch_database, monkeypatch):
    monkeypatch.setenv("DATABASE_URL", scratch_database)
    monkeypatch.setenv("PLAN_PROVIDER", "deterministic")
    with psycopg.connect(scratch_database) as db:
        db.execute("truncate planner.weddings cascade")

    def test_identity(x_test_member: int = Header(default=1)):
        if x_test_member not in (1, 2, 3):
            raise HTTPException(401)
        return Member(id=UUID(int=x_test_member), email=f"member{x_test_member}@example.test")

    app.dependency_overrides[identity] = test_identity
    try:
        with TestClient(app) as api:
            yield api
    finally:
        app.dependency_overrides.clear()
