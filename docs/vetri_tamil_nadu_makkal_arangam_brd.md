# Business Requirements Document (BRD)
## Vetri Tamil Nadu Website & Makkal Arangam (People's Forum)

**Document Version:** 1.0  
**Date:** 10 December 2026  
**Authorising Order:** G.O.(Ms) No. 31, Artificial Intelligence, Information Technology and Digital Services (C1) Department, dated 24.11.2026  
**Target Delivery:** Responsive Web Application (PWA) — Phase 1 | Mobile App (iOS & Android) — Future Phase (API-First Architecture)

---

## 1. Executive Summary

This Business Requirements Document (BRD) defines the complete functional, non-functional, architectural, governance, and financial requirements for the **Vetri Tamil Nadu WebPortal**, **Makkal Arangam (People's Forum)**, and the **revamped Government of Tamil Nadu (GoTN) Website ecosystem**.

The initiative operationalises the Tamil Nadu Budget Session 2026–27 announcement (25.08.2026) and the Vetri Tamilagam Vision Document directives (`11-10-B-2 (417)` and `10-10-B-1 (416)`). It establishes an AI-native, bilingual (Tamil & English), unified citizen engagement ecosystem that enables:
1. **Vetri Tamil Nadu:** Citizens share ideas, express support/opposition to government schemes, and periodically evaluate public services.
2. **Makkal Arangam (People's Forum):** Citizens submit direct demands and grievances, gather digital endorsements, and trigger formal Government consideration (at 10,000 signatures) or a dedicated one-day Legislative Assembly discussion (at 5,00,000 signatures).
3. **Unified GoTN & Departmental Portal:** A modernised central repository of schemes, e-services, and grievance redressal, unifying all Secretariat, Line Department, and "Know Your Government" (KYG) websites under a single standardised template.

| Parameter | Details |
| :--- | :--- |
| **Project Name** | Vetri Tamil Nadu Website & Makkal Arangam (People's Forum) |
| **Proposal Reference** | CEO, TNeGA Letter No. Eng-1/4417715/2026-1/TNeGA, dated 30.09.2026 |
| **Executing Agency** | Tamil Nadu e-Governance Agency (TNeGA) |
| **Sanctioned CapEx (Year 1)** | ₹2,00,00,000 (₹2.00 Crore) |
| **Sanctioned OpEx (FY 2027–28 onwards)** | ₹1,20,00,000 (₹1.20 Crore) per annum |
| **Delivery Timeline** | 300 days (3 build phases) + 5 years Operations & Maintenance (O&M) |

---

## 2. Governance, Stakeholders & Data Fiduciary Matrix

| Agency / Entity | Designated Role | Key Responsibilities |
| :--- | :--- | :--- |
| **Mudhalvarin Mugavari Dept. / Public Dept.** | Project Nodal Department & Data Fiduciary | Nodal Department and Data Fiduciary for Vetri Tamil Nadu and Makkal Arangam. |
| **Directorate of e-Governance (DeG)** | Project Owner & Coordinator | Project Owner and Data Fiduciary for the GoTN website; coordinates Secretariat websites; oversees cybersecurity and compliance; draws and disburses funds to TNeGA. |
| **Tamil Nadu e-Governance Agency (TNeGA)** | Execution Agency | End-to-end software design, development, integration, testing, pilot roll-out, and technical execution. |
| **Secretariat & Line Departments (via DPMUs)** | Departmental Data Fiduciaries | Data Fiduciaries for respective departmental websites; maintain and update GOs and scheme data during O&M; fund and expose departmental data feeds/APIs. |
| **Tamil Nadu Artificial Intelligence Mission (TNAIM)** | AI & Knowledge Partner | Provides AI tools, LLM/NLP tokens, and AI domain advisory. |
| **Legislative Assembly Secretariat** | Escalation Stakeholder | Onboards the legislative workflow for handling citizen demands crossing the 5-lakh signature threshold. |

**Review & Oversight Cadence:**
* **Strategic Oversight:** DiTN Monitoring Committee (based on Apex IT Committee decisions).
* **Monthly Review:** Project Steering Committee (SLA compliance & citizen engagement metrics).
* **Quarterly Review:** Additional Chief Secretary / Chief Secretary (IT).

---

## 3. Project Scope

### In-Scope
* Two independent, interoperable digital platforms (**Vetri Tamil Nadu** and **Makkal Arangam**) connected via a common API/event linking layer.
* Responsive Progressive Web Application (PWA) supporting all screen sizes (mobile, tablet, laptop, desktop), engineered with a headless/API-first backend to seamlessly support native/cross-platform mobile apps (iOS & Android) in the next phase.
* Revamped Government of Tamil Nadu (GoTN) central website and uniform website template for all Secretariat and Line Departments.
* Consolidation of existing "Know Your Government" (KYG) departmental websites into one unified viewer.
* Bilingual (Tamil & English) AI/NLP content moderation, automated Nodal Officer routing, and SLA-driven Action Taken Reports (ATRs).
* Executive & Analytics Dashboard coordinated with the CM Dashboard.
* Security Audit, VAPT, GIGW 3.0 & WCAG 2.1 AA certification, and Year-1 Cloud/SMS infrastructure.

### Out-of-Scope
* Development of custom backend applications or API services for individual line department schemes (to be built and funded by respective departments).
* Year-2 onwards operational consumption charges (SMS/WhatsApp gateway, cloud hosting, AI tokens) under the initial ₹2.00 Crore CapEx (funded separately from FY 2027–28 onwards at ₹1.20 Crore/annum at actuals).

---

## 4. Functional Requirements (By Category)

### 4.1 Vetri Tamil Nadu Portal (Schemes, Assets & Citizen Feedback)
* **FR-VTN-01 (Scheme & Asset Directory):** Searchable, filterable directory of GoTN schemes, public projects, and assets with department ownership metadata, budget, location, and status.
* **FR-VTN-02 (Ideas & Scheme Feedback):** Authenticated citizens can submit ideas/suggestions to the Government and express support or opposition to specific schemes.
* **FR-VTN-03 (Periodic Public Service Evaluation):** Structured rating and review module for citizens to periodically evaluate public services.
* **FR-VTN-04 (Direct Demand Creation):** One-click action on any scheme/project page to initiate a linked citizen demand directly in Makkal Arangam.
* **FR-VTN-05 (Lifecycle & Auto-Archiving):** Track project status (e.g., Proposed, Ongoing, Completed). Completed projects automatically transition into read-only **Archive Mode** one year after completion.

### 4.2 Makkal Arangam – People's Forum (Demands & Petition Escalation)
* **FR-MA-01 (Direct Public Submissions):** Citizens can submit public demands, complaints, and requests directly to the Government, independent of elected representatives.
* **FR-MA-02 (Digital Endorsements / Signatures):** Verifiable digital signature mechanism allowing authenticated citizens to endorse active demands and view live signature progress bars.
* **FR-MA-03 (Tier-1 Escalation — 10,000 Signatures):** Automated flagging and escalation of requests endorsed by **10,000 verified citizens** to the Government for formal consideration.
* **FR-MA-04 (Tier-2 Escalation — 5,00,000 Signatures):** Automated escalation of requests endorsed by **5 lakh verified citizens** to the **Legislative Assembly Secretariat** workflow for a dedicated one-day Assembly discussion.

### 4.3 Cross-Platform Linking & Interoperability Layer
* **FR-INT-01 (Searchable Index Sync):** Synchronise a searchable index of all Vetri Tamil Nadu projects and schemes into Makkal Arangam via secure APIs/event feeds.
* **FR-INT-02 (Bidirectional Project Tagging):** When composing a post/demand on Makkal Arangam, citizens can search and tag a Vetri Tamil Nadu project/scheme, rendering a live hyperlink back to the asset/project page.
* **FR-INT-03 (Aggregated Feedback Threads):** All posts, demands, and comments linked to a project are aggregated into a unified project-wise feedback thread, viewable on both platforms.
* **FR-INT-04 (Inherited Ownership Routing):** Linked posts automatically inherit department ownership from the Vetri Tamil Nadu record and route directly to the owning department's Nodal Officer.
* **FR-INT-05 (Status Change Notifications):** Citizens who commented on or endorsed a project receive automated notifications when its status changes (e.g., Ongoing → Completed).

### 4.4 AI/NLP Moderation, Routing & ATR Workflow
* **FR-AI-01 (Pre-Indexing AI Moderation):** Every submission (idea, comment, review, rating, demand) passes through an AI/NLP content moderation and profanity filter (Tamil & English) before public indexing.
* **FR-AI-02 (Automated Departmental Routing):** Validated submissions are auto-routed to the designated Nodal Officer of the concerned department.
* **FR-AI-03 (SLA-Driven Action Taken Report):** Track departmental response times against defined SLAs and publish the Action Taken Report (ATR) directly back to the citizen.

### 4.5 Modernised GoTN Portal & Departmental Consolidation
* **FR-WEB-01 (Central Repository):** Modernised GoTN website housing all schemes, e-services, and grievance redressal links.
* **FR-WEB-02 (Uniform Departmental Template):** Reusable, theme-consistent website template for all Secretariat and Line Departments.
* **FR-WEB-03 (KYG Integration):** Integrate departmental websites built under the "Know Your Government" (KYG) scheme into the unified portal to eliminate duplication.
* **FR-WEB-04 (Decentralised DPMU CMS):** Role-based CMS allowing Departmental Project Management Units (DPMUs) to regularly publish Government Orders (GOs) and departmental updates.

### 4.6 Analytics & Executive Dashboard
* **FR-DASH-01 (Executive Views):** Dedicated dashboards for the CMO, Secretaries, HoDs, and District Collectors.
* **FR-DASH-02 (Unified KPIs):** Present combined data from both platforms:
  * AI-derived citizen sentiment analysis
  * Project-wise and scheme-wise feedback & ratings
  * Departmental SLA compliance & ATR turnaround metrics
  * Geographic heatmaps (District / Taluk / Constituency level)
* **FR-DASH-03 (CM Dashboard Coordination):** API/data integration with the Chief Minister's Dashboard.

### 4.7 Identity, Authentication & Access Management (IAM)
* **FR-IAM-01 (Multi-Modal Citizen Login):** Authenticate citizens via **Mobile OTP**, **Aadhaar e-KYC**, and **Tamil Nadu Single Sign-On (TN-SSO)**.
* **FR-IAM-02 (No Anonymous Submissions):** Public browsing is open, but anonymous/guest submissions are discouraged/restricted to prevent spam and ensure signature integrity.
* **FR-IAM-03 (Official RBAC):** Role-Based Access Control for Citizens, DPMU Content Creators/Moderators, Nodal Officers, District Collectors, HoDs, Secretaries, CMO, and Assembly Secretariat.

---

## 5. Non-Functional Requirements (NFRs)

| Category | Requirement |
| :--- | :--- |
| **Platform & Responsiveness** | Mobile-first **Progressive Web Application (PWA)** fully responsive across all screen sizes (320px mobile to 4K desktop). |
| **Mobile App Readiness** | Strictly **API-First / Headless Architecture** (REST/JSON or GraphQL) with stateless JWT/OAuth2 auth so future iOS/Android mobile apps connect to the exact same backend without rework. |
| **Bilingual Support (i18n)** | 100% bilingual UI and content framework supporting **Tamil (`ta`)** and **English (`en`)** with instant language toggle. |
| **Accessibility & Compliance** | Full compliance with **GIGW 3.0** and **WCAG 2.1 Level AA** (keyboard navigation, screen reader ARIA labels, high-contrast mode, font-size scaler). |
| **Security & Audit** | Mandatory **IT Security Audit**, **VAPT** prior to Go-Live, annual SSL renewal, rate limiting, CSRF/XSS protection, and encrypted PII storage. |
| **Scalability & Performance** | Cloud-native auto-scaling architecture capable of handling viral traffic spikes (e.g., petitions scaling rapidly toward 5 lakh signatures). |

---

## 6. Technical & Responsive Architecture Blueprint (For Antigravity Build)

This section provides direct engineering guidance for building the application in Antigravity as a responsive web app first, with clean portability to a mobile app later.

### 6.1 Recommended Stack (Web-First, Mobile-Ready)
* **Frontend (Web / PWA):** Next.js (React) or React + Vite with Tailwind CSS, PWA manifest, and Service Workers for offline caching and "Add to Home Screen" capability.
* **Future Mobile App Path:** React Native (Expo) or Flutter consuming the exact same backend APIs (or Capacitor/Ionic wrapper for rapid mobile release).
* **Backend (API-First):** Node.js (NestJS/Express) or Python (FastAPI) with OpenAPI (Swagger) contract documentation.
* **Database:** PostgreSQL (relational core for users, departments, schemes, petitions, signatures, ATRs) + PostGIS (for geographic heatmaps) + Redis (caching, OTPs, rate limiting).
* **Search & Indexing:** Elasticsearch / OpenSearch or PostgreSQL Full-Text Search (with Tamil & English tokenizers) for the cross-platform project index sync.
* **AI/NLP Layer:** Microservice/Webhook calling TNAIM AI endpoints for Tamil-English profanity filtering, moderation, and sentiment scoring.

### 6.2 Responsive Breakpoints & Layout Rules
* **Mobile (`320px – 639px`):** Single-column layout, bottom navigation bar (Home, Schemes, Makkal Arangam, Alerts, Profile), collapsible filters, touch-friendly 44px+ tap targets.
* **Tablet (`640px – 1023px`):** Two-column card grids, slide-over filter drawers, adaptive header navigation.
* **Desktop (`1024px – 1439px`):** Multi-column layouts, persistent sidebar for Executive Dashboard & CMS, split-pane project/feedback views.
* **Large Screens (`1440px+`):** Max-width container (`1280px–1440px`) centered with generous whitespace; full-width data visualizations for Executive Heatmaps.

### 6.3 Core Data Models (Entities)
1. `User`: `id`, `name`, `mobile`, `auth_provider` (OTP/Aadhaar_eKYC/TN_SSO), `kyc_verified_hash`, `role`, `district_id`, `preferred_lang`.
2. `Department`: `id`, `name_en`, `name_ta`, `type` (Secretariat/Line), `nodal_officer_id`, `template_config`.
3. `SchemeOrProject` (Vetri TN): `id`, `department_id`, `title_en`, `title_ta`, `description`, `status` (Ongoing/Completed/Archived), `completed_at`, `geo_coordinates`, `avg_rating`.
4. `DemandOrPetition` (Makkal Arangam): `id`, `author_id`, `linked_project_id` (nullable FK), `department_id` (inherited if linked), `title`, `body`, `signature_count`, `escalation_tier` (None/10K_Govt/5L_Assembly), `moderation_status`, `sla_due_at`.
5. `Signature`: `id`, `demand_id`, `user_id`, `verified_at` (Unique constraint on `(demand_id, user_id)` to prevent duplicate signatures).
6. `FeedbackOrComment`: `id`, `user_id`, `target_type` (Project/Demand/Service), `target_id`, `sentiment_score`, `rating`, `content`, `moderation_status`.
7. `ActionTakenReport (ATR)`: `id`, `target_id`, `nodal_officer_id`, `status`, `remarks`, `attachment_url`, `published_at`.

### 6.4 Core UI Screens to Scaffold
1. **Unified Landing Page (GoTN Portal):** Hero search, quick links to Vetri TN, Makkal Arangam, e-Services, and Department Directory, with Tamil/English toggle & GIGW accessibility bar.
2. **Vetri Tamil Nadu Directory & Project Detail:** Search/filter schemes & projects, view status/location, rate service, express support/opposition, view aggregated feedback thread, and click **"Raise a Demand in Makkal Arangam"**.
3. **Makkal Arangam Feed & Petition Detail:** Trending demands, live signature progress bars (10K / 5L milestones), "Sign Petition" CTA (triggers KYC/OTP check), and linked Vetri TN project badge.
4. **Create Demand / Submit Idea Form:** Bilingual form with real-time project search/tagging, AI moderation status feedback, and submission tracker.
5. **Citizen Profile & Tracker:** My Ideas, My Signed Petitions, Status Change Notifications, and published ATRs.
6. **Nodal Officer / DPMU Workspace:** Assigned submissions queue, SLA countdown timers, ATR publisher, and Departmental CMS.
7. **Executive & CM Dashboard:** Sentiment charts, SLA compliance gauges, top trending petitions, and interactive Tamil Nadu district heatmap.

---

## 7. Implementation Roadmap

| Phase | Timeline | Key Deliverables |
| :--- | :--- | :--- |
| **Phase I: Foundation & GoTN Portal** | Within **100 days** | Unified FRS sign-off; vendor selection; architecture & API contract freeze; bilingual UI/UX prototype; GoTN template finalisation; **launch of revamped GoTN website**. |
| **Phase II: Core Build & Compliance** | Within **200 days** | Vetri TN directory, Makkal Arangam workflows (10K/5L escalation), cross-platform linking layer; Security Audit & VAPT; GIGW 3.0 & WCAG 2.1 AA certification; UAT; **launch of Secretariat Department websites**. |
| **Phase III: Public Launch & Roll-out** | Within **300 days** | **Public launch of integrated Vetri TN & Makkal Arangam**; Legislative Assembly Secretariat 5L workflow onboarding; **launch of Line Department websites**. |
| **Phase IV: O&M** | **5 Years** | Continuous O&M, enhancements, and ongoing GO/content updates by DPMUs. |

---

## 8. Financial & Budgetary Summary

| S. No. | Cost Component | Proposed (₹) |
| :--- | :--- | ---: |
| I | Requirements, Design, Development, Integration, Testing, Pilot, Go-Live + 1 Year O&M | 95,00,000 |
| II | Cloud Hosting & SMS Transaction Charges (Year 1) | 60,00,000 |
| III | IT Security Audit / VAPT | 5,00,000 |
| IV | SSL Certificate (Annual) | 3,000 |
| V | Miscellaneous Overheads @ 10% | 16,00,300 |
| VI | **Subtotal** | **1,76,03,300** |
| VII | GST @ 18% | 31,68,594 |
| **Total** | **Proposed Grand Total** | **2,07,71,894** |
| **Sanctioned** | **Approved Administrative & Financial Sanction** | **2,00,00,000** |

* **Recurring OpEx (FY 2027–28 onwards):** ₹1.20 Crore/annum (O&M, AI tokens, cloud hosting, SMS/WhatsApp at actuals).
* **IFHRMS Heads:** `2852-07-101-BE-30903` (Makkal Arangam) and `2852-07-101-BF-30903` (Vetri Tamil Nadu Website).

---

## 9. Key Risks & Phase-I FRS Clarifications

1. **Budget Delta (₹7.72 Lakh):** Reconcile the gap between the ₹2.077 Cr estimate and ₹2.00 Cr sanction during vendor procurement.
2. **Deduplicating 10K / 5L Signatures:** Mandate Aadhaar e-KYC (hashed token) or verified TN-SSO for petition signing to prevent duplicate signatures via multiple mobile numbers.
3. **Line Department API Readiness:** Build a CSV/Excel bulk-upload fallback in the DPMU CMS so Vetri Tamil Nadu launches on schedule even if legacy departmental APIs lag.
4. **AI Moderation Appeals (HITL):** Include a human-in-the-loop review queue for borderline Tamil/Tanglish posts to prevent false-positive censorship of legitimate feedback.
5. **SLA Definitions:** Standardise exact SLA response windows (e.g., 7/15/30 days) with Mudhalvarin Mugavari Department during Phase I.