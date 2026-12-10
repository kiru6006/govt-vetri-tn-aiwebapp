# 11 — Architecture Decision Records (ADRs), CERT-In Runbook & Traceability

**Mandate:** G.O.(Ms) No. 31 · Government of Tamil Nadu (TNeGA / TNAIM / Mudhalvarin Mugavari / DeG)

---

## 1. Architecture Decision Records (ADRs)

### ADR-001: Frontend Stack (React 19 + Vite PWA vs Angular + ag-grid)
- **Context:** `Vetri_TN_Antigravity_BRD_FINAL.md` §13.2 recommends Angular standalone + ag-grid/ag-charts; `Vetri_TN_Gap_Analysis_and_Next_Build_Prompt.md` constraint #4 and `Vetri_TN_Final_Expert_Design_and_Gap_Analysis.md` §26.2 require preserving the working React 19 + TypeScript + Vite PWA stack unless formal GoTN sign-off mandates a rewrite.
- **Decision:** Retain **React 19 + TypeScript + Vite 6 + Tailwind CSS + TanStack Query + Zustand + Capacitor** with decoupled `/src/services/api/` transport. Zero business logic lives in UI components.
- **Status:** `ACCEPTED (Pending formal TNeGA sign-off for Phase II/III production procurement)`

### ADR-002: Database Portability (SQLite 3 WAL/FTS5 -> PostgreSQL 16 + PostGIS + pgvector)
- **Decision:** Use SQLAlchemy 2.0 ORM over SQLite 3 (WAL mode, `foreign_keys=ON`, FTS5 with `remove_diacritics 0` for Tamil vowel signs) for zero-setup AI SDLC and local dev; isolate full-text and vector search so production swaps `DATABASE_URL` to PostgreSQL 16 + PostGIS + `pgvector` without rewriting domain services.

### ADR-003: Feature Flags, Demo Provenance & SLA Honesty
- **Decision:** All unconfirmed policy switches (`GUEST_SUBMISSION_ENABLED`, `AADHAAR_EKYC_ENABLED`, `EMAIL_ENABLED`, `WHATSAPP_ENABLED`, `ASSEMBLY_EXPORT_ENABLED`) default `FALSE` in `feature_flags`. Startup fails hard (`RuntimeError`) if `APP_ENV=production` with demo role switcher or fixed dev OTP enabled. All seeded rows carry `is_demo=True`. Statutory SLA values display `"SLA not confirmed (Q-003)"` until confirmed in `SLAConfiguration`.

---

## 2. CERT-In 6-Hour Cyber Incident Response Runbook
1. **Detection & Logging (`T+0m`):** Security/privacy anomaly logged via `POST /api/v1/admin/breaches` (automatically calculates statutory `cert_in_due_at = detected_at + 6 hours` and writes hash-chained `AuditLog`).
2. **Containment (`T+30m`):** Disable affected feature flags via `PUT /api/v1/admin/feature-flags/{key}`; revoke compromised tokens; inspect `GET /api/v1/admin/audit-logs`.
3. **CERT-In & DPDP Notification (`<= T+6h`):** Export incident summary + hash-chained audit slice to CERT-In (`incident@cert-in.org.in`) and Designated Data Protection & Grievance Officer (`grievance.vetri@tn.gov.in`).
4. **Post-Incident Review (`T+48h`):** Record root cause and corrective directives in `/official/accountability` (Executive Decision Register).

---

## 3. DPDP Act 2023 Data Fiduciary Matrix

| Platform Component | Data Fiduciary | PII Stored | Safeguards |
|---|---|---|---|
| **Vetri TN Citizen Engagement & Makkal Arangam** | Mudhalvarin Mugavari Dept | Masked mobile, salted `kyc_verified_hash` (never raw Aadhaar), consent ledger | `/privacy-rights` Data Principal portal (30d SLA), ABAC PII masking, audited reveal |
| **GoTN Central Portal & Secretariat Microsites** | Directorate of e-Governance (DeG) | Official position/contact directory | Public reception masking; CUG reveal logged in `audit_logs` |
| **Departmental Schemes, Projects & G.O.s** | Respective Secretariat / Line Dept (DPMU) | Zero citizen PII | Bilingual publish gate (`422 BILINGUAL_REQUIRED`), version rollback |

