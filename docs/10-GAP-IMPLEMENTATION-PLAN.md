# 10 — Phased Gap Implementation Plan (Reconciled Against Final BRD & Expert Audit)

**Source Audits:** `Vetri_TN_Antigravity_BRD_FINAL.md`, `Vetri_TN_Final_Expert_Design_and_Gap_Analysis.md`, `Vetri_TN_Gap_Analysis_and_Next_Build_Prompt.md`  
**ADR-001 Stack Decision:** Retain React 19 + TypeScript + Vite PWA + Python FastAPI + SQLite (Postgres 16 ready) per `Next Build Prompt` constraint #4 and Expert §26.2; Angular/ag-grid swap deferred pending formal GoTN ADR sign-off.

---

## Phase A — Production Safety, Compliance, Accessibility & Auth Hardening (P0)
1. **Production Startup Guard:** Fail startup if `APP_ENV=production` with demo role switcher or fixed OTP enabled; hide demo UI in prod builds.
2. **`is_demo` Data Provenance:** Tag all seeded records `is_demo=True`, block prod publishing/export of demo records (`403 DEMO_DATA_BLOCKED`), render persistent bilingual `"DEMO / SEED DATA"` banner.
3. **SLA Honesty (`Q-003`):** Stop presenting unconfirmed statutory SLA durations as fact; show `"SLA not confirmed (Q-003)"` when `SLAConfiguration.is_confirmed=False`.
4. **WCAG 2.1 AA Hardening:** Upgrade amber/emerald contrast to ≥4.5:1 (`#92400E`, `#166534`), wrap animations in `motion-safe:`, pair status badges with icons.
5. **Feature Flag Service:** DB-backed `FeatureFlag` table (`GUEST_SUBMISSION_ENABLED`, `AADHAAR_EKYC_ENABLED`, `EMAIL_ENABLED`, `WHATSAPP_ENABLED`, `ASSEMBLY_EXPORT_ENABLED`) with `SUPER_ADMIN` CRUD + `AuditLog`.
6. **Security Baseline:** Rate limiting on `/auth/*` & `/makkal/*` POSTs; secure attachment upload (`POST /api/v1/makkal/attachments`) with MIME allow-list, 5MB limit, SHA-256, and pluggable `MalwareScanner` stub (`QUARANTINED` default).
7. **DPDP Act 2023 Rights, Grievance Officer & Breach Register:** `DataPrincipalRequest` (`ACCESS|CORRECTION|ERASURE|GRIEVANCE`), `BreachIncident` (CERT-In 6-hour SLA), Grievance Officer footer on every page, `/privacy-rights` citizen portal.
8. **Append-Only Hash-Chained Audit Log Viewer:** `prev_hash`/`entry_hash` on `AuditLog` + `GET /api/v1/admin/audit-logs` + `/official/admin` Audit Viewer.
9. **Auth & State-Machine Hardening:** Non-Aadhaar verification path when `AADHAAR_EKYC_ENABLED=false`, `GET /api/v1/auth/activity`, strict submission state transition validator (`409` + `AuditLog`).

## Phase B — GO 3(d) Executive Analytics, Missing Public/Citizen Pages, Admin Console & AI Provenance (P1)
1. **Role-Scoped Executive Analytics (`/official/executive`):** `metrics_dictionary.py` (`AN-001..AN-015`), role-scoped KPIs, 38-district gap view with `<5` suppression, audited CSV/PDF exports (`EXPORT_EXECUTED`).
2. **Citizen Portal Pages:** `/citizen/dashboard`, `/citizen/profile` (notification preferences + account activity).
3. **Public Directories & Legal/Help:** `/assets`, `/services`, `/orders`, `/about`, `/help`, `/accessibility`, `/privacy`, `/terms`.
4. **Admin Config Console (`/official/admin`):** Feature Flags, SLA Config, AI Config, Outbox/DLQ Integration Monitor + Replay, DPDP & Breach Queue, Audit Viewer, Quota Guardrails.
5. **CMS Versioning & Bilingual Gate:** `ContentPageVersion` + rollback + `422 BILINGUAL_REQUIRED` if EN/TA missing.
6. **AI Provenance & Drift Dashboard:** `model_version` + `input_hash` on `ModerationResult` + `/api/v1/ai/moderation/drift-metrics`.
7. **Campaign Validity Window & Flag-Gated Assembly Export:** `campaign_end_date` (`409 CAMPAIGN_EXPIRED`) + `GET /api/v1/workflow/assembly/{id}/export`.

## Phase C — Expert Accountability Graph, Evidence Framework & Cross-Dept Execution (P1)
1. **Evidence Provenance (`E1–E6`) & Finding Confidence States:** `EvidenceRecord` + `confidence_state` (`VERIFIED`, `DATA_INCOMPLETE`, `STALE_DATA`, `AI_INFERRED_NOT_VERIFIED`) + mandatory administrative disclaimer.
2. **12 Additional Gap Detectors (`GAP-07..GAP-18`) & 6-Component Explainable Priority Score.**
3. **Cross-Department Blocker Case Management (`/official/blockers`):** Single lead dept + co-owner tasks + evidence-gated closure.
4. **Directive Evidence-Based Closure (`409 EVIDENCE_REQUIRED`) & Executive Decision Register (`/official/decisions`).**
5. **Data Source Register & Reconciliation Cockpit (`/official/data-quality`).**
6. **Mobile-First Field Verification & Explicit Offline Sync States (`/official/field-verification`).**
7. **8-Dimension Project Health Grid + Executive Briefing & Review Meeting Mode (`/official/briefing`).**

## Phase D — Bilingual AI Eval Suite, 5L Load Test, CI Hardening & Governance Docs (P2)
1. Labelled bilingual moderation evaluation dataset (`backend/tests/eval/moderation_eval_set.jsonl`) + precision/recall/F1 runner.
2. 5-Lakh burst endorsement load test script (`backend/tests/load_test_5l.py`).
3. Governance & ADR Pack (`docs/11-ADR-AND-GOVERNANCE.md`: ADR-001, CERT-In 6h Runbook, DPIA/Fiduciary Matrix, Requirement Traceability Matrix) + updated `docs/09-IMPLEMENTED-FEATURES.md`.
