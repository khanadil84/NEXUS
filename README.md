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
