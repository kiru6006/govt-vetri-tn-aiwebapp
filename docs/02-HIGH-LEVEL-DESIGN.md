# 02 — High-Level Design (HLD)

**System:** Vetri Tamil Nadu & Makkal Arangam (AI-Native Civic Problem-Solver & Governance Platform)  
**Compliance Baseline:** G.O.(Ms) No. 31 · GIGW 3.0 · WCAG 2.1/2.2 AA · DPDP Act 2023 · CERT-In

---

## 1. System Context & Actor Topology

The platform unites two logically distinct civic applications — **Vetri Tamil Nadu** (Government schemes, projects, assets, KYG/GoTN directory, service evaluations, official problem-solving cockpit) and **Makkal Arangam** (Direct citizen demands, petitions, 10K/5L signature escalations) — over a shared **Cross-Platform Linking Layer**, **AI Intelligence Engine**, and **Transactional Outbox**.

```mermaid
flowchart TB
    subgraph Citizens["Public & Citizens (Mobile-First PWA / Bilingual EN-TA)"]
        C1["Anonymous Visitor (Read-Only)"]
        C2["Registered Citizen (Mobile OTP)"]
        C3["Verified Citizen (Aadhaar e-KYC / TN-SSO)"]
    end

    subgraph Officials["Government Officials (Action Cockpit & DPMU)"]
        O1["Department Nodal Officer"]
        O2["DPMU / Dept Admin"]
        O3["AI Moderator / CMS Reviewer"]
        O4["District Collector"]
        O5["CMO / CS / Secretary / HoD"]
        O6["Legislative Assembly Secretariat"]
    end

    subgraph WebApp["React 19 PWA (Vite + Tailwind + shadcn/ui + i18next)"]
        W1["Public Workspace: GoTN/KYG + Vetri TN + Makkal Arangam"]
        W2["Official Workspace: Gap Cockpit + Dossier + ATR + CMS"]
        W3["Floating Dual-Persona Vetri AI Copilot"]
    end

    subgraph Backend["Python FastAPI Modular Monolith (/api/v1)"]
        API["REST + SSE API Gateway (Auth, RBAC/ABAC, Rate Limit)"]
        DOM["Domain Modules: Vetri | Makkal | Linking | Workflow/SLA | CMS | Analytics"]
        AI["AI Orchestrator: Moderation | Dedup/Cluster | Gap Engine | RAG | Co-Pilot"]
        BUS["Transactional Outbox & Event Relay"]
    end

    subgraph Data["Persistence Layer (SQLite 3 WAL -> Postgres 16 Ready)"]
        DB[("SQLite Core DB (28 Tables)")]
        FTS[("SQLite FTS5 (Bilingual EN/TA)")]
        VEC[("Vector Store (Embeddings / Cosine)")]
    end

    subgraph External["External GoTN / National Integrations (Adapter Pattern)"]
        E1["TN-SSO & Aadhaar e-KYC (Tokenized)"]
        E2["TNAIM / LLM Providers (Gemini / OpenAI / Ollama)"]
        E3["CM Dashboard & CM Helpline 1100"]
        E4["TRAI DLT SMS / WhatsApp / Email"]
        E5["Line Dept APIs / KYG / LA Secretariat"]
    end

    Citizens --> W1
    Officials --> W2
    W1 <--> W3
    W2 <--> W3
    WebApp -->|"HTTPS JSON / SSE"| API
    API --> DOM
    API --> AI
    DOM --> BUS
    DOM --> DB
    AI --> FTS
    AI --> VEC
    AI --> E2
    API --> E1
    BUS --> E3
    BUS --> E4
    DOM --> E5
```

---

## 2. Architectural Principles

