# 03 — Low-Level Design (LLD)

**Scope:** Exact repository folder layout, domain state machines, deterministic priority & gap algorithms, 10-role RBAC/ABAC matrix, Outbox relay mechanics, and frontend state/service contracts.

---

## 1. Repository & Codebase Structure

```text
govt-vetri-tn-aiwebapp/
├── README.md
├── docs/                                # AI SDLC Design Suite (01..07)
├── backend/                             # Python 3.12 + FastAPI + SQLite
│   ├── pyproject.toml
│   ├── app/
│   │   ├── main.py                      # FastAPI app, lifespan (migrations, idempotent seeders, schedulers)
│   │   ├── core/
│   │   │   ├── config.py                # Pydantic Settings (DB URL, AI provider, budget caps, policy defaults)
│   │   │   ├── database.py              # SQLAlchemy engine, SQLite WAL/FK/FTS5 pragmas, session dependency
│   │   │   ├── security.py              # JWT, password/OTP hashing, salted kyc_verified_hash, ABAC masking
│   │   │   └── middleware.py            # Security headers, request-id, rate limiting, audit trail
│   │   ├── models/                      # SQLAlchemy ORM models (28 tables across 6 files)
│   │   │   ├── identity.py              # User, Position, Person, PositionAssignment, ConsentLog, HistoricalMapping
│   │   │   ├── vetri.py                 # Department, District, Scheme, Project, Asset, Service, GODocument
│   │   │   ├── makkal.py                # DemandOrPetition, Signature, FeedbackOrComment, Attachment
│   │   │   ├── workflow.py              # SubmissionStatusHistory, ActionTakenReport, Directive, SLAConfig, Escalation
│   │   │   ├── intelligence.py          # ModerationResult, GapFinding, RootCauseCluster, DataQualityException, DocumentChunk
│   │   │   └── system.py                # OutboxEvent, Notification, AuditLog, ContentPage, PlatformPolicy
│   │   ├── schemas/                     # Pydantic v2 Request/Response DTOs (strictly typed)
│   │   ├── repositories/                # DB access + SearchRepository (FTS5) + VectorRepository
│   │   ├── services/
│   │   │   ├── auth_service.py          # OTP, tokenized e-KYC, TN-SSO, demo role switcher
│   │   │   ├── vetri_service.py         # Directory, 365-day auto-archive, ratings, unified thread
│   │   │   ├── makkal_service.py        # Petitions, deduplicated signatures, 10K/5L escalation
│   │   │   ├── linking_service.py       # Cross-platform project sync, inherited dept routing
│   │   │   ├── workflow_service.py      # 14-state transitions, 7-stage directives, SLA escalation, ATR
│   │   │   ├── gap_engine.py            # Deterministic 0-100 scoring, 6-vector gap highlighter, 5-Q dossier builder
│   │   │   ├── cms_service.py           # DPMU workflow, CSV bulk importer, GO PDF extractor
│   │   │   └── outbox_worker.py         # Background event dispatcher, SLA/archive cron, hygiene scanner
│   │   ├── ai/
│   │   │   ├── provider.py              # Abstract AIProvider + Gemini/OpenAI/Ollama + DeterministicLocalFallback
│   │   │   ├── moderation.py            # Bilingual EN/TA/Tanglish filter + Art.19(1)(a) whitelist
│   │   │   ├── clustering.py            # Semantic dedup & root-cause clustering
│   │   │   ├── rag.py                   # Hybrid BM25 (FTS5) + vector cosine RAG over GOs/schemes
│   │   │   ├── copilot.py               # Dual-persona tool-calling orchestrator (Citizen vs Official)
│   │   │   └── prompts/                 # Versioned system prompts & neutral-language guardrails
│   │   ├── routers/                     # Versioned /api/v1/* FastAPI routers
│   │   └── seeds/                       # Idempotent realistic TN seed modules (districts, depts, schemes, petitions, GOs)
│   └── tests/                           # Pytest unit, state-machine, API, & AI regression suites
└── frontend/                            # React 19 + TypeScript + Vite + Tailwind + shadcn/ui
    ├── package.json
    ├── vite.config.ts                   # Vite + vite-plugin-pwa
    └── src/
        ├── main.tsx
        ├── App.tsx                      # Router + QueryClientProvider + GIGW Accessibility wrapper
        ├── services/api/                # Decoupled typed API clients (auth, vetri, makkal, linking, gaps, workflow, ai, cms)
        ├── store/                       # Zustand: useAuthStore, useA11yStore, useFilterStore, useCopilotStore, useToastStore
        ├── types/                       # Shared TS domain interfaces matching FastAPI OpenAPI
        ├── i18n/                        # i18next config + en.json + ta.json (100% bilingual)
        ├── utils/                       # SLA countdowns, 365-day archive helpers, Tamil/English formatters, priority colors
        ├── components/
        │   ├── common/                  # GIGWUtilityBar, DualWorkspaceShell, MobileBottomNav, AuthModal, RoleSwitcher, OfficialContactModal
        │   ├── vetri/                   # ProjectCard, HierarchyBreadcrumb, SchemeRatingForm, UnifiedFeedbackThread, ArchiveBanner
        │   ├── makkal/                  # PetitionCard, SignatureMilestoneBar (10K/5L), ProjectTagPicker, SimilarDemandAlert, VoiceInputBar
        │   ├── cockpit/                 # ImmediateAttentionQueue, GapPresetBar, FiveQuestionDossier, ReadinessBadge, DirectiveExtractor, Changed24hFeed
        │   ├── ai/                      # FloatingVetriCopilot, ATRDraftAssistant, ModerationAppealCard
        │   ├── cms/                     # DPMUContentManager, CSVBulkImporter, GOPdfExtractor, ModerationQueue
        │   └── analytics/               # TNDistrictGapMap (privacy-suppressed), SLAAgeingTable
        └── pages/
            ├── public/                  # HomePortal, VetriDirectory, ProjectDetail, MakkalForum, PetitionDetail, DepartmentsKYG
            └── official/                # ActionCockpit, GapDossierPage, NodalWorkspace, ModerationDesk, DPMUCmsPage, ExecutiveBriefing, AssemblyQueue
```

