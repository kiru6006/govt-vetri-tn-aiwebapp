# 01 — Master Business Requirements Document (BRD)

**Platform:** Vetri Tamil Nadu & Makkal Arangam (People's Forum)  
**Statutory Mandate:** G.O.(Ms) No. 31, Artificial Intelligence, Information Technology & Digital Services (C1) Department, Government of Tamil Nadu (dated 24.11.2026)  
**Consolidated From:** All 4 GoTN/TNeGA BRDs, Final Antigravity BRD, Expert Design & Gap Analysis, and Role-Aware Build Specs (v3 & v4).

---

## 1. Executive Mandate & Governance

1. **Dual Interoperable Platforms:**
   - **Vetri Tamil Nadu:** Unified GoTN & KYG departmental portal, `Department -> Scheme -> Project -> Asset` directory across all 38 Tamil Nadu districts, e-Services, Government Orders (G.O.s), citizen evaluations (Support/Oppose + 1–5★ ratings), and the Official Problem-Solving Action Cockpit.
   - **Makkal Arangam (People's Forum):** Direct citizen-to-Government demands, grievances, ideas, and verified signature-based petition escalations.
2. **Institutional Roles & Data Fiduciaries:**
   - **Mudhalvarin Mugavari Dept:** Project Nodal Dept & Data Fiduciary for citizen engagement & Makkal Arangam.
   - **Directorate of e-Governance (DeG):** Owner & Data Fiduciary for GoTN central portal & cybersecurity compliance.
   - **TNeGA:** End-to-end execution agency; **TNAIM:** AI & Knowledge Partner.
   - **Secretariat & Line Depts (DPMUs):** Own departmental schemes, G.O.s, and data feeds (with CSV bulk-upload fallback).
   - **Legislative Assembly Secretariat:** Procedural examination workflow owner for 5,00,000-signature petitions.

---

## 2. Core Functional Requirements (`F-01` – `F-12`)

| ID | Requirement Area | Mandatory Specification & Business Rules |
|---|---|---|
| **F-01** | **Identity, Auth & 11-Role RBAC/ABAC** | Public read-only browsing allowed; write actions require authentication (Anti-Anonymity Policy). Supports Mobile OTP, Tokenized Aadhaar e-KYC / TN-SSO (`kyc_verified_hash` — **zero raw Aadhaar stored**), and Non-Aadhaar verification fallback (`AADHAAR_EKYC_ENABLED` flag). 11 distinct roles with default-deny capability checks and strict district/department scope isolation (zero query-param bypass). |
| **F-02** | **Vetri TN & KYG Directory** | 4-level hierarchy (`Department -> Scheme -> Project -> Asset`), e-Services, and Active/Superseded G.O.s across all 38 TN districts. **365-Day Auto-Archive Rule:** projects completed >1 year ago automatically switch to read-only Archive Mode (`409 ARCHIVED_READ_ONLY`). |
| **F-03** | **Makkal Arangam & Secure Uploads** | Citizen demands with mandatory `Desired Outcome`, optional **Verified-Identity Pseudonymous Public Display**, DPDP consent (never pre-ticked — ETH-04), rate limiting, and secure attachment uploads (PDF/JPG/PNG, 5MB cap, SHA-256, quarantine-by-default malware scan gate). |
| **F-04** | **10K / 5L Signature Escalation Engine** | `UNIQUE(demand_id, user_id)` enforces 1 verified signature per citizen. **Tier 1 (10,000 signatures):** *"Taken Up for Government Consideration"*. **Tier 2 (5,00,000 signatures):** *"Escalated to Legislative Assembly Secretariat (1-Day Discussion)"* (procedural examination; export gated by `ASSEMBLY_EXPORT_ENABLED`). |
| **F-05** | **Workflow, SLA Honesty & ATR** | Strict 14-state submission machine (`409` + audit on invalid transition) mapped to 4 citizen stages. Hard gate: **cannot close without published ATR**. Citizens can confirm closure or dispute/reopen (`FAKE_CLOSURE`). **SLA Honesty (`Q-003`):** never fabricate statutory SLA days — show *"SLA pending GoTN confirmation (Q-003)"* unless `SLAConfiguration.is_confirmed=True`. |
| **F-06** | **AI Moderation, Ask Vetri AI & Gap Engine** | Pre-publication bilingual (EN / தமிழ் / Tanglish) moderation with **Art. 19(1)(a) Free-Speech Whitelist** (policy criticism never blocked; auto-reject strictly limited to threats, obscenity, hate speech + 7-day appeal). Accidental Aadhaar numbers auto-redacted (`[REDACTED-ID]`). Scoped **Ask Vetri AI** with Active-only G.O. RAG, structured provenance (`claims[]`, `unknowns[]`, `model_disclaimer`), prompt-injection sanitization, neutral audit language, and 6-vector Gap Highlighter. |
| **F-07** | **Cross-Platform Linking & Outbox** | Autocomplete Vetri TN project tag picker inside Makkal Arangam composer -> auto-inherits `department_id` & Nodal Position -> renders bidirectional cards & Unified Project Feedback Thread -> Transactional Outbox with replay/DLQ emits deduplicated status-change alerts. |
| **F-08** | **Notifications & Preferences** | Per-citizen channel preferences (`in_app`, `sms`, `email`, `whatsapp`), TRAI DLT compliance, feature-flagged Email/WhatsApp, deduplication keys. |
| **F-09** | **Executive Analytics & Audited Exports** | Role-scoped zero-PII Executive Analytics (`AN-001..AN-007` Metric Dictionary), 38-district gap matrix with `<5` cell privacy suppression, audited CSV export (`EXPORT_EXECUTED`). |
| **F-10** | **DPMU CMS & Versioning** | Project status updates, CSV bulk importer, G.O. RAG indexer, `ContentPageVersion` rollback, and **Bilingual Publish Gate** (`422 BILINGUAL_REQUIRED` if EN/TA missing). |
| **F-11** | **Admin Governance, Flags & Audit** | Feature Flag service, append-only **SHA-256 hash-chained `AuditLog`**, CERT-In 6-hour Breach Register, DPDP Data Principal Rights (`/privacy-rights` + footer Grievance Officer), Production Startup Guard (`APP_ENV=production` blocks demo mode), and `is_demo` data provenance tagging. |
| **F-12** | **GIGW 3.0 & WCAG 2.1 AA Accessibility** | Persistent top utility bar (`Skip to Main`, `A-/A/A+`, AAA High Contrast, instant `தமிழ் / English`), ≥4.5:1 contrast (`#92400E`, `#166534`), Noto Sans + Noto Sans Tamil, keyboard navigation, mobile-first 320px–1440px+ PWA. |

---

## 3. Expert Accountability Graph & Anti-Dashboard Requirements

- **Anti-Dashboard Principle:** Official workspaces open with **Immediate Attention & Gap Queues**, **"Changed in 24h"**, **Readiness States**, and **5-Question Investigation Dossiers** — never decorative KPI walls or raw JSON dumps.
- **Anti-Rot Position Graph:** Decouple `Position` from `Person` via `PositionAssignment` so IAS/officer transfers never orphan SLAs or accountability.
- **Cross-Department Execution:** Single lead department + co-owner tasks with evidence-gated closure (`409 EVIDENCE_REQUIRED`), Executive Decision Register, Data Source Health Register (never conflating missing data with departmental failure), Mobile Geo-Tagged Field Verification, and 8-Dimension Project Health.

---

## 4. Open Policy Questions Handled via Configurable Flags

| Ref | Policy Decision Pending GoTN | Built-In Architectural Handling |
|---|---|---|
| **Q-003** | Statutory SLA durations per department/category | `SLAConfiguration.is_confirmed=False` -> UI honestly displays `"SLA pending GoTN confirmation (Q-003)"` |
| **Q-004** | Aadhaar e-KYC vs Non-Aadhaar verification | `AADHAAR_EKYC_ENABLED=False` -> Non-Aadhaar Voter/Ration/Passport tokenized path active |
| **Q-009** | WhatsApp Business notification approval | `WHATSAPP_ENABLED=False` feature flag |
| **Q-012** | Phase III Legislative Assembly 5L export schema | `ASSEMBLY_EXPORT_ENABLED=False` feature flag (`403` until enabled) |
