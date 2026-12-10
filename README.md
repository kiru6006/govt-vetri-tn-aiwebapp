# Vetri Tamil Nadu & Makkal Arangam — AI-Native Civic Problem-Solver Platform

> **Statutory Basis:** G.O.(Ms) No. 31, Artificial Intelligence, Information Technology & Digital Services (C1) Department, Government of Tamil Nadu (dated 24.11.2026) | Vision Document Directives `11-10-B-2 (417)` & `10-10-B-1 (416)` | Executing Agency: TNeGA | AI Partner: TNAIM.
>
> **Status:** `IMPLEMENTED, TESTED & PUBLISHED TO GITHUB PAGES`  
> **Live Demo (GitHub Pages):** https://kiru6006.github.io/govt-vetri-tn-aiwebapp/

---

## 1. Core Design Thesis: NOT Another Colorful Dashboard

Traditional government portals fail in two ways:
1. **Passive Brochure Portals** — siloed department websites where citizens must guess which department owns a road, school, or water pipeline, and PDFs are unsearchable.
2. **Vanity Colorful Dashboards** — rows of KPI tiles, pie charts, and rainbow gauges that look impressive in a review meeting but force a Chief Secretary, District Collector, or Nodal Officer to ask: *"So what is actually broken, who is responsible, what is blocking it, and what action do I take right now?"*

**Vetri Tamil Nadu & Makkal Arangam** is engineered as an **AI-Native Problem Solver, Gap Highlighter, and Solution Provider**:

| Dimension | Traditional Govt Dashboard | Vetri TN & Makkal Arangam (This Platform) |
|---|---|---|
| **First Screen for Officials** | 12 colorful KPI cards & donut charts | **"Immediate Attention & Gap Queue"** — ranked by deterministic 0–100 severity/SLA/exposure score, showing what changed in the last 24h and what decision is needed now. |
| **Citizen Complaints** | 50 separate duplicate tickets flooding a clerk | **AI Root-Cause Clustering** — collapses 38 water petitions in one block into 1 systemic blocker (*"TWAD pipeline stalled — Forest NOC pending 42d"*) and prompts citizens to endorse existing demands to cross 10K/5L thresholds faster. |
| **Scheme & Project Monitoring** | Green/Yellow/Red progress bars | **Automated Gap Highlighter** — surfaces *High Budget vs Negative Citizen Rating*, *High Grievance Density vs Zero Active Projects*, *Reopened "Fake Closures"*, and *Chronic SLA Breaches* with objective, non-accusatory evidence. |
| **Official Response (ATR)** | Blank text box; slow bureaucratic replies | **AI Solution Co-Pilot (HITL)** — summarizes 10,000-signature threads, retrieves active G.O.s via bilingual RAG, drafts structured bilingual (Tamil/English) ATRs, and converts review discussions into tracked directives (`DIR-YYYY-XXXX`). |
| **Citizen Discovery** | Navigate 40+ Secretariat/Line Dept menus | **Life-Event & Plain-Language Entry** — bilingual (Tamil, English, Tanglish + Voice) discovery with 1-click "Raise Demand in Makkal Arangam" pre-linked to owning project & department. |
| **Accountability** | Broken links when IAS/field officers transfer | **Anti-Rot Position Graph** — decouples `Position` from `Person` + dual-contact cards (Decision Maker + Field Officer) so accountability never drops on transfer. |

---

## 2. Target Tech Stack (AI SDLC — Local-First, Production-Migratable)

- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS + shadcn/ui + React Router v6 + Zustand + TanStack Query + `i18next` (`en` / `ta` with Noto Sans & Noto Sans Tamil) + `vite-plugin-pwa` (mobile-first, Capacitor / React Native ready).
- **Backend:** Python 3.12 + FastAPI + SQLAlchemy 2.0 + Pydantic v2 + Uvicorn (modular monolith, API-first, OpenAPI 3.1).
- **Database:** SQLite 3 (WAL mode, FTS5 bilingual full-text search, JSON1, vector cosine similarity + Transactional Outbox) engineered for zero-rewrite migration to PostgreSQL 16 + PostGIS + `pgvector`.
- **AI Layer:** Provider-agnostic TNAIM / LLM Adapter (Gemini / OpenAI / Ollama / Local Deterministic Fallback) with LangGraph-style tool-calling orchestration, bilingual Tamil/English/Tanglish NLP moderation, hybrid RAG, and deterministic 0–100 priority/gap scoring.

---

## 3. AI SDLC Documentation Suite

All engineering, policy, AI, database, API, and UI/UX specifications are authored from a full cross-disciplinary perspective (Principal Full-Stack Architect, AI/ML Architect, GovTech/IAS Policy Specialist, GIGW 3.0 UI/UX Architect, Security/DB Architect, QA/DevOps Lead):