1. **Modular Monolith First (Clean Domain Boundaries):** Single deployable FastAPI service with strict internal module boundaries (`vetri`, `makkal`, `linking`, `workflow`, `ai`, `cms`, `analytics`, `identity`). Avoids distributed-systems overhead during rapid AI SDLC while allowing independent service extraction later if Vetri TN and Makkal Arangam are hosted on separate TNeGA clusters.
2. **API-First & UI-Decoupled (PWA -> Native Mobile Ready):** Zero business logic in React components. All API contracts live in `/frontend/src/services/api/` with typed DTOs and a pluggable transport (`HttpApiClient` for live FastAPI, optional `OfflineDemoAdapter` for zero-backend stakeholder previews). Enables direct packaging into Android/iOS via **Capacitor** or code-sharing with **React Native**.
3. **Anti-Dashboard Information Architecture:** Every official screen is driven by **actionable worklists, gap dossiers, and readiness states**, never static charts. Analytics endpoints compute pre-aggregated gap signals and enforce **zero citizen PII** and **minimum cell-size suppression (k ≥ 5)** on geographic heatmaps.
4. **Provider-Agnostic AI with Deterministic Fallback:** All AI features route through an internal `AIProvider` interface. If external TNAIM/LLM APIs are offline or hit token budget circuit-breakers, the system degrades gracefully to deterministic local NLP (Tamil/English lexicons, FTS5 BM25, TF-IDF cosine clustering, mathematical 0–100 priority scoring).
5. **Anti-Rot Governance Data Model:** Decouples `Position` (e.g., *District Collector, Madurai* or *Nodal Officer, Highways Division-2*) from `Person` via time-bounded `PositionAssignment`. Transfers never orphan active SLAs, directives, or historical ATRs.
6. **Eventual Consistency via Transactional Outbox:** Cross-platform linking events (`project.status_changed`, `demand.linked`, `petition.threshold_reached`, `atr.published`) are written atomically in the same SQLite transaction as the domain mutation, then dispatched idempotently by the background relay (target sync latency ≤ 5s local, ≤ 60s distributed).

---

## 3. Core Subsystem Architecture

### 3.1 Frontend Architecture (React 19 PWA)
- **Dual-Workspace `AppShell`:**
  - **Public Workspace (`/`, `/vetri/*`, `/makkal/*`, `/departments/*`):** Citizen-first Life-Event search, Vetri TN directory, Makkal Arangam petitions, 4-stage tracking breadcrumbs, bilingual Tamil/English + Voice input.
  - **Official Workspace (`/cockpit/*`, `/dossier/*`, `/nodal/*`, `/cms/*`, `/executive/*`, `/assembly/*`):** Role-gated Action Cockpit, Immediate Attention Queue, 8 Preset Gap Views, 5-Question Investigation Dossier, Nodal Officer ATR & Directive Studio, Moderation Queue, DPMU CMS.
- **State Partitioning:**
  - **TanStack Query:** All server state (projects, petitions, gaps, dossiers, ATRs, analytics) with optimistic updates for signatures and ratings.
  - **Zustand:** Client-only state (`useAuthStore`, `useA11yStore` [font scale, high contrast, lang], `useWorkspaceStore` [global cascading filters: District/Dept/Status], `useCopilotStore`, `useNotificationStore`).
- **PWA & Offline Shell:** `vite-plugin-pwa` caches app shell, Noto Sans/Tamil fonts, and static directory metadata; queues draft forms offline with clear sync indicators.

### 3.2 Backend Architecture (Python FastAPI)
- **Request Pipeline:** `SecurityHeadersMiddleware` (`HSTS`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `CSP`) -> `RequestId & AuditMiddleware` -> `RateLimitMiddleware` -> `Auth & RBAC/ABAC Dependency` -> `Router` -> `Service Layer` -> `Repository Layer (SQLAlchemy 2.0)`.
- **Background Workers (In-Process Asyncio / FastAPI Lifespan):**
  1. **Outbox Event Dispatcher:** Processes `outbox_events` every 2s -> updates unified threads, triggers notifications, pushes CM Dashboard webhooks.
  2. **SLA & Auto-Archive Scheduler:** Runs hourly/on-demand -> transitions projects `completed_at <= NOW() - 365 days` to `Archived` (read-only); escalates breached SLAs (`Nodal -> HoD -> Secretary -> CMO`).
  3. **Gap & Data Hygiene Scanner:** Runs periodically / on data mutation -> recomputes 6-vector gap findings, root-cause clusters, and data-quality exceptions.

