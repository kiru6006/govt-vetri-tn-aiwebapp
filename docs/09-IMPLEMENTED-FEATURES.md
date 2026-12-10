# 09 — Implemented Features & Delivery Inventory

**Repository:** `https://github.com/kiru6006/govt-vetri-tn-aiwebapp.git`  
**Live GitHub Pages Demo:** https://kiru6006.github.io/govt-vetri-tn-aiwebapp/  
**Mandate:** G.O.(Ms) No. 31 · Vetri Tamil Nadu & Makkal Arangam (People's Forum)  
**Design Posture:** Problem Solver · Gap Highlighter · AI Solution Provider (Anti-Dashboard)

---

## 1. Executive Status Summary

| Layer | Status | Verification Evidence |
|---|---|---|
| **AI SDLC Design Suite (`docs/01`–`08`)** | Done | Plan & Approach, HLD, LLD, AI Architecture, DB Design, OpenAPI Spec, UI/UX GIGW 3.0 Spec, 5-Min Demo Guide |
| **Backend (Python 3.12 + FastAPI + SQLite WAL/FTS5)** | Done | 28 normalized tables, 3 FTS5 bilingual indexes, 38 TN districts, 8 routers — **10/10 pytest passed** |
| **AI Problem-Solver & Gap Engine** | Done | Bilingual EN/TA/Tanglish moderation (Art. 19 protected), dedup, 6-vector Gap Highlighter, Active-only G.O. RAG, Gemini 2.0 Flash + deterministic fallback |
| **Frontend (React 19 + TS + Vite + Tailwind + PWA)** | Done | GIGW 3.0 bar, Dual-Workspace shell, 6 public pages, 6 official pages, Floating Copilot, GitHub Pages offline adapter — **4/4 Vitest passed**, `tsc -b && vite build` clean (`107 kB` gzipped) |
| **CI/CD, Containers & Mobile Readiness** | Done | GitHub Pages auto-deploy, CI test workflow, Docker Compose stack, Capacitor Android/iOS config |

---

## 2. Core Functional Modules Implemented

### Module A: Unified GoTN Portal & Departmental Directory (KYG Consolidation)
- **Plain-Language & Life-Event Home (`/`):** Citizens discover services by life event (`Drinking Water`, `Roads & Drainage`, `Hospitals & PHCs`, `Schools & STEM Labs`, `Revenue & e-Services`) without needing to know department silos.
- **KYG Consolidated Departments (`/departments`):** Uniform modernised department micro-site template uniting Secretariat & Line Departments with Schemes, e-Services (with statutory SLA badges), Tracked Projects, Active/Superseded Government Orders, Data Fiduciary attribution, and KYG legacy URL mapping.
- **DPMU Content Manager (`/official/cms`):** Project status lifecycle management (triggers cross-platform citizen notifications), CSV bulk project uploader (`POST /api/v1/cms/projects/bulk-csv`), and G.O. text-to-RAG indexer (`POST /api/v1/cms/gos/extract`).

### Module B: Vetri Tamil Nadu (Schemes, Projects, Assets & Citizen Evaluation)
- **4-Level Hierarchy (`Department -> Scheme -> Project -> Asset`):** Filterable by Department, District (all 38 TN districts), Status (`ONGOING`, `COMPLETED`, `ARCHIVED`), and bilingual keyword search (`/vetri`).
- **365-Day Auto-Archive Invariant (G.O.(Ms) No. 31):** Projects completed > 365 days ago (`VTN-PRJ-2024-099`) automatically enforce read-only **Archive Mode** across both API (`409 ARCHIVED_READ_ONLY`) and UI (locked banner, disabled write controls).
- **Verified Citizen Evaluation (`/vetri/:id`):** Support/Oppose/Neutral stance + 1–5★ periodic service ratings (Overall, Quality, Timeliness, Accessibility) + reasoned comments processed by bilingual AI moderation.
- **1-Click Cross-Platform Escalation:** *"Raise a Demand in Makkal Arangam"* CTA on every active project page pre-fills and links the project.

### Module C: Makkal Arangam (People's Forum & 10K / 5L Signature Engine)
- **Direct Public Demands & Grievances (`/makkal`):** Authenticated submission with mandatory `Desired Outcome`, category, district, optional **Verified-Identity Pseudonymous Public Display**, and DPDP Act 2023 consent logging.
- **Deduplicated Verified Signature Engine:** Hard database constraint `UNIQUE(demand_id, user_id)` + tokenized e-KYC / TN-SSO verification (`kyc_verified_hash` — zero raw Aadhaar stored).
- **Live Visual Milestone Escalation Tracker (`SignatureMilestoneBar`):**
  - **Tier 1 (10,000 Signatures):** Auto-upgrades to *"Taken Up for Government Consideration"*, logs immutable escalation record, activates Nodal priority SLA. *(Seeded `DEM-001` at `9,999` for 1-click live demo).*
  - **Tier 2 (5,00,000 / 5 Lakh Signatures):** Auto-upgrades to *"Escalated to Legislative Assembly Secretariat (1-Day Discussion)"* and queues into `/official/assembly`. *(Seeded `DEM-003` at `4,99,999` for 1-click live demo).*
- **4-Stage Citizen Breadcrumb & ATR Verification Loop (`/makkal/:id`):** Maps 14 internal lifecycle states to 4 clear citizen stages; citizens can **Confirm Resolution** (closes demand) or **Dispute Closure** (reopens demand + flags `FAKE_CLOSURE` gap).

### Module D: Cross-Platform Linking Layer
- **Searchable Project Index Sync:** Autocomplete Vetri TN project tag picker inside the Makkal Arangam composer (`GET /api/v1/linking/projects/search`), automatically excluding archived projects.
- **Inherited Department Ownership:** Linking a Vetri TN project automatically sets `demand.department_id` and `assigned_position_id` to the owning department's Nodal Officer.
- **Bidirectional Deep-Linking & Unified Project Thread:** Tagged Makkal Arangam demands render live project cards; every Vetri TN project page aggregates Vetri reviews + linked Makkal demands + published ATRs in one unified timeline.
- **Status-Change Citizen Notifications:** DPMU project status updates and ATR publications write deduplicated in-app alerts (`GET /api/v1/linking/notifications`) and transactional `outbox_events`.

### Module E: AI Problem-Solver, Gap Highlighter & Solution Co-Pilot
- **Pre-Publication Bilingual Moderation (EN / தமிழ் / Tanglish):**
  - **Art. 19(1)(a) Free-Speech Whitelist:** Policy/project criticism is never auto-censored.
  - Strictly bounded auto-rejection for `VIOLENT_THREAT`, `EXPLICIT_OBSCENITY`, and `HATE_SPEECH`, with mandatory reason codes and 7-day human appeal path.
  - Accidental 12-digit ID numbers auto-redacted to `[REDACTED-ID]` without blocking the citizen.
  - Borderline items route to the **AI Moderation Desk (`/official/moderation`)** for human-in-the-loop (HITL) review.
- **Compose-Time Semantic Deduplication:** Live *"Similar Active Demands Found — Endorse Instead of Splitting Signatures"* banner (`POST /api/v1/ai/similar-demands`).
- **Voice / Tanglish AI Normalizer:** Converts Romanized Tamil/Tanglish input into structured title, description, desired outcome, category, and auto-matched Vetri TN project (`POST /api/v1/ai/normalize-voice`).
- **6-Vector Automated Gap Highlighter Engine (Deterministic 0–100 Priority Formula):**
  1. `BUDGET_VS_RATING` (financial utilization exceeding physical progress + low citizen rating)
  2. `COVERAGE_DESERT` (high citizen demand in district/dept with 0 ongoing projects)
  3. `FAKE_CLOSURE` (disputed / reopened ATRs)
  4. `CHRONIC_SLA_BREACH` (overdue statutory SLAs)
  5. `ROOT_CAUSE_CLUSTER` (collapses duplicate citizen demands into 1 systemic blocker)
  6. `DATA_HYGIENE` (vacant nodal posts, active services citing superseded G.O.s)
- **Strict Neutral Audit Language Guardrail:** Strips accusatory vocabulary (`corrupt`, `scam`, `fraud`, etc.) from AI outputs in favor of objective audit phrasing.
- **Active-Only Bilingual G.O. RAG:** Retrieves and cites only `status='ACTIVE'` Government Orders (explicitly excludes superseded G.O.s like `GO-19-2021`).
- **Dual-Persona Floating Vetri AI Copilot (`Alt+K`):** Automatically switches between `Citizen Helper` and `Official Solution Co-Pilot`, injects active route/entity context, and supports **Gemini 2.0 Flash** (`AI_PROVIDER=gemini` + token budget circuit-breaker) with seamless deterministic local fallback.
- **Nodal Officer Solution Studio:** 1-click **AI Bilingual ATR Drafter** (`[AI DRAFT — OFFICER REVIEW REQUIRED]`) and **Chat-to-Directive Extractor** minting tracked `DIR-2026-XXXX` directives.

### Module F: Anti-Dashboard Official Action Cockpit & Accountability
- **Immediate Attention Queue (`/official/cockpit`):** Opens with **"Changed in Last 24 Hours"** delta strip, **Readiness Summary** (`OVERDUE`, `PENDING INPUT`, `READY`), **8 One-Click Gap Presets**, and priority-ranked gap cards — zero decorative vanity charts.
- **5-Question Investigation Dossier (`/official/dossier/:entityType/:entityId`):** Structured Q1–Q5 breakdown (*Verified Status -> Exact Gap -> Evidence -> Dual-Contact Accountability -> AI Solution Studio*).
- **Anti-Rot Position Graph & Audited PII Reveal:** Decouples `Position` from `Person` via `PositionAssignment` so IAS/officer transfers never orphan SLAs; Dual-Contact Action Teams (Primary Decision Maker + Secondary Field Officer) with ABAC-masked CUG numbers and audited reveal (`POST /api/v1/auth/pii/reveal`).
- **Zero-PII 38-District Gap Matrix:** Clickable 38-district risk grid with minimum cell-size privacy suppression (`<5`) per DPDP Act 2023.
- **Nodal Officer Inbox (`/official/nodal`) & 5L Assembly Queue (`/official/assembly`):** Hard workflow guard preventing demand closure without a published ATR; 7-stage executive directive closure loop; Legislative Assembly 1-day debate docket.

### Module G: GIGW 3.0 / WCAG 2.1 AA, Identity & RBAC
- **Mandatory GIGW 3.0 Top Utility Bar:** `Skip to Main Content`, `A- / A / A+` font scaling, `High Contrast` (WCAG AAA `#000`/`#FFF`/`#FFD700`), instant `தமிழ் / English` toggle (`Noto Sans` + `Noto Sans Tamil`), and **10-Role Demo Switcher**.
- **Responsive Mobile-First PWA:** 320px–1440px+ layouts, fixed mobile bottom nav (`< 1024px`), `vite-plugin-pwa` service worker + manifest, and `capacitor.config.ts` for Android/iOS packaging.
- **Auth & RBAC:** Mobile OTP + Tokenized Aadhaar e-KYC / TN-SSO modal, 10 RBAC roles (`ANONYMOUS` through `SUPER_ADMIN` & `LA_SECRETARIAT`), security response headers (`X-Frame-Options: DENY`, `nosniff`, `X-Request-Id`).

---

## 3. Production Integration Boundary (Ready-to-Plug Adapters)

| Capability | Current Implementation (Local / GitHub Pages) | Production GoTN Swap-In |
|---|---|---|
| **Database** | SQLite 3 (WAL + FTS5) locally; `localStorage` offline adapter on GitHub Pages | Swap `DATABASE_URL` to PostgreSQL 16 + PostGIS + `pgvector` (zero ORM rewrite) |
| **LLM / AI** | Gemini 2.0 Flash REST hook (`backend/app/ai/provider.py`) + deterministic fallback | Set `AI_PROVIDER=gemini` & `GEMINI_API_KEY` (or point to TNAIM / on-prem vLLM) |
| **Identity** | Simulated OTP (`123456`) + salted SHA-256 `kyc_verified_hash` + Demo Role Switcher | Plug UIDAI e-KYC / TN-SSO OIDC endpoints & disable `ALLOW_DEMO_ROLE_SWITCH` |
| **Notifications** | Deduplicated in-app notification feed + Transactional Outbox table | Attach TRAI DLT SMS, WhatsApp Business, and Email workers to `outbox_events` |

---

## 4. Automated Test & Build Verification

- **Backend, Role-Differentiation & AI Eval (`pytest` — 25/25 passing):**
  - `test_api.py` (5): health/home, 365-day auto-archive `409`, Art. 19 moderation + inherited dept linking, live 10K & 5L escalation + duplicate `409`, Action Cockpit + 5-Q Dossier + ATR closure guard.
  - `test_ai_regression.py` (5): EN/TA/Tanglish detection + Aadhaar `[REDACTED-ID]` masking, Art. 19 criticism whitelist vs threat rejection, neutral audit language guard, Active-only G.O. RAG + 38 TN districts + `provider_used`, DPMU CSV bulk upload + status notifications.
  - `test_phase_a_compliance.py` (5): production startup guard, feature flags RBAC + hash-chained audit, MIME/size/quarantine upload, DPDP + CERT-In 6h breach + Non-Aadhaar verify, strict submission state machine `409`.
  - `test_phase_b.py` (3): role-scoped Executive Analytics + audited CSV export, CMS bilingual publish gate (`422`) + rollback, citizen dashboard + SLA honesty (`Q-003`) + flag-gated Assembly export (`403`).
  - `test_phase_c.py` (2): Cross-Department Blocker evidence-gated closure (`409`), Decision Register + Data Sources + Field Verification + 8-Dim Project Health + Executive Brief.
  - `test_phase_d_eval_and_load.py` (1): Labelled bilingual moderation eval (`>=95%` precision/recall, `0%` criticism false-positives, `<50ms` p95).
  - `test_role_differentiation.py` (4): Collector/Nodal query-param scope-bypass denial (`403`), `CONTENT_ADMIN` vs `DEPT_ADMIN_DPMU` & `LA_SECRETARIAT` isolation, scoped Copilot provenance + prompt-injection sanitization, strict Directive state machine (`409`).
- **Frontend (`vitest` — 6/6 passing):**
  - `offlineAdapter.test.ts` (4) + `policy.test.ts` (2): 38 TN districts, 1-year Archive guard, live 10K/5L escalation + dedup, role-aware landing routes & least-privilege capability checks.
- **Production Bundle (`tsc -b && vite build`):** Zero TypeScript errors, zero chunk warnings, vendor-split (`react`, `query`, `i18n`, main `119.51 kB` gzipped), PWA `sw.js` + `manifest.webmanifest` generated.
