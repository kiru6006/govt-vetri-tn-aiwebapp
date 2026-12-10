# 06 — REST & SSE API Specification (FastAPI OpenAPI 3.1)

**Base URL:** `/api/v1`  
**Auth:** Bearer JWT (`Authorization: Bearer <token>`)  
**Headers:** `Accept-Language: en | ta`, `Idempotency-Key: <uuid>` (on mutating endpoints), `X-Request-Id` (returned on every response).

---

## 1. Identity, Auth, Consent & Demo Role Switcher (`/api/v1/auth`)

| Method | Endpoint | Access | Purpose & Key Contract |
|---|---|---|---|
| `POST` | `/auth/otp/request` | Public | Request Mobile OTP (returns masked mobile + simulated OTP in dev). |
| `POST` | `/auth/otp/verify` | Public | Verify OTP + record DPDP consent -> returns JWT (`CITIZEN_REGISTERED`). |
| `POST` | `/auth/ekyc/verify` | Authenticated | Tokenized Aadhaar e-KYC / TN-SSO verification -> computes salted `kyc_verified_hash`, upgrades role to `CITIZEN_VERIFIED`. Never stores raw Aadhaar. |
| `POST` | `/auth/demo-switch` | Dev/Demo Mode | Instant role switch across all 10 RBAC roles (`ANONYMOUS`, `CITIZEN_VERIFIED`, `NODAL_OFFICER`, `DEPT_ADMIN_DPMU`, `AI_MODERATOR`, `DISTRICT_COLLECTOR`, `EXECUTIVE_VIEWER`, `LA_SECRETARIAT`, `SUPER_ADMIN`). Logged in `audit_logs`. |
| `GET` | `/auth/me` | Authenticated | Returns current user profile, active `position`, scoped `district_id`/`department_id`, and permissions. |
| `POST` | `/auth/pii/reveal` | Official (ABAC) | Reveals masked CUG/citizen phone for a specific `entity_id` with mandatory `reason`; writes immutable `PII_REVEAL` audit entry. |

---

## 2. Unified GoTN / KYG Portal & Vetri Tamil Nadu (`/api/v1/vetri`)

| Method | Endpoint | Access | Purpose & Key Contract |
|---|---|---|---|
| `GET` | `/vetri/home` | Public | Unified portal data: Life-Event categories, active highlights, recent G.O.s, top active 10K/5L petitions. |
| `GET` | `/vetri/departments` | Public | All Secretariat & Line Depts (KYG consolidated) with counts of schemes, projects, and active G.O.s. |
| `GET` | `/vetri/departments/{slug}` | Public | Uniform GoTN micro-site payload: About, Schemes, e-Services, Active G.O.s, Nodal Contacts (ABAC masked), RTI info. |
| `GET` | `/vetri/schemes` | Public | Filterable by `department_id`, `life_event`, `status`, `q` (bilingual FTS5). |
| `GET` | `/vetri/projects` | Public | Filterable by `department_id`, `scheme_id`, `district_id`, `status` (`PLANNED`/`ONGOING`/`COMPLETED`/`ARCHIVED`), `q`. Enforces 365-day auto-archive guard. |
| `GET` | `/vetri/projects/{id}` | Public | Full project detail + `assets[]` + `dual_contacts` (Primary Nodal + Field Officer) + `is_archived_readonly` + rating/stance breakdown + **Unified Feedback Thread** (merged Vetri comments + linked Makkal Arangam demands + published ATRs). |
| `POST` | `/vetri/projects/{id}/feedback` | Citizen+ | Submit Support/Oppose stance, 1–5★ ratings (Overall, Quality, Timeliness, Accessibility), and comment. Passes through AI Moderation. Returns `409 ARCHIVED_READ_ONLY` if archived. |
| `GET` | `/vetri/gos` | Public | Searchable bilingual Government Orders repository (`status=ACTIVE` default). |

---

## 3. Makkal Arangam & Signature Escalation Engine (`/api/v1/makkal`)

