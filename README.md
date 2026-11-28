<div align="center">

# NEXUS ∞

### Autonomous Reality Testing Engine

**Understand causes. Challenge futures. Validate decisions.**

---

[![Python](https://img.shields.io/badge/Python-3.12%2B-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115%2B-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![NetworkX](https://img.shields.io/badge/NetworkX-3.3%2B-orange?style=flat-square)](https://networkx.org/)
[![NumPy](https://img.shields.io/badge/NumPy-2.0%2B-013243?style=flat-square&logo=numpy&logoColor=white)](https://numpy.org/)
[![SciPy](https://img.shields.io/badge/SciPy-1.13%2B-8CAAE6?style=flat-square&logo=scipy&logoColor=white)](https://scipy.org/)
[![Flagsmith](https://img.shields.io/badge/Flagsmith-6.3%2B-brightgreen?style=flat-square)](https://flagsmith.com/)
[![Tests](https://img.shields.io/badge/tests-110%20passed-22c55e?style=flat-square)](backend/tests/)
[![Ruff](https://img.shields.io/badge/linter-ruff-D7FF64?style=flat-square)](https://docs.astral.sh/ruff/)

---

[The Problem](#-the-problem) · [The NEXUS Approach](#-the-nexus-approach) · [Architecture](#-architecture) · [Core Capabilities](#-core-capabilities) · [Tech Stack](#-tech-stack) · [Quick Start](#-quick-start) · [API Reference](#-api-reference) · [Configuration](#-configuration) · [Testing](#-testing--quality) · [Limitations](#-scientific-limitations--responsible-use) · [Roadmap](#-roadmap) · [Contributing](#-contributing)

</div>

---

NEXUS ∞ is a decision intelligence laboratory that transforms high-stakes business questions into structured, evidence-aware experiments. Its first application is the **E-commerce Refund Policy Decision Laboratory** — a fully operational system that builds a causal graph of refund policy mechanics, runs Monte Carlo simulations over thousands of alternative futures, replays counterfactual scenarios, stress-tests assumptions against adversarial conditions, maps evidence quality across the causal model, generates structured decision reports, and embeds a live Flagsmith A/B experiment to measure whether causal reasoning actually improves decision quality in practice.

---

## 🔍 The Problem

Standard business dashboards answer *what happened*. Simple what-if calculators answer *what if one number changes*. Neither is sufficient for decisions that ripple through interconnected systems.

| Limitation | Consequence |
|---|---|
| No causal structure | Correlations are mistaken for causes; interventions backfire |
| No uncertainty accounting | Point estimates produce false confidence |
| No counterfactual rigor | "What would have happened otherwise" is never formally asked |
| No stress testing | Models break silently when reality shifts |
| No evidence grading | Assumptions masquerade as empirical facts |
| No experiment grounding | There is no feedback loop to learn whether the decision process works |

NEXUS addresses each of these gaps in a single, integrated engine.

---

## 🧭 The NEXUS Approach

NEXUS guides analysts through eight structured steps before any decision is recommended:

```
1. Define a decision      →  What policy change are we evaluating?
2. Build a causal model   →  Map variables and directional causal relationships as a DAG
3. Generate futures       →  Monte Carlo simulation over thousands of assumption draws
4. Counterfactual replay  →  Compare baseline vs. alternative policy, holding all else equal
5. Stress-test            →  Adversarial scenarios: demand downturn, fraud surge, margin pressure...
6. Map uncertainty        →  Audit each causal node: is the evidence assumption, proxy, or empirical?
7. Decision report        →  Structured synthesis: recommendation, confidence, caveats, human review required
8. Human review           →  NEXUS never acts autonomously — a human must approve before any action
```

---

## 🏗️ Architecture

```mermaid
flowchart TD
    subgraph FE["Frontend — React 19 + TypeScript + Tailwind CSS"]
        UI["Dashboard UI\n(Vite 8 · port 5173)"]
    end

    subgraph BE["Backend — FastAPI (port 8010)"]
        API["REST API Layer\n/api/v1/..."]

        subgraph CORE["Causal Core"]
            CG["Causal Graph Builder\nNetworkX DAG\n12 nodes · 13 edges"]
            CV["DAG Validator\nCycle detection · topological sort"]
        end

        subgraph SIM["Simulation Engine"]
            MC["Monte Carlo Engine\nNumPy · configurable runs"]
            SA["Sensitivity Analyser\nOne-at-a-time OAT"]
        end

        subgraph CF["Counterfactual Engine"]
            CR["Counterfactual Replay\nBaseline vs. alternative"]
        end

        subgraph UN["Uncertainty Module"]
            UM["Uncertainty Map\nEvidence audit per node"]
        end

        subgraph ST["Stress Testing"]
            STE["Stress Test Engine\n5 adversarial scenarios"]
        end

        subgraph DR["Decision Reports"]
            DRS["Report Service\nStructured synthesis"]
        end

        subgraph FS["Flagsmith Integration"]
            FSS["Experiment Service\nnexus_decision_experience"]
            REP["SQLite Repository\nAssignments · Outbox"]
            OBX["Outbox Processor\nRetry · idempotent"]
            SND["Event Sender\nhttpx → Events API"]
        end
    end

    subgraph EXT["External Services"]
        FSC["Flagsmith Cloud\nFeature flags + A/B experiment"]
        EVAPI["Flagsmith Events API\nevents.api.flagsmith.com"]
    end

    DB[("SQLite\nnexus.db")]

    UI -->|HTTP JSON| API
    API --> CG & CV & MC & SA & CR & UM & STE & DRS & FSS
    FSS --> REP
    REP --> DB
    REP --> OBX
    OBX --> SND
    SND --> EVAPI
    FSS -->|Evaluate flags| FSC
```

---

## ⚙️ Core Capabilities

### 1 · Causal Graph

A validated Directed Acyclic Graph (DAG) built with NetworkX that encodes causal relationships in the e-commerce refund policy domain.

- **12 nodes:** Refund Window, Refund Request Rate, Customer Retention, Customer Satisfaction, Fraud Rate, Average Order Value, Revenue, Gross Profit, Refund Cost, Support Tickets, Support Cost, Operating Profit
- **13 directed edges** with relationship direction (`positive` / `negative`) and a human-readable causal mechanism for each
- Each node carries an `evidence_status` field (`assumption`, `proxy`, or `empirical`)
- Automatic DAG validation: cycle detection, topological ordering, isolated node reporting
- Topological order: `refund_window_days → fraud_rate → average_order_value → refund_request_rate → retention_rate → satisfaction_score → refund_cost → support_tickets → revenue → support_cost → gross_profit → operating_profit`

### 2 · Multiverse Simulation

Monte Carlo engine that propagates uncertainty through the causal graph across thousands of independent draws.

- Configurable run count: **100 – 50,000 runs** (seeded for reproducibility)
- 11 configurable `SimulationAssumptions`: baseline orders, average order value, gross margin, baseline refund rate, extended refund rate delta, extended order volume uplift, support ticket rate, refund-related tickets per refund, support cost per ticket, refund handling cost, fraud loss rate
- Returns per-run sample distribution plus summary statistics (mean, std, min, max, percentiles) for all outcome variables
- All results are explicitly labelled **SIMULATED** throughout the dashboard

### 3 · Sensitivity Analysis

One-at-a-time (OAT) sensitivity sweep that quantifies which assumptions drive the most variance in operating profit.

- Each assumption is perturbed independently by ±10% while holding all others at baseline
- Returns signed impact for each assumption — immediately surfacing which variables are worth collecting real evidence on

### 4 · Counterfactual Replay

Paired comparison engine that answers the core policy question: *what would have happened under the alternative policy, holding all other factors equal?*

- Accepts baseline and alternative `SimulationAssumptions`
- Returns absolute and percentage delta for all outcome variables
- Designed for policy pairs (e.g. 14-day vs. 30-day refund window)

### 5 · Uncertainty Map

Evidence audit that walks every causal node and classifies the quality of knowledge supporting it.

- Three evidence tiers: `empirical` (measured data), `proxy` (indirect indicator), `assumption` (reasoned belief)
- Summary counts and an overall uncertainty level per audit
- Surfaces the riskiest assumptions before a decision is made

### 6 · Causal Stress Testing

Adversarial scenario engine that tests whether the preferred policy survives realistic shocks.

Five built-in scenarios:

| Scenario | Description |
|---|---|
| `demand_downturn` | Significant reduction in order volume |
| `refund_surge` | Elevated refund request rate |
| `support_cost_increase` | Rising support operating costs |
| `fraud_surge` | Sharp increase in fraudulent refund claims |
| `margin_compression` | Gross margin reduction |

Each scenario returns full simulation statistics, enabling comparison of policy robustness across conditions.

### 7 · Decision Reports

Structured synthesis service that assembles all analytical outputs into a single decision-ready document.

- Recommendation with confidence assessment
- Evidence summary: simulation outcome range, counterfactual delta, sensitivity top drivers, uncertainty level, stress scenario summary
- Mandatory caveat list and explicit human review requirement
- Designed so that NEXUS recommends but never acts — a human approves

### 8 · Flagsmith Experiment Integration

A live A/B experiment measuring whether causal decision tooling improves decision quality.

- **Feature flag:** `nexus_decision_experience`
- **Variants:** `control` (static decision report) vs. `interactive` (interactive causal explorer)
- Participant assignment persisted to SQLite (`nexus.db`) with idempotent replay
- Outcomes recorded via `POST /api/v1/flagsmith/outcome` (`correct: bool`)
- Positive events (`correct = true` for enrolled participants) forwarded to the Flagsmith Events API via an outbox pattern with retry support
- Admin endpoint for outbox processing (`POST /api/v1/flagsmith/process-outbox`) secured with `X-NEXUS-Admin-Token`

---

## 🛠️ Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Backend language | Python | 3.12+ |
| Backend framework | FastAPI | ≥ 0.115 |
| ASGI server | Uvicorn | ≥ 0.30 |
| Data validation | Pydantic + pydantic-settings | ≥ 2.8 / ≥ 2.4 |
| Causal graph | NetworkX | ≥ 3.3 |
| Numerical computing | NumPy | ≥ 2.0 |
| Scientific computing | SciPy | ≥ 1.13 |
| HTTP client | httpx | ≥ 0.27 |
| Feature flags / A/B | Flagsmith SDK | ≥ 6.3 |
| Persistence | SQLite (via Python stdlib) | — |
| Frontend framework | React | 19 |
| Frontend language | TypeScript | ~5 |
| Frontend build | Vite | 8 |
| Styling | Tailwind CSS | 4 |
| Icons | lucide-react | — |
| Backend linter | Ruff | ≥ 0.6 |
| Frontend linter | oxlint | — |
| Test runner | pytest + pytest-cov | ≥ 8.0 |

---

## 🚀 Quick Start

> **Prerequisites:** Python 3.12+, Node.js 20+, Git

### 1 · Clone the repository

```powershell
git clone https://github.com/khanadil84/NEXUS.git
cd NEXUS
```

### 2 · Create the Python virtual environment

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
```

### 3 · Configure environment variables

```powershell
copy .env.example .env
```

Open `.env` in your editor. At minimum, review and set:

```
NEXUS_FLAGSMITH_ENABLED=false          # set to true only if you have a Flagsmith key
NEXUS_FLAGSMITH_ENVIRONMENT_KEY=       # paste your Flagsmith Server-Side SDK key here
NEXUS_ADMIN_TOKEN=                     # optional: protects the /process-outbox endpoint
```

> **Never commit `.env` to version control.** The `.gitignore` excludes it by default.

### 4 · Start the backend (Terminal 1)

```powershell
cd backend
.\..\venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8010 --reload
```

API available at: http://127.0.0.1:8010  
Interactive docs: http://127.0.0.1:8010/docs

### 5 · Start the frontend (Terminal 2)

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Dashboard available at: http://localhost:5173

---

## 📡 API Reference

All endpoints are served under `http://127.0.0.1:8010`. Interactive documentation is available at `/docs` (Swagger UI) and `/redoc`.

| Method | Path | Description |
|---|---|---|
| `GET` | `/` | Root — application info and version |
| `GET` | `/api/v1/health/live` | Liveness probe |
| `GET` | `/api/v1/health/ready` | Readiness probe (checks all dependencies) |
| `GET` | `/api/v1/causal/graph` | Full causal graph (nodes, edges, embedded validation) |
| `GET` | `/api/v1/causal/validate` | Standalone DAG validation (cycle detection, topological sort) |
| `POST` | `/api/v1/simulation/run` | Run Monte Carlo simulation (`runs`, `seed`, `assumptions`) |
| `POST` | `/api/v1/simulation/sensitivity` | One-at-a-time sensitivity analysis (`assumptions`) |
| `POST` | `/api/v1/counterfactual/replay` | Paired counterfactual comparison (baseline vs. alternative) |
| `POST` | `/api/v1/uncertainty/map` | Evidence audit across causal nodes |
| `POST` | `/api/v1/stress-testing/run` | Run all 5 adversarial stress scenarios |
| `POST` | `/api/v1/decision-reports/generate` | Generate a structured decision report |
| `GET` | `/api/v1/flagsmith/status` | Flagsmith integration status (no credentials exposed) |
| `POST` | `/api/v1/flagsmith/evaluate` | Assign a participant to a variant (`participant_id`) |
| `POST` | `/api/v1/flagsmith/outcome` | Record a decision outcome (`participant_id`, `decision_id`, `correct`) |
| `POST` | `/api/v1/flagsmith/process-outbox` | Process pending outcome events (requires `X-NEXUS-Admin-Token` header) |

**Example — run a simulation:**

```bash
curl -s -X POST http://127.0.0.1:8010/api/v1/simulation/run \
  -H "Content-Type: application/json" \
  -d '{
    "runs": 1000,
    "seed": 42,
    "assumptions": {
      "baseline_orders": 10000,
      "average_order_value": 85.0,
      "gross_margin": 0.40,
      "baseline_refund_rate": 0.05,
      "extended_refund_rate_delta": 0.01,
      "extended_order_volume_uplift": 0.03,
      "baseline_support_ticket_rate": 0.08,
      "refund_related_tickets_per_refund": 0.6,
      "support_cost_per_ticket": 12.0,
      "refund_handling_cost": 5.0,
      "fraud_loss_rate": 0.002
    }
  }'
```

---

## 🔧 Configuration

All configuration is loaded from environment variables using `pydantic-settings`. The `NEXUS_` prefix is required on all variables.

| Variable | Default | Description |
|---|---|---|
| `NEXUS_APP_NAME` | `NEXUS` | Application name shown in logs and API responses |
| `NEXUS_ENVIRONMENT` | `development` | Runtime environment label |
| `NEXUS_LOG_LEVEL` | `INFO` | Logging verbosity (`DEBUG`, `INFO`, `WARNING`, `ERROR`) |
| `NEXUS_FLAGSMITH_ENABLED` | `false` | Enable live Flagsmith SDK calls |
| `NEXUS_FLAGSMITH_ENVIRONMENT_KEY` | *(empty)* | Flagsmith Server-Side SDK environment key |
| `NEXUS_FLAGSMITH_API_URL` | `http://localhost:8002/api/v1/` | Flagsmith API base URL (override for self-hosted) |
| `NEXUS_FLAGSMITH_EVENTS_API_URL` | `https://events.api.flagsmith.com/` | Flagsmith Events API for outcome delivery |
| `NEXUS_FLAGSMITH_REQUEST_TIMEOUT_SECONDS` | `10` | HTTP timeout for Flagsmith API calls |
| `NEXUS_ADMIN_TOKEN` | *(empty)* | Bearer token protecting the `/process-outbox` endpoint |

> Copy `.env.example` to `.env` and edit locally. Never commit secrets.

---

## 🧪 Testing & Quality

### Run the test suite

```powershell
# From repository root (uses testpaths = ["backend/tests"] in pyproject.toml)
.\.venv\Scripts\pytest -q
```

**Result: 110 tests passed**

The test suite covers all backend modules:

| Test file | Coverage area |
|---|---|
| `test_health.py` | Liveness and readiness endpoints |
| `test_causal.py` | Causal graph construction and validation |
| `test_simulation.py` | Monte Carlo engine and output statistics |
| `test_sensitivity.py` | One-at-a-time sensitivity sweeps |
| `test_counterfactual.py` | Counterfactual replay and delta calculation |
| `test_uncertainty.py` | Uncertainty map and evidence classification |
| `test_stress_testing.py` | All five stress scenarios |
| `test_decision_reports.py` | Decision report generation and structure |
| `test_flagsmith.py` | Flagsmith service and SDK integration |
| `test_flagsmith_api.py` | Flagsmith API endpoint layer |
| `test_flagsmith_repository.py` | SQLite assignment repository |
| `test_flagsmith_outbox_repository.py` | Outbox persistence and state machine |
| `test_flagsmith_outcomes.py` | Outcome recording logic |
| `test_flagsmith_outcome_api.py` | Outcome API endpoint |
| `test_flagsmith_processor.py` | Outbox processor and retry logic |
| `test_flagsmith_processor_api.py` | Processor API endpoint |
| `test_flagsmith_sender.py` | Flagsmith Events API sender |

### Lint the backend

```powershell
.\.venv\Scripts\ruff check backend\
```

### Lint the frontend

```powershell
cd frontend
npm.cmd run lint
```

---

## ⚠️ Scientific Limitations & Responsible Use

NEXUS is a decision-support tool. The following limitations must be understood before using its outputs in real-world decisions:

1. **All causal relationships are assumptions.** The refund policy causal graph reflects expert reasoning, not empirical measurement. Every edge carries `evidence_status: "assumption"` by default. No causal direction has been validated against observational data.

2. **Simulation results are synthetic.** Monte Carlo outputs are generated from parameterised distributions, not from historical business data. Results cannot be treated as forecasts or financial projections.

3. **Causal identification is not performed.** NEXUS does not apply do-calculus, instrumental variables, regression discontinuity, or any formal identification strategy. Simulated interventions are not equivalent to real-world interventions.

4. **Sensitivity analysis is one-at-a-time only.** Interactions between assumptions (second-order effects) are not captured. Correlated inputs may produce misleading sensitivity rankings.

5. **Stress scenarios are hand-crafted.** The five adversarial scenarios represent plausible but manually specified shocks. They do not exhaust the space of possible adverse conditions.

6. **The Flagsmith experiment measures process quality, not causal truth.** The A/B experiment tests whether participants using the interactive causal explorer make better decisions than participants using static reports. It does not validate the causal model itself.

7. **NEXUS requires human review before any action.** Decision reports include mandatory caveats and an explicit review requirement. No recommendation from NEXUS should be acted upon without qualified human judgement.

8. **This is version 0.1.0 — a research prototype.** The system has not been validated in production environments. It should not be used to make consequential financial or operational decisions without independent expert review.

---

## 🗺️ Roadmap

| Component | Status |
|---|---|
| Causal graph (12 nodes, 13 edges, DAG validation) | ✅ Implemented |
| Monte Carlo simulation engine (100–50,000 runs) | ✅ Implemented |
| One-at-a-time sensitivity analysis | ✅ Implemented |
| Counterfactual replay (baseline vs. alternative) | ✅ Implemented |
| Uncertainty map (evidence audit) | ✅ Implemented |
| Causal stress testing (5 adversarial scenarios) | ✅ Implemented |
| Decision report generation | ✅ Implemented |
| Flagsmith A/B experiment integration | ✅ Implemented |
| SQLite assignment and outcome persistence | ✅ Implemented |
| Outbox pattern with retry for event delivery | ✅ Implemented |
| React + TypeScript + Vite + Tailwind CSS dashboard | ✅ Implemented |
| 110-test pytest suite | ✅ Implemented |
| Additional decision domains (pricing, inventory, logistics) | 🔲 Planned |
| Empirical evidence ingestion (CSV / database connectors) | 🔲 Planned |
| Persistent decision report storage | 🔲 Planned |
| Causal model editor UI | 🔲 Planned |
| Formal causal identification methods | 🔲 Planned |
| CI/CD pipeline and containerisation | 🔲 Planned |
| Role-based access control | 🔲 Planned |
| Export: PDF decision reports | 🔲 Planned |

---

---

## 🚩 How We Used Flagsmith in NEXUS

Flagsmith is not a configuration toggle in NEXUS — it is the measurement spine of the entire system. Every component from participant assignment through outcome persistence and event delivery was designed to run a rigorous A/B experiment that determines whether causal decision tooling actually improves decision quality.

---

### A · Why Flagsmith?

Standard A/B testing platforms measure *engagement* (clicks, session time, conversion funnels). NEXUS needs to measure *epistemic quality* — did the participant make the **correct** decision about the refund policy?

The experiment hypothesis is:

> **"Participants using an interactive causal decision explorer will make more correct refund-policy decisions than participants using a static decision report."**

To test this hypothesis, NEXUS uses Flagsmith to:

1. Assign each participant to exactly one variant and hold that assignment stable across sessions
2. Record a `decision_correct` event when and only when a participant makes a genuinely correct decision
3. Deliver those events durably to the Flagsmith Events API so the experiment metric accumulates correctly
4. Measure whether the `interactive` variant produces a statistically higher rate of `decision_correct` events than `control`

| Variant | Experience | Hypothesis |
|---|---|---|
| `control` | Static decision report (pre-generated text summary) | Baseline decision quality |
| `interactive` | Interactive causal decision explorer (live graph + simulation) | Improved decision quality through causal reasoning |

Flagsmith was chosen because it supports multivariate feature flags with experiment tracking and a first-class Events API — the exact combination NEXUS requires.

---

### B · Flagsmith Setup — Step by Step

#### Step 1 · Run or access Flagsmith

NEXUS supports two Flagsmith modes:

**Option A — Flagsmith Cloud (recommended for the experiment)**

Sign up at [https://flagsmith.com](https://flagsmith.com). No local installation required.

**Option B — Self-hosted Flagsmith (local development)**

```powershell
# Using Docker Compose from the Flagsmith repository
git clone https://github.com/Flagsmith/flagsmith.git
cd flagsmith
docker compose -f docker-compose.yml up -d
```

The local Flagsmith API defaults to `http://localhost:8002/api/v1/`.

---

#### Step 2 · Create an account and organisation

Sign in at [https://app.flagsmith.com](https://app.flagsmith.com) (or your self-hosted URL) and create an account. Set up an organisation (e.g. `NEXUS Labs`).

---

#### Step 3 · Create the NEXUS project

1. Inside your organisation, click **Create Project**
2. Name it: `NEXUS` (or `NEXUS Decision Laboratory`)
3. Flagsmith automatically creates **Development** and **Production** environments

---

#### Step 4 · Note your environment SDK keys

Each Flagsmith environment has its own **Server-Side SDK key**. For local development:

1. Go to **Environments → Development → Settings**
2. Copy the **Server-Side SDK Key** (not the Client-Side key)
3. This key goes into your `.env` file — see [Section C](#c--environment-configuration)

> **Never use the Production environment key during development or testing.**

---

#### Step 5 · Create the multivariate feature flag

1. Navigate to **Features** in the Development environment
2. Click **Create Feature**
3. Set:
   - **Feature name:** `nexus_decision_experience`
   - **Value type:** String
   - **Default value (control value):** `control`
   - **Enabled by default:** Yes
4. Add a **Multivariate option:**
   - **Value:** `interactive`
   - **% allocation:** 50 (intended — see [Section F](#f--experiment-design))
5. The remaining 50% serves the `control` value

> The feature flag name `nexus_decision_experience` is hardcoded in the backend at `backend/app/api/v1/flagsmith.py`. It must match exactly.

---

#### Step 6 · Configure control and interactive variants

In the feature flag's multivariate settings:

| Option | String value | Intended allocation |
|---|---|---|
| Default (control) | `control` | 50% |
| Variant 1 | `interactive` | 50% |

Both values map directly to the `ExperimentVariant` type in the backend:

```python
ExperimentVariant = Literal["control", "interactive"]
```

Only `control` and `interactive` are accepted by the assignment service. Any other value returned by Flagsmith causes the participant to be treated as unenrolled.

---

#### Step 7 · Create the Decision Correctness metric

1. In Flagsmith, navigate to **Analytics → Metrics** (or **Experiments → Metrics**)
2. Click **Create Metric**
3. Set:
   - **Metric name:** `Decision Correctness`
   - **Event name:** `decision_correct`
   - **Goal:** Increase conversions

---

#### Step 8 · Confirm the event name

The event NEXUS sends to Flagsmith is:

```
decision_correct
```

This is hardcoded in `backend/app/integrations/flagsmith/sender.py`:

```python
payload = {
    "events": [
        {
            "event": "decision_correct",
            "identifier": participant_id,
            "value": "1",
            ...
        }
    ]
}
```

The metric must reference this exact event name.

---

#### Step 9 · Create the NEXUS Decision Experience Experiment

1. Navigate to **Experiments** in Flagsmith
2. Click **Create Experiment**
3. Set:
   - **Experiment name:** `NEXUS Decision Experience Experiment`
   - **Feature flag:** `nexus_decision_experience`
   - **Hypothesis:** *Participants using an interactive causal decision explorer will make more correct refund-policy decisions than participants using a static decision report*
   - **Primary metric:** `Decision Correctness` (the metric created in Step 7)

---

#### Step 10 · Configure hypothesis and metric

Assign the `Decision Correctness` metric as the primary metric and confirm:
- **Control variant:** `control`
- **Treatment variant:** `interactive`
- **Measurement:** rate of `decision_correct` events per enrolled participant

---

#### Step 11 · Set rollout and allocation

- **Rollout:** 100% of traffic (all participants enter the experiment)
- **Intended variant allocation:** 50% `control` / 50% `interactive`

> This is an *intended* allocation. Actual distribution in a small sample will deviate from 50/50 due to Flagsmith's hashing algorithm. This is normal and expected. See [Section H](#h--important-scientific-and-security-notes).

---

#### Step 12 · Start the experiment

Click **Start Experiment** in Flagsmith. The experiment is now live. Participants who call `POST /api/v1/flagsmith/evaluate` will receive stable variant assignments from this point.

---

#### Step 13 · Connect the Development environment key to NEXUS

1. Copy the **Development Server-Side SDK Key** from Flagsmith
2. Open your `.env` file
3. Set the values shown in [Section C](#c--environment-configuration)
4. Restart the NEXUS backend

---

### C · Environment Configuration

Copy `.env.example` to `.env` and edit the Flagsmith block:

```dotenv
# ── Application ──────────────────────────────────────────────────────────────
NEXUS_APP_NAME=NEXUS
NEXUS_ENVIRONMENT=development
NEXUS_LOG_LEVEL=INFO

# ── Flagsmith Integration ─────────────────────────────────────────────────────
# Paste your Flagsmith Development Server-Side SDK key here.
# Never use the Production key in a development or test environment.
# Never commit this file to version control.
NEXUS_FLAGSMITH_ENVIRONMENT_KEY=your-server-side-sdk-key-here

# Set to true only when the key above is set and the experiment is running.
NEXUS_FLAGSMITH_ENABLED=true

# Flagsmith API base URL.
# Cloud:       https://edge.api.flagsmith.com/api/v1/
# Self-hosted: http://localhost:8002/api/v1/
NEXUS_FLAGSMITH_API_URL=https://edge.api.flagsmith.com/api/v1/

# Flagsmith Events API — where decision_correct events are delivered.
# Cloud:       https://events.api.flagsmith.com/
# Self-hosted: http://localhost:8002/api/
NEXUS_FLAGSMITH_EVENTS_API_URL=https://events.api.flagsmith.com/

# ── Admin Token ───────────────────────────────────────────────────────────────
# Protects POST /api/v1/flagsmith/process-outbox.
# Generate with: python -c "import secrets; print(secrets.token_hex(32))"
# Keep this in .env only. Never commit the real value.
NEXUS_ADMIN_TOKEN=
```

**Configuration reference:**

| Variable | Purpose | Required for experiment |
|---|---|---|
| `NEXUS_FLAGSMITH_ENVIRONMENT_KEY` | Server-Side SDK key for participant evaluation | Yes |
| `NEXUS_FLAGSMITH_ENABLED` | Activates live SDK calls; set `false` for offline dev | Yes (must be `true`) |
| `NEXUS_FLAGSMITH_API_URL` | Flagsmith REST API base URL | Yes |
| `NEXUS_FLAGSMITH_EVENTS_API_URL` | Events API for `decision_correct` delivery | Yes |
| `NEXUS_FLAGSMITH_REQUEST_TIMEOUT_SECONDS` | HTTP timeout for SDK calls (default: `10`) | No |
| `NEXUS_ADMIN_TOKEN` | Protects the outbox-processing endpoint | Recommended |

When `NEXUS_FLAGSMITH_ENABLED=false`, the backend runs in `local_fallback` mode: every participant receives the `control` experience and no events are sent. This is safe for local development without a Flagsmith account.

---

### D · How NEXUS Communicates with Flagsmith

The integration follows a **durable outbox pattern** to guarantee that eligible conversion events reach Flagsmith even if the network is temporarily unavailable.

#### Sequence diagram

```mermaid
sequenceDiagram
    actor P as Participant
    participant FE as NEXUS Frontend
    participant API as FastAPI Backend
    participant SVC as FlagsmithExperimentService
    participant SDK as Flagsmith SDK
    participant FSC as Flagsmith Cloud
    participant REPO as SQLiteAssignmentRepository
    participant DB as nexus.db
    participant PROC as FlagsmithOutboxProcessor
    participant SEND as FlagsmithEventSender
    participant EVAPI as Flagsmith Events API

    P->>FE: Open NEXUS dashboard
    FE->>API: POST /api/v1/flagsmith/evaluate
    API->>REPO: get_or_create(participant_id)
    REPO->>DB: SELECT experiment_assignments
    alt Assignment already exists
        DB-->>REPO: Existing row
        REPO-->>API: Cached VariantAssignment
    else First visit
        REPO->>SVC: factory() evaluate_variant()
        SVC->>SDK: get_experiment_flag(feature_name, identifier)
        SDK->>FSC: GET flags with identity
        FSC-->>SDK: Flag + variant + experiment metadata
        SDK-->>SVC: Flag response
        SVC-->>REPO: VariantAssignment enrolled=true
        REPO->>DB: INSERT experiment_assignments
        REPO-->>API: New VariantAssignment
    end
    API-->>FE: experience control or interactive
    FE->>P: Render assigned experience

    Note over P,FE: Participant completes a decision task

    P->>FE: Submit decision outcome
    FE->>API: POST /api/v1/flagsmith/outcome
    API->>REPO: record_outcome()
    REPO->>DB: SELECT experiment_assignments check enrolled + variant
    Note over REPO: Eligible = correct AND enrolled AND variant in allowed set
    REPO->>DB: INSERT decision_outcomes event_status pending or not_eligible
    REPO-->>API: recorded event_eligible event_status
    API-->>FE: OutcomeResponse

    Note over API,EVAPI: Outbox processing triggered by admin

    API->>PROC: POST /api/v1/flagsmith/process-outbox
    PROC->>REPO: claim_pending_outcomes limit=50 max_attempts=5
    REPO->>DB: UPDATE event_status = processing
    DB-->>REPO: Claimed events
    loop For each claimed event
        PROC->>SEND: send(event)
        SEND->>EVAPI: POST /v1/events decision_correct value=1
        alt HTTP 2xx
            EVAPI-->>SEND: Success
            SEND-->>PROC: delivered
            PROC->>REPO: mark_event_delivered()
            REPO->>DB: UPDATE event_status = delivered
        else HTTP 408 429 5xx retryable
            EVAPI-->>SEND: Temporary error
            SEND-->>PROC: retry
            PROC->>REPO: mark_event_retry()
            REPO->>DB: UPDATE event_status = retry or failed
        else HTTP 4xx permanent
            EVAPI-->>SEND: Permanent rejection
            SEND-->>PROC: failed
            PROC->>REPO: mark_event_failed()
            REPO->>DB: UPDATE event_status = failed
        end
    end
    PROC-->>API: OutboxProcessingSummary claimed delivered retried failed
```

#### Key implementation details (verified from source)

| Concern | Implementation |
|---|---|
| Assignment idempotency | `get_or_create` uses `BEGIN IMMEDIATE` + `SELECT` before `INSERT`; a participant always receives the same variant |
| Fallback when Flagsmith is disabled | `enrolled=False`, `experience="control"`, no event ever sent |
| Enrollment check | `enabled AND NOT is_default AND experiment.in_experiment AND variant in {"control", "interactive"}` |
| Outcome eligibility | `correct=True AND enrolled=True AND variant in {"control", "interactive"}` |
| Event sent for incorrect decisions | **Never** — incorrect outcomes are stored as `not_eligible` and no event is sent |
| Outbox state machine | `pending` → `processing` → `delivered` / `retry` / `failed` |
| Max delivery attempts | 5 (configured in `FlagsmithOutboxProcessor`) |
| Lease / crash recovery | Processing claims expire after 300 seconds; expired leases are re-claimed on the next processor run |
| Error storage limit | Last error truncated to 500 characters; no credentials stored |
| Admin token comparison | `hmac.compare_digest` — timing-safe comparison |

---

### E · Actual API Endpoints

All Flagsmith-related NEXUS endpoints are on `http://127.0.0.1:8010`:

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/v1/flagsmith/status` | Returns integration status without exposing credentials |
| `POST` | `/api/v1/flagsmith/evaluate` | Assigns or retrieves a participant's stable variant |
| `POST` | `/api/v1/flagsmith/outcome` | Records a decision outcome and queues eligible events |
| `POST` | `/api/v1/flagsmith/process-outbox` | Processes one batch of pending events (admin-protected) |

#### `GET /api/v1/flagsmith/status`

```powershell
curl.exe -s http://127.0.0.1:8010/api/v1/flagsmith/status | python.exe -m json.tool
```

Response fields:

```json
{
  "enabled": false,
  "mode": "local_fallback",
  "feature_name": "nexus_decision_experience",
  "conversion_tracking_ready": false
}
```

- `mode`: `"live"` when `NEXUS_FLAGSMITH_ENABLED=true`, otherwise `"local_fallback"`

#### `POST /api/v1/flagsmith/evaluate`

**Request constraints:** `participant_id` — 8–128 characters, pattern `^[A-Za-z0-9._:-]+$`, never an email address.

```powershell
curl.exe -s -X POST http://127.0.0.1:8010/api/v1/flagsmith/evaluate `
  -H "Content-Type: application/json" `
  -d '{"participant_id": "test-user-001"}' | python.exe -m json.tool
```

Key response fields: `experience` (`"control"` or `"interactive"`), `enrolled` (`true` = in live experiment), `assigned_variant`, `reason`.

#### `POST /api/v1/flagsmith/outcome`

```powershell
curl.exe -s -X POST http://127.0.0.1:8010/api/v1/flagsmith/outcome `
  -H "Content-Type: application/json" `
  -d '{
    "participant_id": "test-user-001",
    "decision_id": "decision-2026-001",
    "correct": true
  }' | python.exe -m json.tool
```

Key response fields: `event_eligible` (true only if correct + enrolled), `event_status` (`"pending"` / `"not_eligible"`), `duplicate`.

#### `POST /api/v1/flagsmith/process-outbox`

Requires `X-NEXUS-Admin-Token` header matching `NEXUS_ADMIN_TOKEN` in `.env`. Without the header the endpoint returns HTTP 401. With a wrong token: HTTP 403. The comparison uses `hmac.compare_digest` to prevent timing attacks.

```powershell
curl.exe -s -X POST http://127.0.0.1:8010/api/v1/flagsmith/process-outbox `
  -H "X-NEXUS-Admin-Token: your-admin-token-here" | python.exe -m json.tool
```

Response: `{status, claimed, delivered, retried, failed, state_conflicts}`.

---

### F · Experiment Design

| Parameter | Value |
|---|---|
| **Experiment name** | NEXUS Decision Experience Experiment |
| **Feature flag** | `nexus_decision_experience` |
| **Control variant** | `control` — static decision report |
| **Treatment variant** | `interactive` — interactive causal decision explorer |
| **Primary metric** | Decision Correctness |
| **Conversion event** | `decision_correct` |
| **Intended allocation** | 50% control / 50% interactive |

**Hypothesis:**
> Participants using an interactive causal decision explorer will make more correct refund-policy decisions than participants using a static decision report.

**How decision correctness is evaluated:**

The backend accepts `correct: bool` from the calling application via `POST /api/v1/flagsmith/outcome`. The backend does not independently verify correctness — it trusts the value submitted by the caller.

> **Limitation (explicitly stated):** No formal correctness rubric or automated answer-checking is implemented in v0.1.0. The correctness signal depends entirely on the calling application or human evaluator supplying an accurate `correct` value. Fabricated `correct: true` submissions would corrupt the experiment results.

**Experiment status:** The experiment infrastructure is fully implemented and tested (110 tests pass). Whether the experiment is currently live depends on whether `NEXUS_FLAGSMITH_ENABLED=true` and a valid SDK key are configured in the deployment environment.

---

### G · How to Verify the Integration

#### Check integration status

```powershell
curl.exe -s http://127.0.0.1:8010/api/v1/flagsmith/status | python.exe -m json.tool
```

Expect `"mode": "live"` when Flagsmith is enabled, `"local_fallback"` otherwise.

#### Evaluate a test participant

```powershell
curl.exe -s -X POST http://127.0.0.1:8010/api/v1/flagsmith/evaluate `
  -H "Content-Type: application/json" `
  -d '{"participant_id": "verify-participant-001"}' | python.exe -m json.tool
```

#### Inspect assignment and outbox state via SQLite

```powershell
python.exe -c "
import sqlite3
conn = sqlite3.connect('backend/data/nexus.db')
conn.row_factory = sqlite3.Row
print('=== Assignments ===')
for row in conn.execute('SELECT participant_id, experience, enrolled FROM experiment_assignments'):
    print(dict(row))
print()
print('=== Outcomes ===')
for row in conn.execute('SELECT participant_id, decision_id, correct, event_eligible, event_status, attempts FROM decision_outcomes'):
    print(dict(row))
conn.close()
"
```

#### Trigger outbox processing

```powershell
curl.exe -s -X POST http://127.0.0.1:8010/api/v1/flagsmith/process-outbox `
  -H "X-NEXUS-Admin-Token: your-admin-token-here" | python.exe -m json.tool
```

After confirmed delivery, re-run the SQLite inspection above and verify `event_status = 'delivered'` for processed rows. Cross-reference with the **Decision Correctness** metric in the Flagsmith experiment dashboard.

---

### H · Important Scientific and Security Notes

1. **50/50 is an intended allocation, not a guarantee.** Flagsmith uses a deterministic hashing algorithm to assign participants to variants. In a small sample, the actual split will deviate from 50/50. This is statistically expected and does not indicate a configuration error.

2. **Synthetic or diagnostic participants are not real experiment participants.** Any `participant_id` used for testing or verification (e.g. `verify-participant-001`) must not be treated as a real experiment observation. Fabricated participants inflate the sample and corrupt statistical results.

3. **Never submit fabricated outcomes as genuine conversions.** Submitting `correct: true` for a decision that was not actually evaluated — or for a participant who did not complete a real task — constitutes experiment fraud and invalidates any conclusions drawn from the data.

4. **Only genuine participant decisions should contribute to `decision_correct`.** The `correct` field must reflect a real, independently assessed decision outcome. The backend trusts the caller completely on this field.

5. **A successful assignment does not prove a successful event delivery.** `enrolled: true` in an evaluate response means the participant is in the experiment. It does not mean any `decision_correct` event has been delivered to Flagsmith. Delivery happens separately via the outbox processor.

6. **Report conversion tracking as verified only after actual event delivery has been confirmed.** Check `event_status = 'delivered'` in the SQLite database and cross-reference with the Flagsmith experiment dashboard before claiming that conversion events are reaching Flagsmith.

7. **Never commit `.env`, environment keys, admin tokens, or management API tokens.** The `.gitignore` excludes `.env`. Rotate any leaked key immediately by creating a new Flagsmith environment and updating all deployments.

8. **The admin token comparison uses `hmac.compare_digest`.** This prevents timing attacks. Generate the admin token with `python -c "import secrets; print(secrets.token_hex(32))"`.

---

### I · Visual Workflow

```mermaid
flowchart LR
    subgraph NEXUS["NEXUS — Internal Components"]
        FE["NEXUS Frontend\nReact + TypeScript"]
        API["FastAPI Backend\nport 8010"]
        SVC["FlagsmithExperimentService"]
        REPO["SQLiteAssignmentRepository\nnexus.db"]
        PROC["FlagsmithOutboxProcessor\nbatch=50 max_attempts=5"]
        SEND["FlagsmithEventSender\nhttpx"]
    end

    subgraph EXT["External — Flagsmith Services"]
        FSC["Flagsmith Cloud\nFeature Flag Evaluation"]
        EVAPI["Flagsmith Events API\nevents.api.flagsmith.com"]
        DASH["Experiment Dashboard\nDecision Correctness Metric"]
    end

    P(["Participant"])

    P -->|"1 Request experience"| FE
    FE -->|"2 POST /flagsmith/evaluate"| API
    API --> SVC
    SVC -->|"3 Evaluate flag"| FSC
    FSC -->|"4 Variant assignment"| SVC
    SVC --> REPO
    REPO -->|"5 Persist assignment"| REPO
    API -->|"6 Return variant"| FE
    FE -->|"7 Render control or interactive"| P
    P -->|"8 Submit decision"| FE
    FE -->|"9 POST /flagsmith/outcome"| API
    API --> REPO
    REPO -->|"10 Check eligibility"| REPO
    REPO -->|"11 Queue pending event"| REPO
    PROC -->|"12 Claim pending events"| REPO
    PROC --> SEND
    SEND -->|"13 POST decision_correct"| EVAPI
    EVAPI -->|"14 delivered retry or failed"| SEND
    SEND --> PROC
    PROC -->|"15 mark_event_delivered"| REPO
    EVAPI -.->|"Metric accumulation"| DASH
```

> Steps 12–15 are triggered by `POST /api/v1/flagsmith/process-outbox` with the `X-NEXUS-Admin-Token` header. Failed deliveries are retried on subsequent calls, up to 5 attempts per event.

---

## 🤝 Contributing

Contributions are welcome. Please follow these steps:

1. **Fork** the repository on GitHub
2. **Create a branch** from `main` with a descriptive name: `git checkout -b feature/my-improvement`
3. **Write tests** for any new behaviour — the 110-test suite must continue to pass
4. **Lint your code:** `ruff check backend/` for Python, `npm.cmd run lint` for the frontend
5. **Open a pull request** against `main` with a clear description of the change and its motivation

> **Licence:** A formal open-source licence has not yet been published for this repository. Please contact the author before reusing this code in other projects.

---

## 🙏 Acknowledgements

- **[Flagsmith](https://flagsmith.com/)** — open-source feature flags and A/B experimentation platform that powers the live experiment at the core of NEXUS
- **[NetworkX](https://networkx.org/)** — graph library underpinning the causal DAG engine
- **[NumPy](https://numpy.org/)** and **[SciPy](https://scipy.org/)** — numerical foundation of the Monte Carlo simulation and sensitivity analysis
- **[FastAPI](https://fastapi.tiangolo.com/)** — high-performance Python API framework
- **[Vite](https://vitejs.dev/)** and **[React](https://react.dev/)** — fast frontend build tooling and UI framework
- **[Tailwind CSS](https://tailwindcss.com/)** — utility-first styling

---

<div align="center">

**NEXUS ∞ · Autonomous Reality Testing Engine · v0.1.0**

*Understand causes. Challenge futures. Validate decisions.*

</div>
