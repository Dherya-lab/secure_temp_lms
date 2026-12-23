"""Collab Hub extension registry.

An extension is a folder under CollabHub/extensions/<id>/ containing
    manifest.json   {"id", "name", "version", "description", "script"}
    router.py       (optional) exposes `router`, mounted at /api/hub/ext/<id>/...
    ui/<script>     JS loaded by the Hub page; it gets the `window.HUB` host API (current user, API fetch, current page).
The core Hub works with no extensions installed.
"""
import importlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def discover() -> list[dict]:
    found = []
    for d in sorted(p for p in ROOT.iterdir() if p.is_dir() and (p / "manifest.json").exists()):
        m = json.loads((d / "manifest.json").read_text(encoding="utf-8"))
        m["id"] = m.get("id", d.name)
        m["dir"] = d.name
        found.append(m)
    return found


def routers():
    """Yield (manifest, APIRouter) for every extension that ships a router (import errors are reported, never fatal)."""
    for m in discover():
        if not (ROOT / m["dir"] / "router.py").exists():
            continue
        try:
            yield m, importlib.import_module(f"CollabHub.extensions.{m['dir']}.router").router
        except Exception as e:  # noqa: BLE001
            print(f"Hub extension '{m['id']}' not loaded: {e}")