---

## 4. Requirement Traceability Matrix (BRD `F-01`..`F-12` & Open Questions)

| BRD Area | Implemented Modules & Endpoints | Automated Tests |
|---|---|---|
| **F-01 Identity, RBAC & Auth** | `auth.py`, `compliance_admin.py` (OTP, Non-Aadhaar, Tokenized e-KYC, 10 roles, prod startup guard) | `test_phase_a_compliance.py` |
| **F-02 Vetri TN & KYG Directory** | `vetri.py`, `phase_b_analytics_admin.py` (38 districts, 4-tier hierarchy, 365d Archive Mode, Assets/Services/GOs) | `test_api.py`, `test_phase_b.py` |
| **F-03 Makkal Arangam & Uploads** | `makkal.py`, `compliance_admin.py` (MIME/size/SHA-256 quarantine upload, rate limit, state machine `409`) | `test_api.py`, `test_phase_a_compliance.py` |
| **F-04 People's Forum 10K / 5L** | `makkal.py`, `phase_b_analytics_admin.py` (`UNIQUE` sig dedup, live 10K/5L escalation, flag-gated assembly export) | `test_api.py`, `test_phase_b.py`, `offlineAdapter.test.ts` |
| **F-05 Workflow, SLA & ATR** | `workflow_cms_ai.py`, `phase_c_accountability.py` (SLA honesty Q-003, mandatory ATR before closure, 7-stage directives) | `test_api.py`, `test_phase_c.py` |
| **F-06 AI Moderation, RAG & Copilot** | `ai/engine.py`, `ai/provider.py` (Art. 19 whitelist, PII redact, Active G.O. RAG, Gemini 2.0 + fallback, drift metrics) | `test_ai_regression.py`, `test_phase_d_eval_and_load.py` |
| **F-07 Cross-Platform Linking** | `linking.py`, `OutboxEvent` + `/integration/outbox/{id}/replay` | `test_api.py`, `test_phase_b.py` |
| **F-08 Notifications & Prefs** | `NotificationPreference`, deduplicated alerts, flag-gated Email/WhatsApp | `test_ai_regression.py`, `test_phase_b.py` |
| **F-09 Executive Analytics & Export** | `ExecutiveAnalyticsPage`, `metrics_dictionary`, `<5` geo suppression, audited CSV export | `test_phase_b.py` |
| **F-10 DPMU CMS & Versioning** | `DPMUCmsPage`, CSV bulk upload, `ContentPageVersion` rollback, bilingual publish gate | `test_ai_regression.py`, `test_phase_b.py` |
| **F-11 Admin, Flags & Audit** | `AdminConsolePage`, `FeatureFlag`, hash-chained `AuditLog`, CERT-In 6h breach register | `test_phase_a_compliance.py` |
| **F-12 GIGW 3.0 & WCAG 2.1 AA** | `AppShell` (Skip, A-/A/A+, AAA High Contrast, EN/TA, `>=4.5:1` contrast, DPDP footer) | `vite build`, `offlineAdapter.test.ts` |
| **Expert Accountability Graph** | `AccountabilityHubPage`, Cross-Dept Blockers (`409 EVIDENCE_REQUIRED`), Decision Register, Data Sources, Field Verification, 8-Dim Project Health | `test_phase_c.py` |

**Open Policy Questions Tracked as Configurable Flags (Not Hardcoded):** `Q-003` (Statutory SLA durations -> `SLAConfiguration.is_confirmed`), `Q-004` (Aadhaar vs Non-Aadhaar -> `AADHAAR_EKYC_ENABLED`), `Q-009` (WhatsApp -> `WHATSAPP_ENABLED`), `Q-012` (5L Assembly export -> `ASSEMBLY_EXPORT_ENABLED`).
