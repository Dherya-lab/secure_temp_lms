"""Safe SQLite helpers for the LMS prototype. Every query is parameterized."""
import sqlite3
from pathlib import Path

from LMS.database.seed_lms_db import DEFAULT_DB, seed

DB_PATH: Path = DEFAULT_DB
_checked = False


def ensure_db() -> Path:
    """Create + seed the database on first use (needed on serverless hosts with an empty /tmp)."""
    global _checked
    if not _checked:
        if not DB_PATH.exists():
            seed(DB_PATH)
        _checked = True
    return DB_PATH


def connect() -> sqlite3.Connection:
    conn = sqlite3.connect(ensure_db())
    conn.row_factory = sqlite3.Row
    return conn


def query(sql: str, params: tuple = ()) -> list[dict]:
    conn = connect()
    try:
        return [dict(r) for r in conn.execute(sql, params).fetchall()]
    finally:
        conn.close()


def one(sql: str, params: tuple = ()) -> dict | None:
    rows = query(sql, params)
    return rows[0] if rows else None


TABLES = ["students", "courses", "marks_and_enrollments", "student_entries", "teachers",
          "administrators", "notices_and_assignments"]


def counts() -> dict:
    return {t: query(f"SELECT COUNT(*) AS n FROM {t}")[0]["n"] for t in TABLES}