### 3.3 Cross-Platform Linking Layer
- Guarantees **G.O.(Ms) No. 31** interoperability between Vetri TN and Makkal Arangam:
  1. **Project Index Sync:** Makkal Arangam composer queries `/api/v1/linking/projects/search?q=` (FTS5 bilingual) to tag any active Vetri TN scheme/project/asset.
  2. **Inherited Ownership:** Tagging a project automatically sets `demand.department_id = project.department_id` and routes to the owning `Position` (Nodal Officer).
  3. **Bidirectional Deep-Linking:** Every Makkal Arangam demand renders a live linked Vetri TN Project Card; every Vetri TN Project Detail page renders a **Unified Project Feedback Thread** merging Vetri comments/ratings + linked Makkal Arangam demands + published ATRs.
  4. **Status Broadcast:** When DPMU updates a Vetri TN project (`Ongoing -> Completed` or `Completed -> Archived`), an Outbox event notifies all linked commenters and petition signatories (deduplicated).

---

## 4. Security, Privacy & Compliance Architecture

| Requirement | Implementation Architecture |
|---|---|
| **GIGW 3.0 & WCAG 2.1/2.2 AA** | Persistent Top Utility Bar (`Skip to Main`, `A- / A / A+`, `High Contrast`, `தமிழ் / English`), semantic landmarks, ARIA live regions for AI/toast updates, ≥4.5:1 contrast, ≥44×44px touch targets, full keyboard tab order. |
| **DPDP Act 2023** | Versioned consent records (`consent_logs`), per-entity Data Fiduciary tags, tokenized `kyc_verified_hash` (SHA-256 salted — **zero raw Aadhaar numbers stored**), citizen data export/correction/erasure endpoints, public PII masking. |
| **ABAC PII Masking** | Phone/email/CUG numbers masked by role (`PUBLIC` sees office/reception only; `NODAL/COLLECTOR` sees scoped district/dept contacts; `CMO/CS` sees unredacted CUG with every reveal logged in `audit_logs`). |
| **CERT-In & VAPT Readiness** | Parameterized SQLAlchemy queries (zero SQLi), strict Pydantic validation, file-upload MIME/size/extension validation, immutable append-only `audit_logs` (180+ day retention), structured JSON security logs for SIEM export. |
| **Signature Fraud Defense** | `UNIQUE(demand_id, user_id)` DB constraint + verified e-KYC/TN-SSO requirement for signing + rate limiting + anomaly detection on rapid IP/device signature bursts. |

---

## 5. Deployment & Migration Architecture

```text
[ Local / AI SDLC Mode ]
  Vite Dev Server (:5173)  ──►  FastAPI Uvicorn (:8000)  ──►  SQLite 3 (./data/vetri_tn.db, WAL + FTS5)
                                     │
                                     └──► TNAIM / Gemini / Ollama API (with Local Deterministic Fallback)

[ GoTN Production Mode (TNeGA SDC / MeghRaj Cloud) ]
  CDN / WAF ──► Nginx (Static PWA) ──► FastAPI Workers (Gunicorn/Uvicorn) ──► PostgreSQL 16 + PostGIS + pgvector
                                            │                                        │
                                            ├──► Redis (Rate Limit / Signature Burst Queue)
                                            └──► Celery / Kafka (Outbox Event Bus + Notification Workers)
```

- **Zero-Rewrite DB Portability:** SQLAlchemy models avoid SQLite-only types; FTS5 & vector queries are isolated behind `SearchRepository` and `VectorRepository` interfaces that swap cleanly to PostgreSQL `tsvector` + `pgvector` + PostGIS.
- **Mobile Packaging Path:** Frontend builds as a standard SPA/PWA; adding `@capacitor/core` wraps the exact same React bundle for Google Play / App Store with native push notifications and biometric lock.
