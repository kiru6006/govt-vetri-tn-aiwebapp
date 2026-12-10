# 03 — Implementation Inventory, Traceability & Stakeholder Walkthrough

**Live Interactive Demo (GitHub Pages):** https://kiru6006.github.io/govt-vetri-tn-aiwebapp/  
**CI & Deployment Pipeline:** https://github.com/kiru6006/govt-vetri-tn-aiwebapp/actions

---

## 1. Automated Verification Scorecard

| Suite | Result | Coverage Highlights |
|---|---|---|
| **Backend + AI Eval + Role Tests (`pytest`)** | **25 / 25 PASSED** | Auto-archive `409`, Art. 19 moderation (`>=95%` precision/recall, `0%` criticism FP), Aadhaar `[REDACTED-ID]`, live 10K & 5L escalation + dedup, prod startup guard, Feature Flags, hash-chained `AuditLog`, MIME/size quarantine upload, DPDP + CERT-In 6h breach, strict demand & directive state machines (`409`), CMS bilingual gate (`422`) + rollback, Cross-Dept evidence closure (`409`), Collector/Nodal query-param scope-bypass denial (`403`), `CONTENT_ADMIN` vs `DPMU`, `LA_SECRETARIAT` isolation, scoped Copilot provenance + prompt-injection defense, 38 TN districts. |
| **Frontend Tests (`vitest`)** | **6 / 6 PASSED** | 38 TN districts, 1-year Archive guard, live 10K/5L escalation + dedup, Action Cockpit + 5-Q Dossier, 11-role landing route routing & least-privilege capability checks. |
| **Production Build (`tsc -b && vite build`)** | **CLEAN (0 errors)** | Vendor-split (`react`, `query`, `i18n`, main `~120 kB` gzipped), PWA `sw.js` + `manifest.webmanifest` generated, Capacitor Android/iOS config ready. |

---

## 2. Requirement Traceability Matrix (`F-01` – `F-12`)

| BRD ID | Implemented Backend | Implemented Frontend |
|---|---|---|
| **F-01 Identity & 11-Role Policy** | `policy.py`, `auth.py`, `compliance_admin.py` | `policy.ts`, `AppShell.tsx`, `RouteGuard`, `/forbidden` |
| **F-02 Vetri TN & KYG (38 Districts)** | `vetri.py`, `phase_b_analytics_admin.py` | `HomePortal`, `VetriDirectory`, `ProjectDetail`, `DepartmentsKYG`, `PublicDirectoriesPage` |
| **F-03 Makkal Arangam & Uploads** | `makkal.py`, `compliance_admin.py`, `middleware.py` | `MakkalForum`, `PetitionDetail`, `SignatureMilestoneBar` |
| **F-04 10K / 5L Escalation Engine** | `makkal.py`, `workflow_cms_ai.py`, `phase_b_analytics_admin.py` | `SignatureMilestoneBar`, `AssemblyQueue` |
| **F-05 Workflow, SLA Honesty & ATR** | `workflow_cms_ai.py`, `phase_c_accountability.py` | `NodalWorkspace`, `GapDossierPage`, `SLATimer` |
| **F-06 Ask Vetri AI, Moderation & Gaps** | `ai/engine.py`, `ai/provider.py`, `cockpit.py` | `AskVetriAIPage`, `FloatingVetriCopilot`, `ActionCockpit`, `ModerationDesk` |
| **F-07 Cross-Platform Linking** | `linking.py`, `OutboxEvent` + Replay | Project Tag Picker, Unified Project Thread, Notification Bell |
| **F-08 Notifications & Prefs** | `phase_b_analytics_admin.py` | `CitizenDashboardPage`, Notification Bell |
| **F-09 Executive Analytics & Exports** | `phase_b_analytics_admin.py`, `cockpit.py` | `ExecutiveAnalyticsPage`, 38-District Zero-PII Gap Matrix |
| **F-10 DPMU CMS & Versioning** | `workflow_cms_ai.py`, `phase_b_analytics_admin.py` | `DPMUCmsPage` (draft-only guard for `CONTENT_ADMIN`) |
| **F-11 Admin, Flags, DPDP & Audit** | `compliance_admin.py`, `core/audit.py` | `AdminConsolePage`, `PrivacyRightsPage`, Footer Grievance Officer |
| **F-12 GIGW 3.0 & WCAG 2.1 AA** | Security headers middleware | GIGW Utility Bar (`Skip`, `A-/A/A+`, AAA High Contrast, `தமிழ்/EN`) |
| **Expert Accountability Graph** | `phase_c_accountability.py` | `AccountabilityHubPage` (Blockers, Decisions, Data Sources, Field Verification, 1-Page Brief) |

---

## 3. Production Swap-In Boundaries

| Capability | Current Local / GitHub Pages Mode | GoTN Production Swap-In |
|---|---|---|
| **Database** | SQLite 3 (WAL + FTS5) / `localStorage` static adapter | Set `DATABASE_URL` to PostgreSQL 16 + PostGIS + `pgvector` |
| **AI / LLM** | Gemini 2.0 Flash REST adapter + deterministic fallback | Set `AI_PROVIDER=gemini` & `GEMINI_API_KEY` (or TNAIM vLLM) |
| **Identity** | Dev OTP + Non-Aadhaar + Demo Role Switcher | Set `APP_ENV=production`, disable demo flags, plug TN-SSO / UIDAI e-KYC |
| **Notifications** | In-app feed + Transactional Outbox | Attach TRAI DLT SMS & approved WhatsApp workers |

---

## 4. 5-Minute Stakeholder Walkthrough

1. **Public Citizen & Ask Vetri AI (`/` & `/ask-ai`):** Test GIGW 3.0 bar (`A+`, `High Contrast`, `தமிழ்`), click **Ask Vetri AI**, and run any default prompt to see grounded claims, Active G.O. citations, and direct action buttons.
2. **Vetri TN Auto-Archive & Unified Thread (`/vetri`):** Open `VTN-PRJ-2024-099` (Read-Only >1-yr Archive Mode) and `VTN-PRJ-2026-001` (92% financial vs 64% physical gap + unified thread).
3. **Makkal Arangam 10K & 5L Live Escalation (`/makkal`):** Switch role to **`Verified Citizen (e-KYC)`** -> test Tanglish AI Normalizer & Duplicate Guard -> endorse `MA-2026-000101` (`9,999 → 10,000` Govt Consideration) and `MA-2026-000103` (`4,99,999 → 5,00,000` Legislative Assembly 1-Day Debate).
4. **Role-Aware Official Workspaces:**
   - Switch to **`District Collector (Madurai)`** -> lands on `/official/cockpit` locked to Madurai (`ScopeBanner` visible) -> open structured **5-Q Investigation Dossier** (zero raw JSON).
   - Switch to **`CMO / Executive Viewer`** -> lands on `/official/executive` -> test audited CSV export & `/official/accountability` (Cross-Dept Blockers, Decision Register, Data Source Health, Field Verification).
   - Switch to **`Content Admin (Draft Only)`** -> lands on `/official/cms` in draft-only mode (publish controls hidden).
   - Switch to **`Super Admin (TNeGA)`** -> lands on `/official/admin` -> toggle Feature Flags, inspect SHA-256 Hash-Chained Audit Logs, and test CERT-In 6h Breach Register.