---

## 2. Core Domain State Machines

### 2.1 Submission / Demand Lifecycle (14 Internal States -> 4 Citizen Breadcrumbs)

```mermaid
stateDiagram-v2
    [*] --> SUBMITTED
    SUBMITTED --> AI_PROCESSING
    AI_PROCESSING --> AUTO_APPROVED : Clean & High Confidence
    AI_PROCESSING --> AWAITING_MODERATION : Borderline / Low Confidence
    AI_PROCESSING --> REJECTED : Threats / Obscenity / Hate Speech Only
    AWAITING_MODERATION --> PUBLISHED : Moderator Approved
    AWAITING_MODERATION --> REJECTED : Moderator Rejected + Reason Code
    REJECTED --> AWAITING_MODERATION : Citizen Appeal (<= 7d SLA)
    AUTO_APPROVED --> PUBLISHED
    PUBLISHED --> ASSIGNED : Auto-Route (Inherited Dept / AI)
    ASSIGNED --> UNDER_REVIEW
    UNDER_REVIEW --> ADDL_INFO_REQUESTED : Nodal Officer Query
    ADDL_INFO_REQUESTED --> UNDER_REVIEW : Citizen Responds
    UNDER_REVIEW --> ACTION_IN_PROGRESS
    ACTION_IN_PROGRESS --> AWAITING_SENIOR_APPROVAL : High-Impact / 10K+
    AWAITING_SENIOR_APPROVAL --> ATR_PUBLISHED
    ACTION_IN_PROGRESS --> ATR_PUBLISHED : Standard ATR Published
    ATR_PUBLISHED --> CLOSED : Citizen Confirms or 14d Window Elapses
    ATR_PUBLISHED --> REOPENED : Citizen Disputes ATR
    REOPENED --> UNDER_REVIEW : Re-Routed + Gap Flagged
```

- **Citizen 4-Stage Breadcrumb Mapping:**
  1. `Received` (`SUBMITTED`, `AI_PROCESSING`, `AWAITING_MODERATION`)
  2. `Assigned & Reviewing` (`PUBLISHED`, `ASSIGNED`, `UNDER_REVIEW`, `ADDL_INFO_REQUESTED`)
  3. `Action In Progress` (`ACTION_IN_PROGRESS`, `AWAITING_SENIOR_APPROVAL`, `ATR_PUBLISHED`)
  4. `Resolved / Closed` (`CLOSED`) — or highlighted amber badge for `REOPENED` / `REJECTED (Appeal Available)`.

