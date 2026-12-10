# 05 — Database Design (SQLite 3 -> PostgreSQL 16 Ready)

**Engine (AI SDLC):** SQLite 3 (WAL mode, Foreign Keys ON, FTS5, JSON1)  
**Production Migration Target:** PostgreSQL 16 + PostGIS + `pgvector` (zero ORM rewrite via SQLAlchemy 2.0)  
**Core Invariants:** Anti-Rot Position Graph · 4-Level Scheme Hierarchy · Deduplicated 10K/5L Signatures · 365-Day Auto-Archive · Transactional Outbox · Immutable Audit Log

---

## 1. SQLite Runtime Configuration (Mandatory PRAGMAs)

Executed on every SQLAlchemy connection checkout in `backend/app/core/database.py`:
```sql
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;
PRAGMA cache_size = -64000;        -- 64MB page cache
PRAGMA temp_store = MEMORY;
```

---

## 2. Entity-Relationship Overview

```mermaid
erDiagram
    DEPARTMENTS ||--o{ POSITIONS : owns
    POSITIONS ||--o{ POSITION_ASSIGNMENTS : filled_by
    PERSONS ||--o{ POSITION_ASSIGNMENTS : holds
    DEPARTMENTS ||--o{ SCHEMES : sponsors
    SCHEMES ||--o{ PROJECTS : funds
    PROJECTS ||--o{ ASSETS : creates
    DISTRICTS ||--o{ PROJECTS : locates
    USERS ||--o{ DEMANDS_PETITIONS : submits
    PROJECTS |o--o{ DEMANDS_PETITIONS : linked_to
    DEPARTMENTS ||--o{ DEMANDS_PETITIONS : routes_to
    DEMANDS_PETITIONS ||--o{ SIGNATURES : endorsed_by
    USERS ||--o{ SIGNATURES : signs_once
    DEMANDS_PETITIONS ||--o{ ACTION_TAKEN_REPORTS : resolved_by
    DEMANDS_PETITIONS ||--o{ DIRECTIVES : triggers
    PROJECTS ||--o{ FEEDBACK_COMMENTS : receives
    DEMANDS_PETITIONS ||--o{ FEEDBACK_COMMENTS : discusses
    GAP_FINDINGS }o--o| PROJECTS : highlights
    GAP_FINDINGS }o--o| ROOT_CAUSE_CLUSTERS : aggregates
```

---

## 3. Complete Normalized Schema (28 Tables)

### 3.1 Identity, Anti-Rot Org Graph & DPDP Consent (7 Tables)

