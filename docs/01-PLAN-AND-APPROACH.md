# 01 — Combined Implementation Plan & Approach (AI SDLC)

**Project:** Vetri Tamil Nadu & Makkal Arangam (People's Forum)  
**Authorising Mandate:** G.O.(Ms) No. 31, AI, IT & Digital Services (C1) Dept, GoTN (24.11.2026)  
**Stack:** React 19 (TypeScript + Vite + Tailwind + shadcn/ui) · Python 3.12 (FastAPI) · SQLite 3 (WAL + FTS5 + Vector) · Provider-Agnostic AI/LLM Layer  
**Design Posture:** Problem Solver · Gap Highlighter · AI Solution Provider (Anti-Dashboard)

---

## 1. Multi-Expert Synthesis & Mandate Reconciliation

All four source BRDs (`vetri-tn-brd01.md`, `Vetri_TN_Platform_BRD_Claude.md`, `vetri_tamil_nadu_makkal_arangam_brd.md`, `Vetri_Tamil_Nadu_Makkal_Arangam_BRD.docx`) were audited across six expert lenses:
1. **GovTech / IAS Policy Specialist:** Statutory compliance with G.O.(Ms) No. 31, Mudhalvarin Mugavari / DeG / TNeGA / TNAIM / LA Secretariat boundaries, Art. 19(1)(a) free-speech protection, DPDP Act 2023.
2. **Principal Full-Stack Architect:** API-first decoupled modular monolith, cross-platform linking layer, burst-resilient signature engine, PWA-to-mobile (Capacitor / React Native) portability.
3. **AI / ML / NLP Architect:** Bilingual Tamil + English + Tanglish moderation, semantic deduplication/clustering, deterministic gap detection, bilingual Hybrid RAG over G.O.s, human-in-the-loop (HITL) co-pilot with strict neutrality guardrails.
4. **UI/UX & GIGW 3.0 Accessibility Architect:** Anti-dashboard action cockpits, 5-question investigation dossiers, dual-workspace partitioning, WCAG 2.1/2.2 AA & GIGW 3.0 compliance across 320px–1440px+.
5. **Database & Security Architect:** SQLite 3 (WAL/FTS5) with Postgres+PostGIS+pgvector migration parity, anti-rot `Position/Person/Assignment` model, tokenized e-KYC, ABAC PII masking, CERT-In 6-hour incident readiness.
6. **QA / DevOps / AI SDLC Lead:** Spec-driven development, automated AI regression suites (Tamil/English), deterministic offline fallback mode, UAT traceability.

### 1.1 Cross-BRD Conflict Resolution & Decisions

| Topic | Divergence Across BRDs | Unified Engineering Decision |
|---|---|---|
| **Frontend Framework** | `Claude` notes Angular+ag-grid; `MD` notes React/Next.js; Master Prompt notes React 18/Vite; Global Standard = React 19 + shadcn/ui | **React 19 + TypeScript + Vite + Tailwind CSS + shadcn/ui + Zustand + TanStack Query + React Router v6 + `vite-plugin-pwa`**. Clean `/src/services/api/` layer supports both live FastAPI and offline demo adapter. |
| **Backend & Database** | `MD` suggests FastAPI/NestJS + Postgres/PostGIS + Redis; User specifies **Python FastAPI + SQLite** for AI SDLC | **Python 3.12 + FastAPI + SQLAlchemy 2.0 + SQLite 3 (WAL, FTS5, JSON1, vector BLOB/sqlite-vec)**. All queries use standard SQLAlchemy + repository pattern for drop-in PostgreSQL 16 + PostGIS + `pgvector` upgrade in GoTN production. |
| **Hierarchy Model** | `DOCX` requires `Dept -> Scheme -> Project -> Asset`; `brd01` lists flat entities | Implement full 4-level hierarchy (`Department -> Scheme -> Project -> Asset`) with optional asset roll-ups and strict single owning department (plus co-owner tagging for multi-dept issues). |
| **Availability & Latency** | `DOCX`: 99.5%, <3s 4G; `Claude`: 99.9% (99.95% petitions), ≤2s p95 | Design to stricter target: **p95 ≤ 2s** (≤ 3s analytics via materialized summary tables), **async queue/batch signature ingestion** for 5L/72h campaign bursts. |
| **Submission Statuses** | `brd01`: 14 states; `DOCX`: 7 stages | Store granular **14-state machine** internally; render clean **4-stage citizen breadcrumb** (`Submitted -> In Review -> Action Taken -> Closed/Verified`) on public views. |
| **Anonymous Reporting** | G.O. discourages anonymity; whistleblowing needs safety | Enforce **Verified-Identity Pseudonymous Display**: mandatory e-KYC/TN-SSO/OTP verification internally; optional public alias flag for corruption/safety reports (PII visible only to authorized Vigilance/Senior roles with audit log). |

### 1.2 Mitigating the 12 G.O.(Ms) No. 31 Policy & Operational Defects

| # | Defect Identified in BRD Audit | Built-In Architectural Mitigation |
|---|---|---|
| 1 | **₹7.72L CapEx gap & uncapped FY27–28 OpEx (AI tokens, SMS/WhatsApp)** | Configurable **Budget Circuit-Breakers** (70%/90%/100% alert thresholds), deterministic local NLP fallback when LLM quota caps hit, notification deduplication (1 alert/status change/citizen). |
| 2 | **Unfunded Line Dept APIs (cold-start data starvation)** | Built-in **DPMU CSV/Excel Bulk Importer** + **AI G.O. PDF-to-Structured-Scheme Extractor** so lagging departments onboard on Day 1 without custom API engineering. |
| 3 | **Undefined SLA days, petition validity window, 10K Govt response deadline** | Externalized into `sla_configurations` & `platform_policies` tables (defaulting to configurable 7d/15d/30d SLAs, 90-day petition window, 30-day Govt response deadline) — zero hardcoded policy numbers. |
| 4 | **Art. 19(1)(a) free-speech risk in AI moderation** | Auto-reject strictly bounded to **threats, obscenity, hate speech**. Criticism of schemes/officials is **explicitly whitelisted**; mandatory reason code + 7-day human appeal workflow. |
| 5 | **Multi-SIM / bot signature fraud on 10K / 5L petitions** | Unique DB constraint `UNIQUE(demand_id, user_id)` + tokenized `kyc_verified_hash` (Aadhaar VID/e-KYC or TN-SSO) + velocity/IP/device anomaly detector flagging burst clusters for audit. |
| 6 | **Split DPDP Act 2023 Data Fiduciary ownership** | Per-entity `data_fiduciary` metadata (`Mudhalvarin Mugavari`, `DeG`, `Line Dept`), explicit versioned consent ledger, automated PII masking, and Data Principal correction/erasure endpoints. |
| 7 | **100-day Phase I timeline compression** | Split into **Phase 0 (Design Freeze — current)**, **Phase 1A (Core Schema, Auth, GIGW Shell, GoTN/Vetri Directory)**, **Phase 1B (Makkal Arangam, Linking, AI Pipeline)**, **Phase 2 (Gap Engine, Co-Pilot, 5L Assembly Workflow)**. |
| 8 | **KYG legacy URL & content migration undefined** | Canonical slug + `legacy_url_redirects` table + unified KYG viewer component so legacy department links resolve seamlessly. |
| 9 | **1-project-1-dept rule breaks on cross-dept problems** | Preserve strict `primary_department_id` (legal SLA owner) while adding `co_owner_department_ids` + sub-tasks so multi-department bottlenecks (e.g., Highways + Forest + Revenue) are tracked without finger-pointing. |
| 10 | **Officer transfer directory rot** | Adopt `Position` / `Person` / `PositionAssignment` decoupling so Nodal Officer SLAs bind to the **Seat/Post**, not a transferred individual. |
| 11 | **Fake/premature grievance closures** | Hard gate: `Closed` state **requires a published ATR**; citizen gets a 14-day verification window to mark `Resolved` or `Dispute Closure` (auto-reopens + flags gap). |
| 12 | **No autonomous policy/legal AI decisions** | All AI outputs (ATR drafts, priority briefings, directives, root-cause tags) carry `ai_generated=true`, confidence score, evidence citations, and require explicit human confirmation before publication. |

---

## 2. Qualifying Ideas Adopted from Reference Repositories

Every pattern below is battle-tested across the four reference repositories and adapted specifically to turn Vetri TN & Makkal Arangam into a **problem solver and gap highlighter**:

| Reference Repo | Proven Pattern Extracted | Exact Adaptation in Vetri TN & Makkal Arangam |
|---|---|---|
| **`govt-highways-agent` (TN-HDOS)** | • Deterministic 0–100 Priority Formula<br>• 5-Field Priority Briefing (`why`, `impact`, `action`, `evidence`, `confidence ≥ 90%`)<br>• Strict Neutral Audit Language (no "corrupt/scam")<br>• 5-Question Investigation Dossier<br>• 8 One-Click Executive Gap Presets<br>• Chat-to-Directive Extraction (`DIR-YYYY-XXXX`)<br>• `HistoricalOrganisationMapping` & `DataQualityMappingException` | Powers the **Gap Highlighter Engine** & **Official Investigation Dossier**. Ranks every stalled scheme, breached SLA, and surging petition mathematically; turns Nodal Officer review notes into tracked directives; prevents accusatory AI hallucinations. |
| **`vetri-tvk-legal-agent`** | • Anti-Dashboard **Preparation Cockpit** (Green `READY` vs pulsing Yellow `PENDING INPUT`)<br>• **"What Changed in Last 24h"** + Immediate Attention Queue<br>• Proximity Urgency Badges (`TODAY 0d`, `1d`, `3–4d`)<br>• **Dual-Contact Action Team** (Primary Decision Maker + Secondary Field Officer)<br>• Floating Dual-Persona **Vetri Copilot** | Replaces passive KPI dashboards for Collectors, Secretaries, and Nodal Officers. Every gap/petition card shows *what input is missing from whom*, SLA countdown urgency, and 1-click contact/escalation to both Decision Maker and Field Officer. |
| **`tngov-2point0`** | • Public vs Official `AppShell` Partitioning<br>• Life-Event Citizen Service Discovery<br>• Decoupled `Position / Person / PositionAssignment`<br>• Bilingual Hybrid RAG (`Status: Active` filter, mandatory G.O. citation, `<0.72` keyword fallback)<br>• **Autonomous Data Quality & Conflict Scanner** | Separates Citizen (Makkal Arangam + Vetri TN Public) from Official (Vetri TN Action Cockpit + DPMU CMS) while sharing one DB. Stops IAS/officer transfer rot; flags stale postings, superseded G.O. citations, and orphan schemes automatically. |
| **`vetri-tncm-aios`** | • **7-Stage Executive Action Lifecycle** (`Issue -> Evidence -> Authority -> Direction -> Ack -> Milestone -> Verified Closure`)<br>• **AI Root-Cause Grouping** (collapses 30 alerts into 1 blocker)<br>• Mounted LangGraph Tool-Calling Agent (no dead regex stubs)<br>• ABAC PII Masking + `/api/audit/reveal`<br>• 10-Viewport Responsive Audit (320px–1920px) | Drives end-to-end closure of 10K/5L petitions and systemic gaps. Groups duplicate citizen grievances into single root-cause blockers so officials fix the underlying cause rather than closing 50 tickets one by one. |

---

## 3. The 6 "Problem Solver & Gap Highlighter" Capabilities (Beyond Standard BRD)

1. **Pre-Submission Semantic Deduplication & Signature Consolidation:** When a citizen types or speaks a demand in Tamil, English, or Tanglish, AI searches active Makkal Arangam petitions (`FTS5 + vector cosine`). If a ≥0.78 match exists in the same district/project, the UI prompts: *"342 citizens already raised this exact issue — Endorse to push toward 10,000 signatures instead of splitting support."*
2. **Automated 6-Vector Governance Gap Highlighter:** Continuous background analyzer flags six objective gaps with evidence:
   - **Budget-vs-Satisfaction Gap:** High-sanctioned-cost scheme/project with <2.5★ citizen rating or >60% oppose stance.
   - **Coverage / Desert Gap:** District/Taluk with high grievance density in a category (e.g., drinking water) but zero ongoing projects in that category.
   - **Fake-Closure / Reopen Gap:** Projects/petitions repeatedly marked `Closed` with ATRs that citizens dispute or re-file within 30 days.
   - **Chronic SLA-Breach Gap:** Departments or positions exceeding SLA breach thresholds (>15% overdue).
   - **Root-Cause Cluster Gap:** ≥10 independent Makkal Arangam demands pointing to one stalled clearance, contractor, or asset.
   - **Data Hygiene & Stale-GO Gap:** Active schemes referencing superseded G.O.s, missing Nodal Officers, or projects >365 days post-completion not yet archived.
3. **5-Question Investigation Dossier (On Every Project, Petition & Gap):** Replaces chart clutter with five concrete answers: *(1) What is the verified status & history? (2) What is the exact gap/blocker? (3) What is the evidence & citizen impact? (4) Who owns the fix (Decision Maker + Field Officer) & by when? (5) What AI-recommended action/directive resolves it?*
4. **Nodal Officer & Collector AI Solution Co-Pilot:** Summarizes thousands of bilingual citizen comments into top 5 actionable root causes, retrieves relevant active G.O.s via RAG, drafts a neutral bilingual ATR + action checklist, and converts confirmed next steps into official directives (`DIR-YYYY-XXXX`).
5. **Bilingual Voice & Tanglish Citizen Intake:** Citizens can speak in Tamil/English (Web Speech API / Whisper-compatible endpoint) or type Tanglish (*"enga oorla road romba mosama irukku"*) — AI normalizes, translates to clean bilingual Tamil + English, auto-tags the relevant Vetri TN project, and suggests the owning department.
6. **Verified Closure & Citizen Trust Loop:** No official can silently close a demand. Closure requires an uploaded ATR + evidence; citizens receive notification and can confirm resolution or trigger an audited dispute.

---

## 4. Phased AI SDLC Execution Plan

### Phase 0: Architecture, Spec & Design Freeze *(Current — Awaiting Approval)*
- Deliver all 7 AI SDLC markdown specs (`README.md` + `docs/01`..`07`) in `govt-vetri-tn-aiwebapp`.
- Confirm stack, schema, AI provider strategy (live LLM key + deterministic local fallback), and anti-dashboard UX wireframes.
- **Exit Gate:** Explicit user approval of this Plan & Approach.

### Phase 1: Foundation, Database, Auth & GIGW 3.0 Shell *(Sprint 1)*
- **Backend (FastAPI + SQLite):** Project scaffold, SQLite WAL/FTS5 initialization, Alembic/SQL migrations for all 28 tables, idempotent realistic Tamil Nadu seed data (38 districts, 12 departments, 25 schemes/projects including >1yr completed auto-archive samples, 20 petitions spanning near-10K and near-5L, realistic positions/officials, G.O. documents).
- **Auth & RBAC:** Tokenized Aadhaar e-KYC / Mobile OTP / TN-SSO mock-ready endpoints, JWT sessions, 10-role RBAC + ABAC PII masking, Demo Role Switcher for rapid testing.
- **Frontend (React 19 + TS + Vite + Tailwind + shadcn/ui):** GIGW 3.0 top utility strip (`Skip`, `A-/A/A+`, High-Contrast, `தமிழ்/English`), Dual-Workspace `AppShell` (Public Citizen + Official Action Cockpit), `i18next` bilingual bundle, mobile bottom nav + PWA manifest.
- **Exit Gate:** App boots cleanly locally (`uvicorn` + `vite`), passes WCAG/GIGW keyboard & contrast checks, role switcher works across all 10 roles.

### Phase 2: Core Dual-Platform Workflows & Cross-Platform Linking *(Sprint 2)*
- **Unified GoTN / KYG Portal & Vetri TN Directory:** Life-Event citizen discovery, `Dept -> Scheme -> Project -> Asset` explorer, 365-day auto-archive enforcement (read-only Archive Mode), scheme Support/Oppose + 1–5★ periodic service ratings, 1-click **"Raise Demand in Makkal Arangam"** CTA.
- **Makkal Arangam & Signature Engine:** Demand submission (with `Desired Outcome`, geo-tag, attachments, consent), deduplicated signature engine (`UNIQUE(demand_id, user_id)`), live visual milestone tracker (**10,000 -> Govt Consideration**, **5,00,000 -> Legislative Assembly 1-Day Discussion**).
- **Cross-Platform Linking Layer:** Autocomplete Vetri TN project tag picker in Makkal Arangam composer, bidirectional live cards, Unified Project Feedback Thread aggregated on both views, inherited `department_id` routing, Outbox event relay for status-change notifications.
- **Exit Gate:** End-to-end test: Citizen tags Vetri TN project in Makkal Arangam -> inherits dept -> appears on Vetri TN project thread -> reaches 10K -> escalates -> status change notifies citizen.

### Phase 3: AI Problem-Solver, Moderation, Gap Highlighter & Solution Co-Pilot *(Sprint 3)*
- **AI Moderation & Appeal Pipeline:** Bilingual Tamil/English/Tanglish pre-publication filter (profanity/toxicity/threats only; political/policy criticism protected), HITL Moderator Review Queue with reason codes & citizen appeal flow.
- **Semantic Deduplication & Root-Cause Clustering:** Live "Similar Active Demands" banner during compose; automated clustering of grievances into single systemic blockers.
- **6-Vector Gap Highlighter Engine:** Deterministic 0–100 priority scorer + 8 One-Click Executive Gap Presets + 5-Question Investigation Dossier.
- **Bilingual Hybrid RAG & Nodal Officer Co-Pilot:** FTS5 + vector cosine search over G.O.s/schemes, dual-persona floating **Vetri Copilot** (Citizen Helper vs Official Solution Co-Pilot), AI ATR drafter, Chat-to-Directive extraction (`DIR-YYYY-XXXX`), Autonomous Data Hygiene Scanner.
- **Exit Gate:** AI regression test suite (Tamil/English/Tanglish) passes ≥95% precision on moderation guardrails; Gap Highlighter accurately flags seeded anomalies; Co-Pilot produces cited bilingual ATR drafts.

### Phase 4: Official Workspaces, DPMU CMS, Executive Readiness & Verification *(Sprint 4)*
- **Nodal Officer & Collector Action Cockpit:** "Changed in Last 24h" triage, Readiness states (`READY` vs `PENDING INPUT`), SLA countdowns & auto-escalation ladder (`Nodal -> HoD -> Secretary -> CMO`), ATR publication & citizen verification loop, Dual-Contact Action Team modal.
- **DPMU CMS & Bulk Ingestion:** `Draft -> Review -> Published -> Archived` content workflow, CSV/Excel bulk uploader, AI G.O. PDF-to-Scheme extractor, KYG unified viewer.
- **Executive & Assembly Secretariat Views:** Scoped zero-PII views (CMO, CS, Secretary, HoD, Collector, LA Secretariat 5L queue), Tamil Nadu 38-district gap heatmap (with min cell-size privacy suppression), SLA & ATR compliance views.
- **Verification & Hardening:** Pytest API + state-machine tests, Vitest + Playwright 4-breakpoint responsive & a11y audit (320px/768px/1024px/1440px), security header & PII audit, offline demo build check.
- **Exit Gate:** All 20 UAT scenarios pass; zero console/TS/lint errors; complete walkthrough ready for GoTN / TNeGA stakeholder review.

---

## 5. Key Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| **LLM API unavailability / token cost spike** | High | High | Provider-agnostic adapter with automatic fallback to local deterministic NLP (Tamil/English lexicons + TF-IDF/FTS5 + rule-based scorer) and budget circuit-breakers. |
| **SQLite write contention under burst signatures** | Medium | High | SQLite WAL mode + `busy_timeout=5000` + batched async write queue in FastAPI; clean repository interface ready for PostgreSQL 16 + Redis in production. |
| **AI false-positive censorship of valid citizen criticism** | Medium | Critical | Strict Art. 19(1)(a) prompt & rule boundaries; low-confidence items route to human HITL queue; every rejection has reason code + 7-day appeal. |
| **Scope creep back into a "colorful dashboard"** | Medium | High | Strict UI Review Gate (see `07-UI-UX-DESIGN.md`): no chart without an attached action/filter; every official landing view leads with Action Queue & Gap Dossier. |
| **Bilingual Tamil rendering / font clipping on mobile** | Medium | Medium | Noto Sans Tamil font metrics tested at 320px with `A+` (125%) font scale; zero fixed-height text containers. |

---

## 6. Approval Checklist (Required Before Sprint 1)

- [ ] **Architecture:** Approve React 19 + TypeScript + Vite + Tailwind + shadcn/ui + Python FastAPI + SQLite 3 (Postgres-ready).
- [ ] **Anti-Dashboard UX:** Approve Action Cockpit + 5-Question Investigation Dossier + 8 Preset Gap Views + Dual-Workspace `AppShell`.
- [ ] **AI Scope:** Approve provider-agnostic LLM + local deterministic fallback, Art. 19 moderation guardrails, 6-Vector Gap Highlighter, and HITL Nodal Officer Co-Pilot.
- [ ] **Data & Policy Defaults:** Approve configurable SLA defaults (7d/15d/30d), 365-day auto-archive, 10K/5L signature thresholds, and Verified-Identity Pseudonymous option.
