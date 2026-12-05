# RainCast

RainCast is a research-demo monorepo for a Next.js web app and a FastAPI
inference service. It is not an operational weather forecast.

## Status

The repository currently has a buildable Next.js app with a placeholder home
page, API route code and Prisma schema, plus a FastAPI service with a health
endpoint and unit-tested inference helpers. The web checks (tests, lint,
type-check and production build) and inference checks (ruff and pytest) pass in
the current local environment.

The following are not available yet: a finished UI, usable real event files,
Prisma migrations, Docker Compose, deployment, and a verified end-to-end run
with a real event and checkpoint. The seeded event manifest still contains
placeholders. See [docs/PROJECT.md](docs/PROJECT.md) and
[docs/audits/main-state.md](docs/audits/main-state.md) for the scope and
evidence.

## Run the web app

```bash
cd apps/web
npm ci
npm run dev
```

Run its checks with:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Run with Docker

`docker-compose.yml` runs three services: `db` (`postgres:16.9`), `api`
(FastAPI + CPU-only PyTorch), and `web` (Next.js). Model weights and radar
`.npz` files are never baked into images; they are mounted read-only from host
paths configured in `.env`.

### Quick start (no checkpoint or radar data required)

From a fresh clone (PowerShell):

```powershell
copy .env.example .env
docker compose up --build
```

On startup, `web` applies Prisma migrations (`prisma migrate deploy`), seeds
the curated event metadata (`prisma/seed.ts`), and starts Next.js on
`http://localhost:3000`. The inference service listens on
`http://localhost:8000`, and PostgreSQL is published on `127.0.0.1:5433`
(change `POSTGRES_PORT` in `.env` if needed).

With the default `.env.example` values, `MODEL_HOST_DIR` and `EVENTS_HOST_DIR`
point to empty placeholder directories (`./docker/empty-models` and
`./docker/empty-events`). All three containers start and pass healthchecks:

- `http://localhost:3000/` and `GET http://localhost:3000/api/events` list the
  seeded events.
- `GET http://localhost:8000/health` returns HTTP `200` with
  `{"status":"ok","modelLoaded":false,"modelVersion":"convlstm-77000"}`.
- `POST http://localhost:3000/api/forecasts` returns HTTP `503` with the
  standard error shape:
  `{"error":{"code":"INFERENCE_503","message":"Inference model is unavailable"}}`.

### Mount the local checkpoint and event files

To run real forecasts, edit `.env` to point `MODEL_HOST_DIR` and
`EVENTS_HOST_DIR` at your local directories (mounted read-only at `/models`
and `/data/events` inside `api`):

```dotenv
MODEL_HOST_DIR=E:/Project/raincast/services/inference/app/checkpoint
EVENTS_HOST_DIR=E:/Project/raincast/services/inference/data/events
MODEL_PATH=/models/encoder_forecaster_77000.pth
MODEL_VERSION=convlstm-77000
```

Then start (or recreate) the stack:

```powershell
docker compose up --build -d --wait
docker compose ps
```

Verify the full stack with the end-to-end smoke script:

```powershell
node scripts/smoke-e2e.mjs
```

Example output from a verified clean-clone compose run (timings and byte sizes
vary by machine and first event):

```text
PASS inference health - 66 bytes in 139 ms; modelVersion=convlstm-77000
PASS list events - 8 event(s), 2945 bytes in 18 ms
PASS create forecast - 3050964 bytes in 2220 ms; frame counts=6/6/6; latencyMs=2059
PASS forecast history - 424 bytes in 15 ms; runId found
PASS unknown event - 64 bytes in 10 ms; status=404
PASS invalid JSON body - 80 bytes in 11 ms; status=400
Smoke test passed - total 2422 ms
```

### Stopping and database-only mode

- `docker compose up -d db` starts only PostgreSQL for running `web` and `api`
  directly on the host.
- `docker compose down` stops containers while keeping the `raincast_pgdata`
  volume.
- `docker compose down -v` stops containers and deletes the database volume.

## Run the inference service

```bash
cd services/inference
python -m venv .venv
.venv\Scripts\activate
python -m pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Run its checks with:

```bash
ruff check .
pytest
```