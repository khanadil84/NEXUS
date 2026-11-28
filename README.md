# NEXUS ∞ — Autonomous Reality Testing Engine

**Understand causes. Challenge futures. Validate decisions.**

NEXUS is a decision intelligence laboratory for evaluating how policy changes affect business outcomes. The initial application domain is the **E-commerce Refund Policy Decision Laboratory**.

## Architecture

- **Backend**: FastAPI service (`backend/`) running on `http://127.0.0.1:8010` with causal graph validation, Monte Carlo simulation, sensitivity analysis, paired counterfactual replay, stress testing, uncertainty mapping, decision report generation, and Flagsmith experimentation.
- **Frontend**: React + TypeScript + Vite + Tailwind CSS dashboard (`frontend/`), communicating with the FastAPI backend via a single typed API client (`frontend/src/api/client.ts`) derived from `/openapi.json`.

## Prerequisites

- Python 3.12+ with the repository `.venv`
- Node.js 20+ and `npm`

## Exact Startup Instructions

### 1. Start the FastAPI Backend (Port 8010)

From the repository root (`NEXUS/`):

```powershell
Set-Location backend
..\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8010
```

Verify the backend is running:
- Root metadata: `http://127.0.0.1:8010/`
- Liveness: `http://127.0.0.1:8010/api/v1/health/live`
- OpenAPI schema: `http://127.0.0.1:8010/openapi.json`

### 2. Configure & Start the Frontend (`frontend/`)

In a second terminal, from `NEXUS/frontend/`:

```powershell
Set-Location frontend
npm.cmd install
npm.cmd run dev
```

Or on bash/macOS/Linux:

```bash
cd frontend
npm install
npm run dev
```

The Vite development server starts on `http://localhost:5173` and proxies `/api` and `/nexus-root` requests to `http://127.0.0.1:8010` as configured in `frontend/.env` (`VITE_API_PROXY_TARGET=http://127.0.0.1:8010`).

### 3. Typecheck, Lint, and Production Build

From `NEXUS/frontend/`:

```powershell
npm.cmd exec tsc -- -b --noEmit
npm.cmd run lint
npm.cmd run build
npm.cmd run preview
```

## Frontend Environment Variables (`frontend/.env`)

- `VITE_API_BASE_URL`: Leave empty (default) to send requests through the Vite proxy, or set to an explicit backend origin when CORS/reverse proxy is enabled.
- `VITE_API_PROXY_TARGET`: Backend URL used by Vite dev/preview proxy (default `http://127.0.0.1:8010`).

## Dashboard Modules

1. **Overview**: Live backend status, Flagsmith integration status, experiment status, selected domain, latest simulated metrics, uncertainty status, and recent decision reports.
2. **Causal Graph**: Interactive DAG viewer and validation inspector (`/api/v1/causal/graph`, `/api/v1/causal/validate`).
3. **Multiverse Simulation**: Configurable Monte Carlo simulation and deterministic sensitivity tornado ranking (`/api/v1/simulation/run`, `/api/v1/simulation/sensitivity`).
4. **Counterfactual Replay**: Paired baseline vs alternative policy comparison under shared simulated market draws (`/api/v1/counterfactual/replay`).
5. **Stress Testing**: Evaluation of adverse scenarios including demand downturn, refund surge, support cost increase, fraud surge, and margin compression (`/api/v1/stress-testing/run`).
6. **Uncertainty Map**: Evidence categorization (`observed`, `assumption`, `estimated`, `unknown`) and unverified input audit (`/api/v1/uncertainty/map`).
7. **Decision Reports**: Unified report generation with persistent `review_required` and `human_review_required` notices (`/api/v1/decision-reports/generate`).
8. **Experiment Lab**: Flagsmith variant evaluation (`nexus_decision_experience`: `control` static report vs `interactive` causal explorer) and objective task-based outcome recording (`/api/v1/flagsmith/status`, `/api/v1/flagsmith/evaluate`, `/api/v1/flagsmith/outcome`).
9. **System Status**: Backend health, Flagsmith connectivity, live API request telemetry, and error diagnostics.
