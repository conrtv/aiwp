import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb

from .config import database_url


def connect():
    return psycopg.connect(database_url(), row_factory=dict_row, options="-c search_path=planner,pg_catalog")


def event(db, wedding, actor, kind, detail, changes=None):
    db.execute(
        "insert into activity(wedding_id,actor,kind,detail,changes) values (%s,%s,%s,%s,%s)",
        (wedding, actor, kind, detail, Jsonb(changes) if changes else None),
    )
