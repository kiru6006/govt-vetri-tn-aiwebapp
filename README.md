# Vetri Tamil Nadu & Makkal Arangam — AI-Native Civic Problem-Solver

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-0B3D91?style=for-the-badge)](https://kiru6006.github.io/govt-vetri-tn-aiwebapp/)
[![Backend Tests](https://img.shields.io/badge/Pytest-25%2F25%20Passed-166534?style=for-the-badge)](#5-what-is-built--verified)
[![Frontend Tests](https://img.shields.io/badge/Vitest-6%2F6%20Passed-166534?style=for-the-badge)](#5-what-is-built--verified)
[![GIGW 3.0](https://img.shields.io/badge/GIGW%203.0%20%7C%20WCAG%202.1%20AA-Bilingual%20EN%2F%E0%AE%A4%E0%AE%AE%E0%AE%BF%E0%AE%B4%E0%AF%8D-92400E?style=for-the-badge)](#1-what-problem-does-this-solve)

> **Statutory Mandate:** G.O.(Ms) No. 31, Artificial Intelligence, Information Technology & Digital Services (C1) Department, Government of Tamil Nadu (dated 24.11.2026) · Executing Agency: TNeGA · AI Partner: TNAIM.  
> **Live Interactive Preview:** https://kiru6006.github.io/govt-vetri-tn-aiwebapp/

---

## 1. What Problem Does This Solve? (Plain-English Overview)

Most government websites fall into two traps:
1. **Siloed Brochure Portals** — Citizens must guess which of 40+ departments owns a broken water pipeline, flooded road, or school lab, while Government Orders (G.O.s) stay trapped inside unsearchable PDFs.
2. **Colorful Vanity Dashboards** — Executives see rainbow charts and pie graphs, yet still have to ask: *"What is actually stalled right now, why are 38 villages complaining about the same tank, who owns the fix, and what decision do I make today?"*

**Vetri Tamil Nadu & Makkal Arangam** solves both by acting as an **AI-Native Problem Solver, Gap Highlighter, and Role-Aware Solution Provider**:

| Civic Failure Today | How This Platform Solves It |
|---|---|
| **Citizens guess departments** | **Life-Event Entry + Ask Vetri AI** in English, தமிழ், or Tanglish automatically maps issues to the owning project and department. |
| **50 duplicate petitions split public support** | **AI Duplicate Guard** detects similar active demands while typing and prompts citizens to **Endorse** existing petitions to cross **10,000** (Govt Consideration) or **5,00,000** (Legislative Assembly 1-Day Debate) faster. |
| **Budget spent, but citizens still unhappy** | **6-Vector Automated Gap Highlighter** flags *High Budget vs Low Citizen Rating*, *Coverage Deserts*, *Disputed/Fake Closures*, *Root-Cause Clusters*, and *Stale Data Feeds* using neutral, non-accusatory audit phrasing. |
| **Officials drown in passive charts** | **Anti-Dashboard Action Cockpit** opens with *"Changed in 24h"*, ranked 0–100 priority findings, and a structured **5-Question Investigation Dossier** (Status → Exact Gap → Evidence → Accountable Officers → AI ATR/Directive Studio). |
| **Accountability breaks on IAS/officer transfer** | **Anti-Rot Position Graph** binds SLAs and directives to the **Official Seat/Post**, not a transferred individual, with audited CUG reveal. |
| **Unverified silent closures** | Demands **cannot close without a published bilingual ATR**, and citizens can **Confirm** or **Dispute & Reopen** closures. |

---

## 2. System Design & Architecture Diagram

```mermaid
flowchart TB
    subgraph Users["11 Role-Aware Personas (Mobile-First 320px–1440px+ PWA)"]
        CIT["Citizens & Public\nGuest · OTP Citizen · e-KYC Verified"]
        OFF["Government Officials (Strictly Scoped)\nNodal Officer · District Collector · CMO/Executive\nAI Moderator · Content Admin · DPMU · Assembly 5L · Super Admin"]
    end

    subgraph Frontend["React 19 + TypeScript + Vite 6 PWA (GIGW 3.0 · EN / தமிழ்)"]
        SHELL["Dual-Workspace AppShell\nGIGW Bar · Capability Nav · RouteGuard · ScopeBanner"]
        ASK["Ask Vetri AI (/ask-ai)\nRole-Aware Default Prompts + Floating Copilot"]
        PUBUI["Public Workspaces\nGoTN Portal · Vetri TN · Makkal Arangam · KYG Depts · DPDP Rights"]
        OFFUI["Official Action Workspaces\nAction Cockpit · 5-Q Dossier · Nodal ATR · Accountability Hub · Admin Console"]
        ADAPTER["Decoupled API Layer (/src/services/api/)\nLive FastAPI Transport ⇄ GitHub Pages Offline Adapter"]
    end

    subgraph Backend["Python 3.12 FastAPI Modular Monolith (/api/v1)"]
        SEC["Policy Engine (roles.json) · Rate Limiter · Security Headers · Prod Startup Guard"]
        ROUTES["Domain Modules\nAuth/RBAC · Vetri TN · Makkal 10K/5L · Cross-Linking · Cockpit · Workflow/CMS · DPDP/Audit"]
        AIENG["AI Problem-Solver Engine\nArt.19 Bilingual Moderation · Dedup · Tanglish Normalizer\n6-Vector Gap Engine · Scoped Active-G.O. RAG · Gemini 2.0 + Deterministic Fallback"]
    end

    subgraph Storage["SQLite 3 WAL + FTS5 (Zero-Rewrite Postgres 16 + PostGIS + pgvector Ready)"]
        DB[("38 Normalized Tables\n38 TN Districts · Anti-Rot Positions · UNIQUE Signatures\nHash-Chained AuditLog · FeatureFlags · Transactional Outbox")]
        FTS[("FTS5 Bilingual EN/TA Search Indexes")]
    end

    CIT --> SHELL
    OFF --> SHELL
    SHELL --> ASK & PUBUI & OFFUI
    ASK & PUBUI & OFFUI --> ADAPTER
    ADAPTER --> SEC --> ROUTES
    ROUTES --> AIENG
    ROUTES --> DB
    AIENG --> FTS
```

---

## 3. End-to-End Problem-Solving & Accountability Flow

```mermaid
flowchart LR
    A["1. Citizen Input\n(EN / தமிழ் / Tanglish / Ask Vetri AI)"] --> B["2. AI Duplicate Guard\n& Art. 19 Moderation\n(Criticism Protected; Threats Blocked)"]
    B --> C["3. Cross-Platform Link\nTags Vetri TN Project\nInherits Owning Dept"]
    C --> D["4. Verified Signatures\n10,000 → Govt Consideration\n5,00,000 → Assembly 1-Day Debate"]
    D --> E["5. 6-Vector Gap Engine\nClusters 38 Demands → 1 Blocker\nDeterministic 0–100 Score"]
    E --> F["6. Official 5-Q Dossier\nAI Drafts Bilingual ATR\nMints Directive (DIR-2026-XXXX)"]
    F --> G["7. Verified Closure\nOfficial ATR Published\nCitizen Confirms or Disputes"]
```

---

## 4. Role-Aware Workspaces (11 Distinct Personas)

Every role in [`packages/policy/roles.json`](packages/policy/roles.json) receives its own landing route, filtered navigation, strict district/department scope, and capability-gated actions:

| Persona | Landing Route | Scope & Key Capabilities |
|---|---|---|
| **Guest (Read-Only)** | `/` | Browse GoTN/KYG, Vetri TN projects, Makkal petitions, Ask Vetri AI (public). |
| **Citizen (OTP Only)** | `/citizen/dashboard` | Submit demands/feedback, manage DPDP rights & prefs (endorsement shows *"e-KYC required"*). |
| **Verified Citizen (e-KYC)** | `/citizen/dashboard` | Full citizen actions + verified 10K / 5L petition endorsement (`UNIQUE` deduplicated). |
| **Dept Nodal Officer** | `/official/nodal` | Locked to own department; draft & publish bilingual ATRs, update directives. |
| **District Collector** | `/official/cockpit` | Locked to own district (cross-district `?district_id=` blocked `403`); issue directives, audited CUG reveal. |
| **CMO / Executive Viewer** | `/official/executive` | Statewide zero-PII aggregates, `<5` suppressed 38-district gap grid, audited CSV export, Decision Register. |
| **AI Moderator (HITL)** | `/official/moderation` | Review flagged/appealed posts under Art. 19(1)(a) guardrails; view AI drift metrics. |
| **Content Admin** | `/official/cms` | Draft-only CMS workspace (publish buttons hidden & blocked `403`). |
| **DPMU CMS Admin** | `/official/cms` | Publish bilingual content (`422` gate if Tamil missing), rollback versions, CSV bulk upload, Data Hygiene. |
| **Assembly Secretariat (5L)** | `/official/assembly` | Sees **only** formally referred `>= 5,00,000`-signature petitions (export flag-gated). |
| **Super Admin (TNeGA)** | `/official/admin` | Feature Flags, SHA-256 Hash-Chained Audit Viewer, CERT-In 6h Breach Register, Outbox Replay. |

---

## 5. What Is Built & Verified

- **Backend & AI (`backend/`):** 38 SQLite tables, all **38 Tamil Nadu districts** (bilingual EN/TA), 365-day auto-archive enforcement, live 10K/5L escalation, Ask Vetri AI (scoped Active-only G.O. RAG + prompt-injection defense + Gemini 2.0 Flash with deterministic fallback), DPDP Act 2023 + CERT-In 6h breach register, hash-chained `AuditLog` — **`pytest` 25 / 25 passed**.
- **Frontend PWA (`frontend/`):** React 19 + TS + Vite + Tailwind + GIGW 3.0 top bar (`Skip`, `A-/A/A+`, AAA High Contrast, `தமிழ்/EN`), dedicated **Ask Vetri AI** workspace with role-aware default prompts, Anti-Dashboard Action Cockpit, structured 5-Q Investigation Dossier (zero raw JSON), Accountability Hub, Capacitor mobile config, and full-fidelity GitHub Pages offline adapter — **`vitest` 6 / 6 passed**, `tsc -b && vite build` clean (`~120 kB` gzipped).
- **CI/CD & Containers:** GitHub Pages auto-deploy ([`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml)), CI test gate ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)), and Docker Compose stack ([`docker-compose.yml`](docker-compose.yml)).

---

## 6. Project Documentation (Clean 3-Document Suite)

| # | Document | What It Covers |
|---|---|---|
| **01** | [Master BRD](docs/01-BRD.md) | Unified statutory G.O.(Ms) No. 31 mandate, `F-01`..`F-12` functional rules, 11-role RBAC/ABAC, GIGW 3.0 / DPDP / Art. 19 guardrails, and configurable policy flags (`Q-003`..`Q-012`). |
| **02** | [Plan & Approach](docs/02-PLAN-AND-APPROACH.md) | HLD/LLD architecture, 38-table DB design, AI/Gap/RAG formulas, ADRs (`001`–`003`), CERT-In 6h runbook, and full phased execution plan. |
| **03** | [Implementation & Walkthrough](docs/03-IMPLEMENTATION.md) | Verification scorecard (`25/25 pytest`, `6/6 Vitest`), `F-01..F-12` traceability matrix, production swap-in boundaries, and 5-minute stakeholder demo script. |

---

## 7. Quickstart

```bash
# Option 1 — Instant Live Preview (Zero Setup)
# Open: https://kiru6006.github.io/govt-vetri-tn-aiwebapp/

# Option 2 — Local Full-Stack (FastAPI + SQLite WAL/FTS5 + React 19 Vite PWA)
cd backend && uv venv .venv && uv pip install --python .venv/bin/python -e ".[dev]"
.venv/bin/uvicorn app.main:app --reload --port 8000

# Terminal 2
cd frontend && npm install && npm run dev

# Option 3 — Docker Compose
docker compose up --build
```
