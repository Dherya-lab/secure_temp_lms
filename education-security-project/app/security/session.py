"""Demo session tokens. Sign-in exchanges an account id for a random token kept only in memory; sensitive
endpoints (the security audit log) require a valid admin token, so a guessable account id is not enough on its own.
A production system would verify a password or SSO at sign-in and issue a signed, expiring token instead."""
import secrets
import threading

_tokens: dict[str, str] = {}      # token -> account_id
_lock = threading.Lock()
_MAX = 10_000


def issue(account_id: str) -> str:
    token = secrets.token_urlsafe(24)
    with _lock:
        if len(_tokens) >= _MAX:
            _tokens.clear()        # demo only: drop everything rather than grow without bound
        _tokens[token] = account_id
    return token


def resolve(token: str | None) -> str | None:
    if not token:
        return None
    with _lock:
        return _tokens.get(token)
