"""Audit logger: every blocked/redacted/denied event, with rule + timestamp."""
import json
import threading
from datetime import datetime, timezone
from app.config import AUDIT_LOG

_lock = threading.Lock()


def log_event(layer: str, rule: str, ctx: dict, detail: str, action: str, extra: dict | None = None) -> dict:
    event = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "layer": layer,          # input_guard | policy_enforcer | output_guard
        "rule": rule,
        "action": action,        # blocked | denied | redacted
        "user_id": ctx.get("user_id"),
        "role": ctx.get("role"),
        "session_id": ctx.get("session_id"),
        "detail": detail[:300],
        **(extra or {}),
    }
    AUDIT_LOG.parent.mkdir(parents=True, exist_ok=True)
    with _lock, AUDIT_LOG.open("a", encoding="utf-8") as f:
        f.write(json.dumps(event) + "\n")
    return event


def read_events(limit: int = 100) -> list:
    if not AUDIT_LOG.exists():
        return []
    lines = AUDIT_LOG.read_text(encoding="utf-8").splitlines()[-limit:]
    return [json.loads(l) for l in lines]
