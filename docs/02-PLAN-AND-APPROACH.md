# 02 — System Plan, Architecture & Engineering Approach

**Stack:** React 19 + TypeScript + Vite 6 + Tailwind CSS + TanStack Query + Zustand + PWA/Capacitor · Python 3.12 + FastAPI + SQLAlchemy 2.0 + SQLite 3 (WAL + FTS5) · Gemini 2.0 Flash + Deterministic Local Fallback

---

## 1. High-Level System Architecture

```mermaid
flowchart TB
    subgraph Clients["Role-Aware Clients (320px–1440px+ PWA / Capacitor Mobile)"]
        PUB["Public & Citizens\n(Guest, OTP Citizen, e-KYC Verified)"]
        OFF["11-Role Officials\n(Nodal, Collector, CMO, Moderator,\nContent/DPMU Admin, Assembly 5L, Super Admin)"]
    end

    subgraph FE["React 19 PWA (GIGW 3.0 · EN/தமிழ் · HashRouter)"]
        SHELL["Dual-Workspace AppShell + Capability Nav + RouteGuard + ScopeBanner"]
        ASK["Ask Vetri AI Workspace + Floating Copilot"]
        COCKPIT["Anti-Dashboard Action Cockpit + 5-Q Dossier + Accountability Hub"]
        API_CLIENT["Decoupled /services/api/ (Live FastAPI + GitHub Pages Offline Adapter)"]
    end

    subgraph BE["Python FastAPI Modular Monolith (/api/v1)"]
        MW["Security Headers + Rate Limiter + Policy Engine (roles.json)"]
        DOM["Domain Routers: Auth | Vetri | Makkal | Linking | Cockpit | Workflow | CMS | Analytics | Compliance"]
        AI["AI Engine: Art.19 Moderation | Dedup | Tanglish | 6-Vector Gaps | Active G.O. RAG | Gemini + Fallback"]
        OUTBOX["Transactional Outbox + Hash-Chained Audit Ledger"]
    end

    subgraph DB["SQLite 3 WAL + FTS5 (Zero-Rewrite Postgres 16 + PostGIS + pgvector Ready)"]
        CORE[("38 Normalized Tables (38 TN Districts, Anti-Rot Positions, Unique Signatures)")]
        FTS[("FTS5 Bilingual EN/TA Indexes (remove_diacritics 0)")]
    end

    Clients --> SHELL
    SHELL --> ASK & COCKPIT
    ASK & COCKPIT --> API_CLIENT
    API_CLIENT --> MW --> DOM
    DOM --> AI & OUTBOX
    DOM --> CORE
    AI --> FTS
```

---

## 2. Database & Domain Design Summary

- **Runtime PRAGMAs:** `journal_mode=WAL`, `foreign_keys=ON`, `busy_timeout=5000`, `synchronous=NORMAL`.
- **38 Normalized Tables across 7 Domains:**
  1. *Identity & Anti-Rot Org Graph:* `districts` (all 38 TN districts), `departments`, `positions`, `persons`, `position_assignments`, `users` (salted `kyc_verified_hash`, zero raw Aadhaar), `consent_logs`.
  2. *Vetri TN & KYG:* `schemes`, `projects` (`completed_at` + 365-day auto-archive), `assets`, `gov_services`, `go_documents`, `historical_org_mappings`.
  3. *Makkal Arangam & Linking:* `demands_petitions`, `signatures` (`UNIQUE(demand_id, user_id)`), `feedback_comments`, `attachments` (`scan_status='QUARANTINED'`).
  4. *Workflow & Directives:* `sla_configurations` (`is_confirmed`), `submission_status_history`, `action_taken_reports`, `directives` (strict 7-stage state machine), `escalations`.
  5. *AI & Gap Intelligence:* `moderation_results`, `root_cause_clusters`, `gap_findings`, `document_chunks` + `projects_fts` / `demands_fts` / `chunks_fts`.
  6. *System & Compliance:* `outbox_events`, `notifications`, `audit_logs` (SHA-256 `prev_hash`/`entry_hash` chain), `content_pages`, `content_page_versions`, `data_quality_exceptions`, `feature_flags`, `data_principal_requests`, `breach_incidents`, `notification_preferences`.
  7. *Expert Accountability Graph:* `evidence_records` (E1–E6), `cross_department_cases`, `decision_records`, `data_sources`, `field_verifications`.

---