### 2.2 Petition Signature Escalation Engine (10K / 5L)
- Every signature runs inside a transaction:
  1. Verify user has `kyc_verified_hash IS NOT NULL` (Aadhaar e-KYC or TN-SSO).
  2. Insert into `signatures(demand_id, user_id, verified_at)` — `UNIQUE(demand_id, user_id)` guarantees 1 signature per citizen.
  3. Run velocity anomaly check (`signatures_last_5m_same_ip > threshold` -> flag `audit_flag=true`, never silently drop valid citizens without audit).
  4. Atomically increment `demands.signature_count`.
  5. Evaluate thresholds:
     - `signature_count >= 10_000` and `escalation_tier == 'NONE'` -> set `escalation_tier = 'TIER_1_10K_GOVT'`, record immutable `escalation_events` row, set priority SLA (default 15d Govt consideration), emit `petition.tier1_reached` Outbox event.
     - `signature_count >= 500_000` and `escalation_tier != 'TIER_2_5L_ASSEMBLY'` -> set `escalation_tier = 'TIER_2_5L_ASSEMBLY'`, create `assembly_docket` entry for Legislative Assembly Secretariat (1-Day Discussion), emit `petition.tier2_reached` Outbox event.

### 2.3 365-Day Auto-Archive State Machine (Vetri TN Projects)
- `PLANNED -> ONGOING -> COMPLETED -> ARCHIVED`
- **Invariant:** Whenever `status == 'COMPLETED'` and `completed_at <= UTC_NOW - 365 days`, the scheduler (and read-time guard) transitions `status = 'ARCHIVED'`.
- **Archive Mode Enforcement:** Read-only across API and UI (`POST /comments`, `POST /ratings`, `POST /makkal/demands` linking to archived project return `409 ARCHIVED_READ_ONLY` with explanation banner).

### 2.4 7-Stage Executive Directive Closure Loop (Adopted from `vetri-tncm-aios` & `govt-highways-agent`)
`ISSUE_IDENTIFIED -> EVIDENCE_REVIEWED -> AUTHORITY_IDENTIFIED -> DIRECTIVE_ISSUED (DIR-YYYY-XXXX) -> OFFICIAL_ACKNOWLEDGED -> MILESTONE_IN_PROGRESS -> EVIDENCE_VERIFIED_CLOSED`

---

## 3. Deterministic Priority & Gap-Scoring Formulas

Adopted from `govt-highways-agent` to guarantee **explainable, auditable, non-hallucinated ranking** on every Official Action Cockpit:

### 3.1 Composite Priority Score ($S \in [0, 100]$)

$$S = \min\Big(W_{\text{sev}} + W_{\text{sla}} + W_{\text{vol}} + W_{\text{fin}} + B_{\text{stat}} + B_{\text{esc}},\; 100\Big)$$

| Component | Max Weight | Deterministic Rule |
|---|---|---|
| $W_{\text{sev}}$ (Severity / Impact) | `30` | Safety/Essential Utility = `30`; Systemic Scheme Failure = `22`; Routine Service Delay = `12`; General Suggestion = `5`. |
| $W_{\text{sla}}$ (SLA Proximity / Breach) | `25` | Breached = `25`; Due ≤ 24h = `20`; Due 2–3d = `14`; Due 4–7d = `8`; >7d = `2`. |
| $W_{\text{vol}}$ (Citizen Volume / Signatures) | `20` | ≥5L = `20`; ≥10K = `16`; Cluster ≥25 demands = `12`; Cluster 5–24 = `7`; Single = `2`. |
| $W_{\text{fin}}$ (Financial / Scheme Exposure) | `15` | Linked project ≥₹100 Cr = `15`; ₹10–99 Cr = `10`; ₹1–9 Cr = `6`; Unlinked = `0`. |
| $B_{\text{stat}}$ (Statutory / Court / Assembly Flag) | `5` | Legislative Assembly / High Court / CM Direction linked = `5`; else `0`. |
| $B_{\text{esc}}$ (Reopen / Escalation Multiplier) | `5` | Disputed ATR / Reopened ≥1 time or escalated to HoD/Secretary = `5`; else `0`. |

- Items with $S \ge 65$ auto-promote to the **"Immediate Attention & Priority Briefing"** queue with mandatory 5-field structured output (`why_important`, `potential_impact`, `required_action`, `evidence_source`, `confidence_score`).

