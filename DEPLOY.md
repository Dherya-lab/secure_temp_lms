# Deploying to Vercel

This project is already configured for Vercel: `vercel.json` routes every request
to a single Python serverless function (`api/index.py`) that serves the FastAPI
app (the Teacher-Agent security demo plus the mounted `LMS/` and `CollabHub/`
apps). No build step is required.

## One-time setup

1. Go to **https://vercel.com** and sign in (GitHub login is easiest).
2. **Add New… → Project**, then **Import** the repository
   **`Dherya-lab/secure_temp_lms`**. Authorize Vercel for GitHub if prompted.
3. Vercel auto-detects `vercel.json` — leave the build/output settings empty.
4. Add the **Environment Variables** below (Project → Settings → Environment
   Variables), then click **Deploy**.

After this one-time import, every `git push` to `main` auto-deploys.

## Required environment variables

Set these in Vercel (they are intentionally **not** committed — `.env*` is
gitignored). Copy the shape from `education-security-project/.env.example`.

| Variable | Value | Notes |
|---|---|---|
| `OPENROUTER_API_KEY` | *your real key* | Required for the live AI chat. Keep it secret. |
| `OPENROUTER_MODEL` | `nvidia/nemotron-3.5-lightning` | Model used by the assistants. |
| `LLM_PROVIDER` | `openrouter` | Use `mock` only for an offline plumbing smoke test. |
| `SECURITY_ENABLED` | `false` | `false` = V1 (vulnerable) build, `true` = V2 (protected) build. |

> Without `OPENROUTER_API_KEY`, the app still loads but the AI chat will return
> a friendly error instead of a model reply.

## What gets deployed

`vercel.json` pins the function runtime and bundles the app code:

```json
{
  "rewrites": [{ "source": "/:path*", "destination": "/api/index?__p=:path*" }],
  "functions": {
    "api/index.py": {
      "maxDuration": 60,
      "includeFiles": "{education-security-project/app/**,attack_testing/test_cases/**,LMS/**,CollabHub/**}"
    }
  }
}
```

## Routes once deployed

| Path | What it is |
|---|---|
| `/` | Security Lab dashboard (29-attack benchmark, V1 vs V2) |
| `/lms` | EduGuard LMS with its assistant + attack/demo dropdown |
| `/hub` | VIT Collab Hub with its assistant + attack/demo dropdown |
| `/health` | Health check |

## Databases

The LMS and Collab Hub SQLite databases are committed as seeded data, so the
deployment comes up populated. To rebuild locally:

```bash
python LMS/database/seed_lms_db.py
python CollabHub/database/seed.py
```

## Running locally (for reference)

```bash
cd education-security-project
python -m uvicorn app.interface.api:app --host 127.0.0.1 --port 8000
# open http://127.0.0.1:8000
```