## 3. AI Problem-Solver, Gap Highlighter & Safety Guardrails

1. **Deterministic 0–100 Priority Formula:**
   $$S = \min(W_{\text{sev}}[30] + W_{\text{sla}}[25] + W_{\text{vol}}[20] + W_{\text{fin}}[15] + B_{\text{stat}}[5] + B_{\text{esc}}[5],\; 100)$$
2. **6 Automated Gap Vectors:** `BUDGET_VS_RATING`, `COVERAGE_DESERT`, `FAKE_CLOSURE`, `CHRONIC_SLA_BREACH`, `ROOT_CAUSE_CLUSTER`, `DATA_HYGIENE`.
3. **Constitutional & Security Guardrails:**
   - **Art. 19(1)(a) Whitelist:** Civic/policy criticism is never rejected; threats/obscenity/hate speech auto-rejected with reason code + 7-day appeal.
   - **Neutral Audit Language:** Accusatory terms (`corrupt`, `scam`, `fraud`) are automatically neutralized into objective audit phrasing.
   - **Scoped RAG & Prompt-Injection Defense:** Ask Vetri AI retrieves strictly within the user's authorized `district_id` / `department_id`, cites only `status='ACTIVE'` G.O.s, sanitizes adversarial override instructions, and returns `claims[]`, `unknowns[]`, and `model_disclaimer`.
   - **Provider-Agnostic LLM:** Live Gemini 2.0 Flash REST adapter (`AI_PROVIDER=gemini` + monthly token cap) with zero-downtime deterministic local fallback.

---

## 4. Architecture Decision Records (ADRs) & CERT-In Runbook

- **ADR-001 (Stack):** Retain React 19 + TypeScript + Vite PWA + Python FastAPI + SQLite (Postgres 16 ready) with decoupled `/services/api/` transport; Angular/ag-grid swap deferred pending formal GoTN procurement sign-off.
- **ADR-002 (Central Policy):** Single source of truth in `packages/policy/roles.json` enforced identically in FastAPI (`backend/app/core/policy.py`), React (`frontend/src/auth/policy.ts`), and `offlineAdapter.ts`. Persona switch executes `queryClient.clear()` to eliminate cross-persona cache leaks.
- **ADR-003 (Production Safety):** Startup fails hard (`RuntimeError`) if `APP_ENV=production` has demo role switching, fixed OTP, or default JWT secret enabled. All seeded data is tagged `is_demo=True`.
- **CERT-In 6-Hour Incident Runbook:** Log incident (`POST /api/v1/admin/breaches` -> auto-starts `+6h` statutory timer) -> disable impacted feature flags -> export hash-chained audit slice -> notify CERT-In & Grievance Officer within 6 hours -> record corrective directives in Executive Decision Register.

---

## 5. Phased Execution History (All Completed)

- **Phases 0–4:** Core AI SDLC docs, 28-table SQLite + 38 TN districts, FastAPI routers, React 19 GIGW 3.0 PWA, GitHub Pages Actions + offline adapter, Docker stack, Gemini LLM hook.
- **Phase A (P0):** Production startup guard, `is_demo`, SLA honesty (`Q-003`), Feature Flags, hash-chained `AuditLog`, DPDP Privacy Desk, CERT-In 6h breach register, quarantined uploads, rate limiting, strict demand state machine.
- **Phase B (P1):** Role-scoped Executive Analytics + Metric Dictionary + audited CSV export, Admin Console, Citizen Dashboard, Public Directories & Legal, CMS bilingual gate & rollback, AI Drift, flag-gated 5L Assembly export.
- **Phase C (P1):** Cross-Department Blockers (`409 EVIDENCE_REQUIRED`), Executive Decision Register, Data Source Health, Mobile Field Verification, 8-Dimension Project Health, 1-Page Executive Brief.
- **Phase D (P2):** Labelled bilingual AI moderation eval harness + ADR/Governance pack.
- **Phases E–G (Role-Aware v3/v4 + Ask Vetri AI):** Canonical `roles.json` policy, closed all district/dept/LA scope leaks, split `CONTENT_ADMIN`, sanitized synthetic phones, `RouteGuard` + `/forbidden` + `/me` + `ScopeBanner`, structured 5-Q Dossier (zero raw JSON), scoped AI provenance + prompt-injection defense, Directive state machine, dedicated **Ask Vetri AI** workspace with role-aware default prompts.