### 3.2 Six Automated Gap-Detection Rules
1. `BUDGET_VS_RATING_GAP`: `project.sanctioned_amount_inr >= 10_000_000` AND `avg_rating < 2.5` (min 5 ratings) OR `oppose_ratio > 0.60`.
2. `COVERAGE_DESERT_GAP`: `district_category_demands_90d >= 15` AND `active_projects_in_district_category == 0`.
3. `FAKE_CLOSURE_GAP`: `reopened_count >= 1` OR `disputed_atr_rate_dept > 0.20`.
4. `CHRONIC_SLA_BREACH_GAP`: `dept_sla_breach_rate_30d > 0.15` OR `position_overdue_count >= 5`.
5. `ROOT_CAUSE_CLUSTER_GAP`: `cluster.member_count >= 10` sharing same root blocker tag (`LAND_ACQ`, `FOREST_NOC`, `CONTRACTOR_DELAY`, `FUND_RELEASE`, `UTILITY_SHIFT`).
6. `DATA_HYGIENE_GAP`: Active project missing `nodal_position_id`, active service citing `superseded` G.O., or completed >365d project still not archived.

---

## 4. 10-Role RBAC & ABAC PII Masking Matrix

| Role Code | Workspace | Scope | Write Permissions | PII Visibility |
|---|---|---|---|---|
| `ANONYMOUS` | Public | All Public | None (Read-only) | Masked (Reception/RTI only) |
| `CITIZEN_REGISTERED` | Public | Self + Public | Submit ideas, demands, comments, ratings, appeals | Self only |
| `CITIZEN_VERIFIED` | Public | Self + Public | All Registered + **Sign 10K/5L Petitions** | Self only |
| `NODAL_OFFICER` | Official | Assigned Position/Dept | Update status, request info, upload evidence, publish ATR, confirm directives | Scoped citizen contact (audited) |
| `DEPT_ADMIN_DPMU` | Official | Own Department | CRUD schemes/projects/assets/GOs, CSV bulk upload, assign positions | Dept scoped |
| `CONTENT_ADMIN` | Official | Own Department | Draft content & submit for DPMU approval | None |
| `AI_MODERATOR` | Official | State-wide Queue | Approve/Reject flagged content, resolve citizen appeals, log reason codes | Masked unless safety escalation |
| `DISTRICT_COLLECTOR` | Official | Own District | Issue district directives, escalate bottlenecks, view district gap dossier | District CUG + audited citizen |
| `EXECUTIVE_VIEWER` | Official | State / Dept (CMO, CS, Sec, HoD) | Issue directives, view cross-dept gap briefings & zero-PII analytics | **Zero Citizen PII**; unredacted Official CUG (audited) |
| `SUPER_ADMIN` / `LA_SECRETARIAT` | Official | System / 5L Queue | Policy/SLA/AI config, RBAC, audit logs / Manage 5L Assembly dockets | Audited admin access |

---

## 5. Outbox Event Relay & Idempotency Contract

- Every cross-module mutation writes an `OutboxEvent(event_id, event_type, aggregate_id, payload_json, status='PENDING')` in the **same DB transaction**.
- **Event Catalog:**
  - `project.created` / `project.updated` / `project.status_changed` / `project.archived`
  - `demand.created` / `demand.linked` / `demand.reopened`
  - `petition.tier1_reached` (10K) / `petition.tier2_reached` (5L)
  - `atr.published` / `sla.breached` / `directive.issued` / `gap.detected`
- **Idempotency:** Consumers track `(event_id, consumer_name)` in `processed_events`; notification consumer deduplicates via `UNIQUE(user_id, event_type, aggregate_id, state_hash)` so retries never spam SMS/WhatsApp.

---

## 6. Error Envelope & API Hygiene

All FastAPI errors return a uniform bilingual-ready JSON envelope:
```json
{
  "error": {
    "code": "ARCHIVED_READ_ONLY",
    "message_en": "This project was completed over 1 year ago and is in read-only Archive Mode.",
    "message_ta": "இந்த திட்டம் முடிவடைந்து 1 ஆண்டிற்கு மேலாகிவிட்டதால் படிக்க மட்டுமே முடியும்.",
    "request_id": "req_01J...",
    "details": {}
  }
}
```
- **Idempotency-Key Header:** Supported on `POST /makkal/demands`, `POST /makkal/demands/{id}/sign`, and `POST /workflow/atr` to prevent double submissions on flaky 4G mobile connections.