```sql
-- 1. Administrative Districts (38 TN Districts)
CREATE TABLE districts (
    id TEXT PRIMARY KEY,                      -- e.g., 'TN-MDU', 'TN-CHN'
    code TEXT UNIQUE NOT NULL,
    name_en TEXT NOT NULL,
    name_ta TEXT NOT NULL,
    region TEXT NOT NULL,                     -- North, West, South, Delta, Central
    lat REAL,
    lng REAL
);

-- 2. Departments (Secretariat & Line Depts + KYG consolidation)
CREATE TABLE departments (
    id TEXT PRIMARY KEY,                      -- e.g., 'DEPT-HWY', 'DEPT-MAWS'
    code TEXT UNIQUE NOT NULL,
    name_en TEXT NOT NULL,
    name_ta TEXT NOT NULL,
    dept_type TEXT NOT NULL CHECK (dept_type IN ('SECRETARIAT', 'LINE', 'STATUTORY')),
    parent_department_id TEXT REFERENCES departments(id),
    slug TEXT UNIQUE NOT NULL,
    kyg_legacy_url TEXT,
    data_fiduciary_name TEXT NOT NULL,
    template_config_json TEXT DEFAULT '{}',   -- Uniform GoTN template settings
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 3. Positions (Seats/Posts — decoupled from individuals to prevent transfer rot)
CREATE TABLE positions (
    id TEXT PRIMARY KEY,                      -- e.g., 'POS-NODAL-HWY-MDU'
    title_en TEXT NOT NULL,
    title_ta TEXT NOT NULL,
    department_id TEXT NOT NULL REFERENCES departments(id),
    district_id TEXT REFERENCES districts(id),-- NULL = State-level
    role_tier TEXT NOT NULL CHECK (role_tier IN ('CMO','CS','SECRETARY','HOD','COLLECTOR','NODAL','FIELD')),
    reports_to_position_id TEXT REFERENCES positions(id),
    office_phone TEXT,
    office_email TEXT,
    camp_office_phone TEXT,                   -- Masked by ABAC
    is_vacant INTEGER NOT NULL DEFAULT 0
);

-- 4. Persons (Human officials)
CREATE TABLE persons (
    id TEXT PRIMARY KEY,
    full_name_en TEXT NOT NULL,
    full_name_ta TEXT,
    cadre TEXT,                               -- IAS, IPS, TNS, Engg
    cug_mobile TEXT,                          -- Masked by ABAC; reveal audited
    official_email TEXT
);

-- 5. Position Assignments (Time-bounded posting history)
CREATE TABLE position_assignments (
    id TEXT PRIMARY KEY,
    position_id TEXT NOT NULL REFERENCES positions(id),
    person_id TEXT NOT NULL REFERENCES persons(id),
    is_primary INTEGER NOT NULL DEFAULT 1,    -- 0 = Additional/Dual charge
    start_date TEXT NOT NULL,
    end_date TEXT,                            -- NULL = Current incumbent
    go_order_ref TEXT,
    verified_by_admin_id TEXT
);

-- 6. Users (Citizens + Official Accounts — NEVER store raw Aadhaar)
CREATE TABLE users (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    display_alias TEXT,                       -- Used when pseudonymous reporting enabled
    mobile_masked TEXT,                       -- e.g., 'XXXXXX8912'
    mobile_hash TEXT UNIQUE,                  -- SHA-256 salted lookup
    email TEXT,
    auth_provider TEXT NOT NULL CHECK (auth_provider IN ('MOBILE_OTP','AADHAAR_EKYC','TN_SSO','OFFICIAL_SSO','DEMO')),
    kyc_verified_hash TEXT UNIQUE,            -- Salted SHA-256 token; NOT NULL => Verified Citizen
    role TEXT NOT NULL CHECK (role IN (
        'CITIZEN_REGISTERED','CITIZEN_VERIFIED','NODAL_OFFICER','DEPT_ADMIN_DPMU',
        'CONTENT_ADMIN','AI_MODERATOR','DISTRICT_COLLECTOR','EXECUTIVE_VIEWER',
        'LA_SECRETARIAT','SUPER_ADMIN'
    )),
    district_id TEXT REFERENCES districts(id),
    department_id TEXT REFERENCES departments(id),
    position_id TEXT REFERENCES positions(id),
    preferred_lang TEXT NOT NULL DEFAULT 'en' CHECK (preferred_lang IN ('en','ta')),
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 7. DPDP Act 2023 Consent Ledger
CREATE TABLE consent_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    purpose TEXT NOT NULL,                    -- 'ACCOUNT_KYC', 'DEMAND_PUBLICATION', 'NOTIFICATIONS'
    policy_version TEXT NOT NULL,
    granted INTEGER NOT NULL CHECK (granted IN (0,1)),
    ip_hash TEXT,
    recorded_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### 3.2 Vetri Tamil Nadu Directory, G.O.s & KYG (6 Tables)

```sql
-- 8. Government Schemes
CREATE TABLE schemes (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    department_id TEXT NOT NULL REFERENCES departments(id),
    title_en TEXT NOT NULL,
    title_ta TEXT NOT NULL,
    description_en TEXT NOT NULL,
    description_ta TEXT NOT NULL,
    life_event_tags_json TEXT DEFAULT '[]',   -- e.g., ["drinking_water","education","health"]
    target_beneficiaries_en TEXT,
    eligibility_en TEXT,
    budget_crore REAL DEFAULT 0.0,
    status TEXT NOT NULL CHECK (status IN ('ACTIVE','COMPLETED','ARCHIVED')),
    go_reference TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 9. Government Projects (Strict 365-day Auto-Archive invariant)
CREATE TABLE projects (
    id TEXT PRIMARY KEY,                      -- e.g., 'VTN-PRJ-2026-001'
    scheme_id TEXT REFERENCES schemes(id),
    department_id TEXT NOT NULL REFERENCES departments(id), -- Single legal owner
    co_owner_dept_ids_json TEXT DEFAULT '[]',
    nodal_position_id TEXT REFERENCES positions(id),
    field_position_id TEXT REFERENCES positions(id),        -- Dual-contact secondary
    district_id TEXT NOT NULL REFERENCES districts(id),
    taluk TEXT,
    constituency TEXT,
    title_en TEXT NOT NULL,
    title_ta TEXT NOT NULL,
    summary_en TEXT NOT NULL,
    summary_ta TEXT NOT NULL,
    implementing_agency TEXT,
    est_cost_inr REAL DEFAULT 0.0,
    sanctioned_amount_inr REAL DEFAULT 0.0,
    financial_progress_pct REAL DEFAULT 0.0,
    physical_progress_pct REAL DEFAULT 0.0,
    start_date TEXT,
    expected_end_date TEXT,
    completed_at TEXT,                        -- Auto-archive triggers at completed_at + 365d
    archived_at TEXT,
    status TEXT NOT NULL CHECK (status IN ('PLANNED','ONGOING','COMPLETED','ARCHIVED')),
    geo_lat REAL,
    geo_lng REAL,
    avg_rating REAL DEFAULT 0.0,
    rating_count INTEGER DEFAULT 0,
    support_count INTEGER DEFAULT 0,
    oppose_count INTEGER DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 10. Government Assets (4th tier: Dept -> Scheme -> Project -> Asset)
CREATE TABLE assets (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES projects(id),
    asset_type TEXT NOT NULL,                 -- 'ROAD','SCHOOL','PHC','WATER_TANK','BRIDGE'
    name_en TEXT NOT NULL,
    name_ta TEXT NOT NULL,
    geo_lat REAL,
    geo_lng REAL,
    condition_status TEXT CHECK (condition_status IN ('GOOD','NEEDS_REPAIR','CRITICAL','UNDER_CONSTRUCTION')),
    last_inspected_at TEXT
);

-- 11. e-Services Directory (KYG Consolidation)
CREATE TABLE gov_services (
    id TEXT PRIMARY KEY,
    department_id TEXT NOT NULL REFERENCES departments(id),
    title_en TEXT NOT NULL,
    title_ta TEXT NOT NULL,
    life_event_category TEXT NOT NULL,
    sla_days INTEGER NOT NULL DEFAULT 15,
    service_url TEXT,
    linked_go_id TEXT,
    status TEXT NOT NULL DEFAULT 'ACTIVE'
);

-- 12. Government Orders (G.O.s) for Bilingual RAG & DPMU CMS
CREATE TABLE go_documents (
    id TEXT PRIMARY KEY,
    go_number TEXT UNIQUE NOT NULL,           -- e.g., 'G.O.(Ms) No. 31'
    department_id TEXT NOT NULL REFERENCES departments(id),
    title_en TEXT NOT NULL,
    title_ta TEXT,
    issued_date TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('ACTIVE','SUPERSEDED','AMENDED','DRAFT')),
    superseded_by_go_id TEXT REFERENCES go_documents(id),
    summary_en TEXT,
    summary_ta TEXT,
    full_text TEXT,
    pdf_url TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 13. Historical Organisation Mapping (prevents broken references on dept rename/split)
CREATE TABLE historical_org_mappings (
    id TEXT PRIMARY KEY,
    old_name TEXT NOT NULL,
    new_department_id TEXT NOT NULL REFERENCES departments(id),
    effective_date TEXT NOT NULL,
    go_ref TEXT
);
```

### 3.3 Makkal Arangam, Cross-Platform Linking & Signatures (4 Tables)

```sql
-- 14. Demands, Petitions, Ideas & Grievances
CREATE TABLE demands_petitions (
    id TEXT PRIMARY KEY,
    tracking_id TEXT UNIQUE NOT NULL,         -- e.g., 'MA-2026-000142'
    author_id TEXT NOT NULL REFERENCES users(id),
    is_pseudonymous_public INTEGER NOT NULL DEFAULT 0,
    submission_type TEXT NOT NULL CHECK (submission_type IN (
        'PUBLIC_DEMAND','GRIEVANCE','SCHEME_FEEDBACK','PROJECT_FEEDBACK',
        'SERVICE_FEEDBACK','INFRA_FEEDBACK','SUGGESTION','FORUM_PETITION'
    )),
    category TEXT NOT NULL,
    linked_project_id TEXT REFERENCES projects(id),         -- Cross-platform link
    linked_scheme_id TEXT REFERENCES schemes(id),
    department_id TEXT NOT NULL REFERENCES departments(id), -- Inherited if linked
    co_owner_dept_ids_json TEXT DEFAULT '[]',
    assigned_position_id TEXT REFERENCES positions(id),
    district_id TEXT NOT NULL REFERENCES districts(id),
    taluk TEXT,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    desired_outcome TEXT,                     -- Mandatory per Stakeholder BRD
    language TEXT NOT NULL CHECK (language IN ('en','ta','tanglish')),
    normalized_en TEXT,
    normalized_ta TEXT,
    root_cause_cluster_id TEXT,
    signature_count INTEGER NOT NULL DEFAULT 0,
    escalation_tier TEXT NOT NULL DEFAULT 'NONE' CHECK (escalation_tier IN ('NONE','TIER_1_10K_GOVT','TIER_2_5L_ASSEMBLY')),
    moderation_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (moderation_status IN ('PENDING','APPROVED','FLAGGED_HITL','REJECTED','APPEALED')),
    lifecycle_status TEXT NOT NULL DEFAULT 'SUBMITTED',     -- 14-state machine
    priority_score REAL NOT NULL DEFAULT 0.0,               -- Deterministic 0-100
    sla_due_at TEXT,
    sla_breached INTEGER NOT NULL DEFAULT 0,
    reopen_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 15. Verified Petition Signatures (Strict 1-per-citizen deduplication)
CREATE TABLE signatures (
    id TEXT PRIMARY KEY,
    demand_id TEXT NOT NULL REFERENCES demands_petitions(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id),
    kyc_hash_snapshot TEXT NOT NULL,
    ip_hash TEXT,
    device_hash TEXT,
    anomaly_flagged INTEGER NOT NULL DEFAULT 0,
    verified_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(demand_id, user_id)                -- Hard DB guarantee against duplicate signing
);

-- 16. Unified Feedback, Stance (Support/Oppose) & Periodic 1-5 Star Ratings
CREATE TABLE feedback_comments (
    id TEXT PRIMARY KEY,
    target_type TEXT NOT NULL CHECK (target_type IN ('PROJECT','SCHEME','DEMAND')),
    target_id TEXT NOT NULL,
    author_id TEXT NOT NULL REFERENCES users(id),
    stance TEXT CHECK (stance IN ('SUPPORT','OPPOSE','NEUTRAL')),
    rating_overall INTEGER CHECK (rating_overall BETWEEN 1 AND 5),
    rating_quality INTEGER CHECK (rating_quality BETWEEN 1 AND 5),
    rating_timeliness INTEGER CHECK (rating_timeliness BETWEEN 1 AND 5),
    rating_accessibility INTEGER CHECK (rating_accessibility BETWEEN 1 AND 5),
    body TEXT NOT NULL,
    language TEXT NOT NULL DEFAULT 'en',
    sentiment TEXT CHECK (sentiment IN ('POSITIVE','NEUTRAL','NEGATIVE')),
    sentiment_score REAL,
    moderation_status TEXT NOT NULL DEFAULT 'PENDING',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 17. Attachments (Evidence photos, PDFs, ATR docs)
CREATE TABLE attachments (
    id TEXT PRIMARY KEY,
    owner_type TEXT NOT NULL CHECK (owner_type IN ('DEMAND','ATR','DIRECTIVE','PROJECT','GO')),
    owner_id TEXT NOT NULL,
    file_name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    storage_path TEXT NOT NULL,
    sha256_checksum TEXT NOT NULL,
    uploaded_by TEXT NOT NULL REFERENCES users(id),
    uploaded_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### 3.4 Workflow, SLA, ATR & Executive Directives (5 Tables)

```sql
-- 18. Configurable SLA Rules (eliminates hardcoded GO gaps)
CREATE TABLE sla_configurations (
    id TEXT PRIMARY KEY,
    department_id TEXT REFERENCES departments(id), -- NULL = Global default
    category TEXT,
    first_response_days INTEGER NOT NULL DEFAULT 3,
    resolution_days INTEGER NOT NULL DEFAULT 15,
    tier1_10k_response_days INTEGER NOT NULL DEFAULT 15,
    petition_validity_days INTEGER NOT NULL DEFAULT 90,
    appeal_resolution_days INTEGER NOT NULL DEFAULT 7
);

-- 19. Immutable Status Transition History
CREATE TABLE submission_status_history (
    id TEXT PRIMARY KEY,
    demand_id TEXT NOT NULL REFERENCES demands_petitions(id),
    from_status TEXT,
    to_status TEXT NOT NULL,
    actor_user_id TEXT REFERENCES users(id),
    actor_position_id TEXT REFERENCES positions(id),
    remarks TEXT,
    changed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 20. Official Action Taken Reports (ATRs — mandatory before Closure)
CREATE TABLE action_taken_reports (
    id TEXT PRIMARY KEY,
    demand_id TEXT NOT NULL REFERENCES demands_petitions(id),
    nodal_officer_id TEXT NOT NULL REFERENCES users(id),
    position_id TEXT REFERENCES positions(id),
    summary_en TEXT NOT NULL,
    summary_ta TEXT,
    evidence_summary TEXT,
    ai_draft_assisted INTEGER NOT NULL DEFAULT 0,
    citizen_verification_status TEXT DEFAULT 'PENDING' CHECK (citizen_verification_status IN ('PENDING','CONFIRMED','DISPUTED','AUTO_CLOSED')),
    citizen_dispute_reason TEXT,
    published_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 21. Executive Directives (7-Stage Closure Loop: DIR-YYYY-XXXX)
CREATE TABLE directives (
    id TEXT PRIMARY KEY,
    directive_code TEXT UNIQUE NOT NULL,      -- e.g., 'DIR-2026-0042'
    source_type TEXT NOT NULL CHECK (source_type IN ('GAP','DEMAND','PROJECT','CLUSTER','ASSEMBLY')),
    source_id TEXT NOT NULL,
    issued_by_position_id TEXT NOT NULL REFERENCES positions(id),
    assigned_position_id TEXT NOT NULL REFERENCES positions(id),
    title TEXT NOT NULL,
    action_required TEXT NOT NULL,
    evidence_required TEXT NOT NULL,
    stage TEXT NOT NULL DEFAULT 'DIRECTIVE_ISSUED' CHECK (stage IN (
        'ISSUE_IDENTIFIED','EVIDENCE_REVIEWED','AUTHORITY_IDENTIFIED',
        'DIRECTIVE_ISSUED','OFFICIAL_ACKNOWLEDGED','MILESTONE_IN_PROGRESS','EVIDENCE_VERIFIED_CLOSED'
    )),
    due_date TEXT NOT NULL,
    readiness_status TEXT NOT NULL DEFAULT 'PENDING_INPUT' CHECK (readiness_status IN ('READY','PENDING_INPUT','OVERDUE','CLOSED')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 22. Escalation & Assembly Docket Records (10K / 5L / SLA Breach)
CREATE TABLE escalations (
    id TEXT PRIMARY KEY,
    demand_id TEXT NOT NULL REFERENCES demands_petitions(id),
    escalation_type TEXT NOT NULL CHECK (escalation_type IN ('SLA_BREACH','TIER_1_10K','TIER_2_5L_ASSEMBLY','CITIZEN_DISPUTE')),
    from_position_id TEXT REFERENCES positions(id),
    to_position_id TEXT REFERENCES positions(id),
    signature_snapshot INTEGER,
    assembly_session_ref TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### 3.5 AI Intelligence, Gap Highlighting & RAG (4 Tables)

```sql
-- 23. AI Moderation & Appeal Ledger
CREATE TABLE moderation_results (
    id TEXT PRIMARY KEY,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('DEMAND','COMMENT')),
    entity_id TEXT NOT NULL,
    model_name TEXT NOT NULL,
    prompt_version TEXT NOT NULL,
    detected_language TEXT NOT NULL,
    decision TEXT NOT NULL CHECK (decision IN ('AUTO_APPROVED','HITL_HOLD','AUTO_REJECTED')),
    reason_code TEXT,                         -- 'VIOLENT_THREAT','EXPLICIT_OBSCENITY','HATE_SPEECH',NULL
    confidence_score REAL NOT NULL,
    human_reviewer_id TEXT REFERENCES users(id),
    human_decision TEXT CHECK (human_decision IN ('APPROVED','REJECTED',NULL)),
    human_notes TEXT,
    appeal_status TEXT DEFAULT 'NONE' CHECK (appeal_status IN ('NONE','REQUESTED','UPHELD','OVERTURNED')),
    appeal_reason TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 24. Root-Cause Clusters (Collapses duplicate grievances into 1 blocker)
CREATE TABLE root_cause_clusters (
    id TEXT PRIMARY KEY,
    district_id TEXT REFERENCES districts(id),
    department_id TEXT REFERENCES departments(id),
    linked_project_id TEXT REFERENCES projects(id),
    blocker_tag TEXT NOT NULL,                -- 'LAND_ACQ','FOREST_NOC','WATER_SUPPLY','CONTRACTOR_DELAY', etc.
    title_en TEXT NOT NULL,
    title_ta TEXT,
    member_demand_count INTEGER NOT NULL DEFAULT 0,
    total_signatures INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','DIRECTIVE_ISSUED','RESOLVED')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 25. Automated 6-Vector Gap Findings (5-Field Priority Briefings)
CREATE TABLE gap_findings (
    id TEXT PRIMARY KEY,
    gap_type TEXT NOT NULL CHECK (gap_type IN (
        'BUDGET_VS_RATING','COVERAGE_DESERT','FAKE_CLOSURE',
        'CHRONIC_SLA_BREACH','ROOT_CAUSE_CLUSTER','DATA_HYGIENE'
    )),
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    department_id TEXT REFERENCES departments(id),
    district_id TEXT REFERENCES districts(id),
    priority_score REAL NOT NULL,             -- Deterministic 0-100
    why_important TEXT NOT NULL,
    potential_impact TEXT NOT NULL,
    required_action TEXT NOT NULL,
    evidence_json TEXT NOT NULL,              -- Clickable IDs, counts, G.O. refs
    confidence_score REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','ACKNOWLEDGED','SATISFACTORILY_EXPLAINED','RESOLVED')),
    resolved_note TEXT,
    detected_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 26. Bilingual RAG Document Chunks + Embeddings
CREATE TABLE document_chunks (
    id TEXT PRIMARY KEY,
    source_type TEXT NOT NULL CHECK (source_type IN ('GO','SCHEME','PROJECT','DEMAND')),
    source_id TEXT NOT NULL,
    chunk_index INTEGER NOT NULL,
    language TEXT NOT NULL DEFAULT 'en',
    content TEXT NOT NULL,
    embedding_blob BLOB,                      -- float32 array (384-dim) for cosine similarity
    metadata_json TEXT DEFAULT '{}',
    is_active INTEGER NOT NULL DEFAULT 1
);
```

### 3.6 Outbox, Notifications, DPMU CMS & Audit (2+ Tables + FTS5)

```sql
-- 27. Transactional Outbox & Notifications
CREATE TABLE outbox_events (
    id TEXT PRIMARY KEY,
    event_type TEXT NOT NULL,
    aggregate_id TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','PROCESSED','FAILED')),
    retry_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    processed_at TEXT
);

CREATE TABLE notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    channel TEXT NOT NULL DEFAULT 'IN_APP' CHECK (channel IN ('IN_APP','SMS','EMAIL','WHATSAPP')),
    title_en TEXT NOT NULL,
    title_ta TEXT,
    body_en TEXT NOT NULL,
    body_ta TEXT,
    deep_link TEXT,
    dedup_key TEXT UNIQUE,                    -- Prevents duplicate spam
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 28. Immutable Audit Log, DPMU Content Pages & Data Quality Exceptions
CREATE TABLE audit_logs (
    id TEXT PRIMARY KEY,
    actor_user_id TEXT REFERENCES users(id),
    actor_role TEXT,
    action TEXT NOT NULL,                     -- 'PII_REVEAL','STATUS_CHANGE','ATR_PUBLISH','MOD_OVERRIDE','ROLE_SWITCH'
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    before_json TEXT,
    after_json TEXT,
    request_id TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE content_pages (
    id TEXT PRIMARY KEY,
    department_id TEXT REFERENCES departments(id),
    slug TEXT UNIQUE NOT NULL,
    title_en TEXT NOT NULL,
    title_ta TEXT NOT NULL,
    body_en TEXT NOT NULL,
    body_ta TEXT NOT NULL,
    workflow_status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (workflow_status IN ('DRAFT','IN_REVIEW','PUBLISHED','ARCHIVED')),
    version INTEGER NOT NULL DEFAULT 1,
    updated_by TEXT REFERENCES users(id),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE data_quality_exceptions (
    id TEXT PRIMARY KEY,
    exception_type TEXT NOT NULL,             -- 'GHOST_VACANCY','DUPLICATE_POSTING','SUPERSEDED_GO','UNARCHIVED_PROJECT','NON_GOV_EMAIL'
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    description TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','RESOLVED','DISMISSED')),
    detected_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

---

## 4. Bilingual FTS5 Virtual Tables & Indexes

```sql
-- Full-text search over Vetri TN Projects (Tamil + English)
CREATE VIRTUAL TABLE projects_fts USING fts5(
    project_id UNINDEXED,
    title_en, title_ta, summary_en, summary_ta,
    tokenize='unicode61 remove_diacritics 0'
);

-- Full-text search over Makkal Arangam Demands (dedup & search)
CREATE VIRTUAL TABLE demands_fts USING fts5(
    demand_id UNINDEXED,
    title, body, desired_outcome, normalized_en, normalized_ta,
    tokenize='unicode61 remove_diacritics 0'
);

-- Full-text search over Active G.O.s & RAG Chunks
CREATE VIRTUAL TABLE chunks_fts USING fts5(
    chunk_id UNINDEXED,
    source_type UNINDEXED,
    source_id UNINDEXED,
    content,
    tokenize='unicode61 remove_diacritics 0'
);

-- Critical performance indexes
CREATE INDEX idx_projects_dept_dist_status ON projects(department_id, district_id, status);
CREATE INDEX idx_projects_completed_at ON projects(status, completed_at);
CREATE INDEX idx_demands_linked_project ON demands_petitions(linked_project_id);
CREATE INDEX idx_demands_dept_sla ON demands_petitions(department_id, sla_breached, priority_score DESC);
CREATE INDEX idx_demands_tier_sigs ON demands_petitions(escalation_tier, signature_count DESC);
CREATE INDEX idx_gaps_priority ON gap_findings(status, priority_score DESC);
CREATE INDEX idx_outbox_pending ON outbox_events(status, created_at);
```

> Note: `remove_diacritics 0` is mandatory in SQLite `unicode61` so Tamil vowel signs (உயிர்மெய் எழுத்துக்கள்) are preserved accurately.

---

## 5. Seed Strategy & PostgreSQL Migration Path

- **Idempotent Seeders (`backend/app/seeds/`):** Run automatically on FastAPI startup if DB is empty; seed all 38 TN districts, 12 Secretariat/Line departments, realistic `Position/Person/Assignment` graph, 25 schemes/projects (including ≥3 projects completed >365 days ago to showcase Auto-Archive Mode), 20 Makkal Arangam petitions (including one at 9,998 signatures to demonstrate live 10K Tier-1 escalation and one at 4,99,999 to demonstrate 5L Assembly escalation), active & superseded G.O.s, and pre-seeded gap anomalies.
- **PostgreSQL 16 Upgrade:** Swap `DATABASE_URL` to `postgresql+psycopg://...`, replace `projects_fts`/`demands_fts`/`chunks_fts` with GIN `tsvector` indexes, replace `embedding_blob` with `pgvector` `VECTOR(384)`, and add PostGIS `GEOMETRY(Point, 4326)` columns. Zero business-logic changes required.