| # | Document | Scope & Key Contents |
|---|---|---|
| **01** | [Plan & Approach](docs/01-PLAN-AND-APPROACH.md) | Cross-BRD synthesis (all 4 BRDs reconciled), 12 G.O. defect mitigations, 7 systemic gap solutions, reference-repo adoption matrix (`vetri-tncm-aios`, `tngov-2point0`, `govt-highways-agent`, `vetri-tvk-legal-agent`), phased AI SDLC roadmap, risk register, and approval gates. |
| **02** | [High-Level Design (HLD)](docs/02-HIGH-LEVEL-DESIGN.md) | System context, dual-platform interoperable architecture (Vetri TN + Makkal Arangam + GoTN/KYG consolidation), modular monolith topology, cross-platform linking & outbox bus, security/GIGW 3.0/DPDP/CERT-In architecture, PWA-to-Mobile path. |
| **03** | [Low-Level Design (LLD)](docs/03-LOW-LEVEL-DESIGN.md) | Exact React & FastAPI folder structures, state machines (14-state submission lifecycle, 7-stage executive closure loop, 365-day auto-archive, 10K/5L escalation), deterministic 0–100 gap & priority formulas, 10-role RBAC/ABAC matrix, store & service contracts. |
| **04** | [AI Architecture](docs/04-AI-ARCHITECTURE.md) | Pre-publication Tamil/English/Tanglish moderation with Art. 19(1)(a) guardrails, semantic deduplication & clustering, 6 automated Gap Highlighters, Nodal Officer AI Co-Pilot (ATR drafting, 5-field briefings, chat-to-directive), bilingual Hybrid RAG over G.O.s, Data Hygiene Scanner, cost circuit-breakers. |
| **05** | [Database Design](docs/05-DATABASE-DESIGN.md) | Complete SQLite DDL (28 tables), PRAGMAs, anti-rot `Position/Person/Assignment` schema, `Dept -> Scheme -> Project -> Asset` hierarchy, deduplicated `Signature` engine, FTS5 bilingual indexes, vector storage, outbox & immutable audit logs, Postgres migration plan. |
| **06** | [API Specification](docs/06-API-SPECIFICATION.md) | Versioned `/api/v1/*` REST + SSE endpoints for Auth/e-KYC/Role Switcher, Vetri TN Directory, Makkal Arangam Petitions & 10K/5L Signatures, Cross-Platform Linking, Gap Dossiers, Nodal Officer ATR/Directives, AI Copilot, DPMU CMS + CSV/PDF ingestion, Zero-PII Executive Analytics. |
| **07** | [UI/UX & GIGW 3.0 Design](docs/07-UI-UX-DESIGN.md) | Anti-Dashboard visual & interaction specification, Dual-Workspace `AppShell`, GIGW 3.0 utility bar, WCAG 2.1/2.2 AA compliance, color/typography tokens, 4-breakpoint responsive wireframes, 5-Question Investigation Dossier, Readiness Cockpits, 8 Preset Gap Filters, Bilingual/Voice UX. |
| **08** | [Stakeholder Demo Guide](docs/08-DEMO-WALKTHROUGH.md) | 5-minute walkthrough script covering GIGW 3.0, Archive Mode, Tanglish AI, live 10K/5L escalations, Anti-Dashboard Cockpit, 5-Q Dossier, and Assembly 5L queue. |
| **09** | [Implemented Features](docs/09-IMPLEMENTED-FEATURES.md) | Complete inventory of implemented modules, AI problem-solver capabilities, production swap-in boundaries, and test/build verification results. |
| **10** | [Phased Gap Implementation Plan](docs/10-GAP-IMPLEMENTATION-PLAN.md) | 4-phase closure plan reconciling `Vetri_TN_Antigravity_BRD_FINAL.md`, Expert Design, and Next Build Prompt. |
| **11** | [ADRs, CERT-In Runbook & Traceability](docs/11-ADR-AND-GOVERNANCE.md) | ADR-001..003, CERT-In 6-hour incident runbook, DPDP Fiduciary Matrix, and full `F-01`..`F-12` Requirement Traceability Matrix. |

---

## 4. Source BRD Artifacts

- [`docs/vetri-tn-brd01.md`](docs/vetri-tn-brd01.md) — Enterprise functional spec (10 categories, 10 roles, 80 screens, 25 entities, 20 UAT cases)
- [`docs/Vetri_TN_Platform_BRD_Claude.md`](docs/Vetri_TN_Platform_BRD_Claude.md) — Critical risk audit, 12 G.O. defects, event-bus/outbox, DPDP/Art. 19/CERT-In guardrails
- [`docs/vetri_tamil_nadu_makkal_arangam_brd.md`](docs/vetri_tamil_nadu_makkal_arangam_brd.md) — Engineering blueprint, IFHRMS heads, responsive specs, CSV fallback

---

## 5. Run Locally or via Docker

```bash
# Option A: Local Dev (FastAPI + SQLite WAL/FTS5 + React 19 Vite PWA)
cd backend && uv venv .venv && uv pip install --python .venv/bin/python -e ".[dev]"
.venv/bin/uvicorn app.main:app --reload --port 8000

# Terminal 2
cd frontend && npm install && npm run dev

# Option B: Docker Compose
docker compose up --build
```