| Method | Endpoint | Access | Purpose & Key Contract |
|---|---|---|---|
| `GET` | `/makkal/demands` | Public | List published demands/petitions; filters: `district_id`, `department_id`, `linked_project_id`, `escalation_tier`, `lifecycle_status`, `sort` (`signatures` \| `priority` \| `recent`). |
| `POST` | `/makkal/demands` | Citizen+ | Submit demand/grievance/idea (`title`, `body`, `desired_outcome`, `submission_type`, `district_id`, `linked_project_id?`, `is_pseudonymous_public`, `consent_granted`). Auto-inherits `department_id` if linked; runs AI Moderation before publishing. |
| `GET` | `/makkal/demands/{id}` | Public | Full demand detail: 4-stage citizen breadcrumb, linked Vetri TN Project card, signature milestone progress (10K / 5L), official ATRs, status timeline, and comments. |
| `POST` | `/makkal/demands/{id}/sign` | Verified Citizen | Idempotent signature (`UNIQUE(demand_id, user_id)`). Atomically updates count, runs velocity anomaly check, and triggers `TIER_1_10K_GOVT` or `TIER_2_5L_ASSEMBLY` escalation if threshold crossed. |
| `POST` | `/makkal/demands/{id}/comments` | Citizen+ | Moderated public discussion comment on a demand. |
| `POST` | `/makkal/demands/{id}/verify-atr` | Author Only | Citizen confirms `CONFIRMED` (closes demand) or `DISPUTED` (reopens demand, logs reason, triggers `FAKE_CLOSURE` gap check). |
| `POST` | `/makkal/appeals/{moderation_id}` | Author Only | Citizen appeals an AI-rejected submission -> moves to `AI_MODERATOR` queue with 7-day SLA. |

---

## 4. Cross-Platform Linking Layer (`/api/v1/linking`)

| Method | Endpoint | Access | Purpose & Key Contract |
|---|---|---|---|
| `GET` | `/linking/projects/search?q=&district_id=` | Public | Fast bilingual FTS5 autocomplete for Makkal Arangam composer to tag active (non-archived) Vetri TN projects/schemes. |
| `GET` | `/linking/projects/{id}/unified-thread` | Public | Returns merged timeline of Vetri reviews, linked Makkal demands, signatures, and official ATRs (consistent across both platforms). |
| `GET` | `/linking/notifications` | Authenticated | Citizen/Official notification bell feed (project status changes, ATR publications, 10K/5L milestones, SLA alerts). |

---

## 5. Problem-Solver, Gap Highlighter & Action Cockpit (`/api/v1/cockpit`)

| Method | Endpoint | Access | Purpose & Key Contract |
|---|---|---|---|
| `GET` | `/cockpit/attention-queue` | Official | Role-scoped (Dept / District / State) **Immediate Attention Queue** sorted by deterministic 0–100 `priority_score`, plus **"Changed in Last 24 Hours"** delta strip and Readiness counts (`READY` vs `PENDING_INPUT` vs `OVERDUE`). |
| `GET` | `/cockpit/gaps` | Official | Filterable by **8 One-Click Presets**: `all_critical`, `budget_vs_rating`, `coverage_desert`, `fake_closure`, `sla_breached`, `root_cause_clusters`, `near_10k_5l`, `data_hygiene`. |
| `GET` | `/cockpit/dossier/{entity_type}/{entity_id}` | Official | **5-Question Investigation Dossier**: (1) Verified History, (2) Exact Gap/Blocker, (3) Evidence & Citizen Impact, (4) Dual-Contact Ownership & SLA, (5) AI Recommended Actions + Active G.O. Citations. |
| `POST` | `/cockpit/gaps/{id}/annotate` | Official | Mark gap `ACKNOWLEDGED` or `SATISFACTORILY_EXPLAINED` with mandatory justification note (HITL override, audited). |
| `GET` | `/cockpit/clusters` | Official | List AI-grouped Root-Cause Blocker clusters collapsing multiple duplicate demands into single actionable blockers. |

---

## 6. Nodal Officer Workflow, ATR & Directives (`/api/v1/workflow`)

| Method | Endpoint | Access | Purpose & Key Contract |
|---|---|---|---|
| `GET` | `/workflow/inbox` | Nodal / Collector | Scoped assigned demands & directives with live SLA countdown badges (`TODAY 0d`, `1d`, `BREACHED`). |
| `PATCH` | `/workflow/demands/{id}/status` | Nodal / Senior | Validated state-machine transition (`UNDER_REVIEW`, `ADDL_INFO_REQUESTED`, `ACTION_IN_PROGRESS`, `AWAITING_SENIOR_APPROVAL`). Rejects direct jump to `CLOSED` without ATR. |
| `POST` | `/workflow/demands/{id}/atr` | Nodal / Senior | Publish official bilingual ATR (`summary_en`, `summary_ta`, `evidence_summary`, `attachment_ids`, `ai_draft_assisted`). Emits `atr.published` Outbox event and starts 14-day citizen verification window. |
| `POST` | `/workflow/directives` | Collector / Exec / Nodal | Mint official tracked directive (`DIR-YYYY-XXXX`) with `assigned_position_id`, `due_date`, `evidence_required` (7-stage closure loop). |
| `PATCH` | `/workflow/directives/{id}/stage` | Assigned / Issuer | Advance directive through the 7 stages (`OFFICIAL_ACKNOWLEDGED` -> `MILESTONE_IN_PROGRESS` -> `EVIDENCE_VERIFIED_CLOSED`). |
| `GET` | `/workflow/assembly-queue` | LA Secretariat / Exec | List petitions that crossed **5,00,000 signatures** (`TIER_2_5L_ASSEMBLY`) for 1-Day Legislative Assembly discussion scheduling. |

---

## 7. AI Services & Dual-Persona Copilot (`/api/v1/ai`)

| Method | Endpoint | Access | Purpose & Key Contract |
|---|---|---|---|
| `POST` | `/ai/similar-demands` | Citizen+ | Compose-time bilingual semantic deduplication (returns active matches with similarity ≥ 0.78 to encourage endorsing over duplicating). |
| `POST` | `/ai/normalize-voice` | Citizen+ | Accepts Tamil/English/Tanglish text transcript -> returns clean bilingual `title`, `body`, `desired_outcome`, suggested `category`, and matched `linked_project_id`. |
| `POST` | `/ai/copilot/chat` | Authenticated | **SSE streaming** dual-persona Vetri Copilot. Injects `{ current_route, active_entity_id }`; returns structured text + `findings[]` + clickable `citations[]` (Active G.O.s) + suggested `action_card`. |
| `POST` | `/ai/draft-atr/{demand_id}` | Official | Summarizes demand/cluster comments + retrieves active G.O.s -> returns neutral bilingual `AI DRAFT` ATR (never auto-published). |
| `POST` | `/ai/extract-directive` | Official | Parses review notes/thread into structured `{ title, suggested_position_id, due_date, evidence_required }` for 1-click confirmation. |
| `GET` | `/ai/moderation/queue` | AI Moderator | Lists `FLAGGED_HITL` & `APPEALED` items with confidence scores and reason codes. |
| `POST` | `/ai/moderation/{id}/decide` | AI Moderator | Approve or Reject with mandatory bilingual reason code; records override telemetry. |

---

## 8. DPMU CMS, Bulk Ingestion & Zero-PII Executive Analytics (`/api/v1/cms`, `/api/v1/analytics`)

| Method | Endpoint | Access | Purpose & Key Contract |
|---|---|---|---|
| `POST` | `/cms/projects` / `PATCH /cms/projects/{id}` | DPMU Admin | Create/update scheme/project/status (status change triggers Outbox notifications to linked citizens). |
| `POST` | `/cms/projects/bulk-csv` | DPMU Admin | CSV/Excel bulk importer fallback for departments without live APIs; returns row-level validation report. |
| `POST` | `/cms/gos/extract` | DPMU Admin | AI-assisted G.O. text/PDF-to-structured-scheme extractor (creates `DRAFT` for human approval). |
| `GET` | `/cms/data-hygiene` | DPMU / Super Admin | Lists Autonomous Data Quality Scanner exceptions (ghost vacancies, superseded G.O. links, unarchived >365d projects). |
| `GET` | `/analytics/district-gaps` | Official (Scoped) | 38-district gap & demand concentration matrix with **zero citizen PII** and **min cell-size suppression (`count < 5` masked as `<5`)**. |
| `GET` | `/analytics/sla-compliance` | Official (Scoped) | Department-wise SLA compliance %, ATR turnaround time, and reopen/dispute rates (backing action filters, not standalone vanity charts). |
