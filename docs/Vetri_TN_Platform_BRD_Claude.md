# Vetri Tamil Nadu Website & Makkal Arangam: Business Requirements (BRD v0.1)

**Source:** G.O.(Ms) No.31, AI, IT & DS Dept, dated 24.11.2026 (sanction Rs 2,00,00,000)
**Convention:** Requirements marked **[GO]** come from the order. **[Inferred]** = my addition, needs Govt decision. Confidence tags: [Certain] / [Likely] / [Guessing].

---

## 0. Issues Found in the GO (resolve before build)

| # | Issue | Evidence | Impact | Confidence |
|---|---|---|---|---|
| 1 | Budget gap | Sanction Rs 2,00,00,000 vs cost table total Rs 2,07,71,894. Gap Rs 7,71,894 | Unfunded line item | [Certain] |
| 2 | Budget speech vs GO | Assembly announced Rs 1 Cr; GO sanctions Rs 2 Cr | Scope/funding narrative mismatch | [Certain] |
| 3 | Phase I too aggressive | 100 days covers requirements sign-off, vendor selection, architecture, API freeze, UI prototype, and revamped GoTN site launch | Schedule slip near-certain under TN procurement | [Likely] |
| 4 | Open-ended opex | SMS/WhatsApp, AI tokens, cloud "paid at actuals" from FY 2027-28; estimate Rs 1.20 Cr/yr | No cap, no owner for overrun | [Certain] (GO text), [Likely] (risk) |
| 5 | Anonymous submissions | "Discouraged" with no rule | Undefined behaviour; conflicts with safety/whistleblower use | [Certain] |
| 6 | Aadhaar e-KYC as auth | Listed as citizen auth method | Exclusion risk; legal basis and consent scope needed | [Likely] |
| 7 | AI moderation undefined | No false-positive target, no appeal, no reason codes | Free-speech challenge risk on criticism of schemes | [Likely] |
| 8 | Multiple data fiduciaries | Mudhalvarin Mugavari Dept (Makkal Arangam), DoeG (Vetri TN site), line depts (their sites) | DPDP Act needs clear accountability | [Certain] |
| 9 | People's Forum rules missing | 10,000 "taken up"; 5 lakh "assembly discussion". No signature verification, dedup, validity window, or response deadline | Core feature underspecified | [Certain] |
| 10 | "Separately owned" platforms | GO says each platform is separately owned, but one agency builds both | Ownership and release control unclear | [Likely] |
| 11 | Line-dept data feeds unfunded | Para 7: integration cost borne by each dept | Dashboard and index completeness at risk | [Certain] |
| 12 | KYG merge undefined | Para 3(e): merge KYG sites into one viewer; no migration scope | Scope creep risk | [Certain] |

---

## 1. Actors

| Actor | Role | Key Permissions |
|---|---|---|
| Citizen | Submits ideas, comments, ratings, demands; signs petitions | Read all; write after auth |
| Nodal Officer | Receives routed posts for department | Respond, publish ATR, request clarification |
| Dept / DPMU | Owns scheme data, keeps GOs and info current | Edit own dept content only |
| Secretary / HoD | Executive view | Read dashboards, SLA reports |
| District Collector | Geographic view | Read district-scoped dashboards |
| CMO | Executive view | Read all, drill-down per policy |
| CMS Moderator | Reviews flagged content | Approve, reject, appeal handling |
| TNeGA | Builder, Phase I–III | No production data access by default [Inferred] |
| DoeG | Owner of Vetri TN site, cybersecurity monitoring | Site admin, security compliance |
| Mudhalvarin Mugavari Dept | Nodal dept and fiduciary for Makkal Arangam | Policy owner |
| TNAIM | AI tools and knowledge partner | Model/tooling guidance |
| Legislative Assembly Secretariat | Receives 5-lakh petitions | Import petitions (Phase III) |
| DiTN Monitoring Committee / APC / PSC | Governance | Monthly/quarterly review |

---

## 2. Business Objectives and KPIs

**Objectives [GO]:** single citizen channel for ideas, support/opposition, scheme feedback, and demands; periodic evaluation of public services; SLA-driven accountability.

| KPI | Target | Basis |
|---|---|---|
| Submissions routed to nodal officer | 100% | [GO] para 3(g) |
| Time to routing | ≤ 24 h | [Inferred] |
| ATR published within dept SLA | ≥ 90% | [Inferred] |
| Moderation precision (auto-reject) | ≥ 95% | [Inferred] |
| Moderation appeals resolved | ≤ 7 days | [Inferred] |
| Petitions reaching 10k threshold → Govt review | 100% logged | [GO] para 3 |
| Public portal availability | 99.9% | [Inferred] |
| WCAG 2.1 AA, GIGW 3.0 | Pass audit before go-live | [GO] |

---

## 3. Module BRDs

### BRD-01: Identity and Access

**Objective:** Verify citizens, control role access.

| ID | Requirement | Source |
|---|---|---|
| FR-01.1 | Citizen login via Mobile OTP, Aadhaar e-KYC, or TN-SSO | [GO] 3(h) |
| FR-01.2 | Guest/anonymous mode: configurable flag, default off | [GO] "discouraged" + [Inferred] |
| FR-01.3 | RBAC for roles in Section 1 | [Inferred] |
| FR-01.4 | Executive dashboards expose aggregates only; no citizen PII | [Inferred] |
| FR-01.5 | Full audit log of admin and moderator actions | [Inferred] |

**Acceptance:** Each auth method completes login. Role matrix enforced in API and UI. Audit log captures actor, action, timestamp, object ID.

**Open:** Non-Aadhaar alternative path. Aadhaar consent wording under DPDP.

---

### BRD-02: Vetri Tamil Nadu Website (Scheme and Project Directory)

**Objective:** Single authoritative list of schemes, projects, and assets, with status and owner.

| ID | Requirement | Source |
|---|---|---|
| FR-02.1 | Directory of schemes/projects/assets, each with unique ID, bilingual name, owning dept | [GO] 4(a) |
| FR-02.2 | Status lifecycle: Ongoing → Completed (extend if needed) | [GO] 4(f) |
| FR-02.3 | Per-project feedback: ideas, support/opposition, service rating | [GO] 2 |
| FR-02.4 | "Raise demand" CTA on each project page creates Makkal Arangam demand | [GO] 4(c) |
| FR-02.5 | Completed projects move to archive mode 1 year after completion | [GO] 4(f) |
| FR-02.6 | Status history visible on project page | [Inferred] |

**Business rules:**
- Each project has exactly one owning department. Routing depends on this.
- A status change fires a notification event (see BRD-08).

**Acceptance:** Project page shows current status and history. Archive transition fires automatically at completion + 365 days. Owner change requires admin approval and is logged.

---

### BRD-03: Makkal Arangam (Citizen Demand Portal)

**Objective:** Direct citizen-to-government channel, bypassing elected reps as an intermediary (GO wording).

| ID | Requirement | Source |
|---|---|---|
| FR-03.1 | Submit idea, comment, grievance, public request | [GO] 3(f), 3(g) |
| FR-03.2 | Search project index and link a post to a listed project | [GO] 4(a), 4(b) |
| FR-03.3 | Linked project shows as hyperlink back to Vetri TN page | [GO] 4(b) |
| FR-03.4 | Every submission passes AI/NLP moderation before public indexing | [GO] 3(g) |
| FR-03.5 | Submission auto-routed to nodal officer of owning dept | [GO] 3(g), 4(e) |
| FR-03.6 | ATR published back to citizen | [GO] 3(g) |
| FR-03.7 | Project-wise thread aggregates all linked posts and comments | [GO] 4(d) |
| FR-03.8 | Citizen tracks own submission status | [Inferred] |
| FR-03.9 | Anonymous submissions: per FR-01.2 flag | [GO] + [Inferred] |

**Acceptance:**
- Unmoderated post not publicly visible.
- Linked post appears in the project thread on both platforms.
- Closure requires an ATR.

---

### BRD-04: People's Forum (Signature Escalation)

**Objective:** Collective petitions escalate to Government and, at higher thresholds, to the Legislative Assembly.

| ID | Requirement | Source |
|---|---|---|
| FR-04.1 | Create petition (title, body, linked project optional) | [Inferred] |
| FR-04.2 | Collect signatures from verified citizens | [GO] 3 |
| FR-04.3 | At 10,000 verified signatures: queue for Government consideration | [GO] |
| FR-04.4 | At 5,00,000 verified signatures: queue for one-day Assembly discussion | [GO] |
| FR-04.5 | One signature per verified citizen per petition (dedup) | [Inferred] |
| FR-04.6 | Campaign end date and signature validity window | [Inferred] |
| FR-04.7 | Petition status visible to signatories | [Inferred] |
| FR-04.8 | Export of 5-lakh petitions to LA Secretariat (Phase III) | [GO] Phase III |

**Business rules:**
- Threshold events are immutable audit records.
- Government response deadline: **not defined in GO**. Decision needed.

**Acceptance:**
- Duplicate signature rejected.
- Threshold trigger emits event exactly once.
- Signature count reconciles with audit log.

**Scale note:** 5 lakh signatures in a burst is a load-spike case. Requires queueing, rate limiting, and async verification (see BRD-12).

---

### BRD-05: Content Moderation and Safety

**Objective:** Filter abusive content without suppressing legitimate criticism.

| ID | Requirement | Source |
|---|---|---|
| FR-05.1 | AI/NLP filter for Tamil, English, and Tamil-English code-mixed text | [GO] 3(g) |
| FR-05.2 | Outcomes: approve / auto-reject / human review | [Inferred] |
| FR-05.3 | Reason code on every rejection | [Inferred] |
| FR-05.4 | Appeal path for citizens, reviewed by human moderator | [Inferred] |
| FR-05.5 | Model performance dashboard (precision, recall, appeal overturn rate) | [Inferred] |
| FR-05.6 | Auto-reject limited to defined categories: threats, obscenity, hate speech | [Inferred] |

**Business rules:**
- Criticism of schemes or officials is never auto-rejected. [Inferred recommendation]
- Human review for all borderline scores.
- Model changes require change control and a re-test set.

**Acceptance:** Precision target met on a labelled Tamil/English test set before go-live. Appeal overturn rate tracked monthly.

**Risk:** Legal challenge under Art. 19(1)(a)/(2) if over-filtering. [Likely]

---

### BRD-06: Routing, Nodal Workflow, SLA, and ATR

**Objective:** Every citizen submission gets an owner, a deadline, and a published answer.

| ID | Requirement | Source |
|---|---|---|
| FR-06.1 | Auto-route by project's owning dept | [GO] 4(e) |
| FR-06.2 | Ownership inherited from Vetri TN record | [GO] 4(e) |
| FR-06.3 | SLA timer per item, configurable per dept | [GO] "SLA-driven" + [Inferred] |
| FR-06.4 | Escalation ladder: Nodal → HoD → Secretary → CMO | [Inferred] |
| FR-06.5 | ATR form: action taken, status, expected date | [GO] |
| FR-06.6 | ATR publication to citizen | [GO] 3(g) |
| FR-06.7 | Re-route on dispute, with reason | [Inferred] |

**Business rules:**
- No submission without owner.
- Closure requires ATR.
- SLA breach triggers escalation automatically.

**Acceptance:** SLA breach alert fires within 1 h. ATR published and visible on thread. Full state history retained.

---

### BRD-07: Cross-Platform Linking Layer

**Objective:** Two platforms, one index, consistent data.

| ID | Requirement | Source |
|---|---|---|
| FR-07.1 | Makkal Arangam syncs a searchable project index via API or event feed | [GO] 4(a) |
| FR-07.2 | Bidirectional deep links | [GO] 4(b), 4(c) |
| FR-07.3 | Events: `project.created`, `project.updated`, `project.status_changed`, `post.created`, `post.linked`, `atr.published` | [Inferred] |
| FR-07.4 | Idempotent consumers, replay support | [Inferred] |
| FR-07.5 | API contract frozen in Phase I; versioned thereafter | [GO] Phase I |

**Architecture note:** Outbox pattern on the source side, event bus with schema registry, consumer-side dedup, dead-letter queue. Target eventual consistency ≤ 60 s for index sync [Inferred].

**Acceptance:** Contract tests pass for both sides. A status change on Vetri TN reaches Makkal Arangam within the target window.

---

### BRD-08: Notifications

| ID | Requirement | Source |
|---|---|---|
| FR-08.1 | Notify commenters when a followed project changes status | [GO] 4(f) |
| FR-08.2 | Channels: in-app, email, SMS, WhatsApp | [GO] 7 (gateways) |
| FR-08.3 | Citizen notification preferences | [Inferred] |
| FR-08.4 | SMS templates registered on DLT per TRAI rules | [Certain] |
| FR-08.5 | Per-channel send caps and cost alerts | [Inferred] |

**Acceptance:** Notification sent once per status change per citizen. Cost dashboard shows spend per channel.

---

### BRD-09: Analytics and Executive Dashboard

**Objective:** Sentiment, feedback, and SLA visibility for senior officials.

| ID | Requirement | Source |
|---|---|---|
| FR-09.1 | Views for Secretaries, HoDs, District Collectors, CMO | [GO] 3(d) |
| FR-09.2 | Metrics: citizen sentiment, project-wise feedback, SLA compliance | [GO] 3(d) |
| FR-09.3 | Geographic heatmap | [GO] 3(d) |
| FR-09.4 | Role-scoped data; district view limited to own district | [Inferred] |
| FR-09.5 | Minimum cell size for geographic display (suppress small counts) | [Inferred] |
| FR-09.6 | Alignment with CM dashboard data definitions | [GO] 3(d) |

**Tech note:** Angular standalone components, ag-grid for tables, ag-charts for heatmaps and trends. Pre-aggregated materialised views, not live queries on transactional data.

**Acceptance:** Dashboard loads ≤ 3 s at p95. Figures reconcile with source records for a sampled period.

---

### BRD-10: Government Websites, KYG Merge, and Template

| ID | Requirement | Source |
|---|---|---|
| FR-10.1 | Uniform modernised template for Secretariat and dept websites | [GO] 3(c) |
| FR-10.2 | KYG department sites merged into single viewer | [GO] 3(e) |
| FR-10.3 | GO hosting on CMS | [GO] distribution list |
| FR-10.4 | Revamped GoTN site launch in Phase I | [GO] Phase I |
| FR-10.5 | Dept content updated by DPMUs | [GO] Phase IV |

**Open:** KYG migration scope, content owner per page, redirects for old URLs.

---

### BRD-11: Bilingual and Accessibility

| ID | Requirement | Source |
|---|---|---|
| FR-11.1 | Tamil and English on all citizen-facing content | [GO] 3(h) |
| FR-11.2 | Unicode Tamil rendering tested on Android, iOS, desktop | [Inferred] |
| FR-11.3 | WCAG 2.1 AA | [GO] Phase I |
| FR-11.4 | GIGW 3.0 compliance | [GO] Phase I |
| FR-11.5 | Mobile-responsive PWA | [GO] 3(h) |

---

### BRD-12: Non-Functional Requirements

| Area | Requirement | Basis |
|---|---|---|
| Availability | 99.9% citizen portal; 99.95% for signature intake during campaigns | [Inferred] |
| Scalability | Handle 5 lakh signatures in ≤ 72 h burst without degradation | [Inferred] |
| Performance | p95 page load ≤ 2 s on 4G mobile | [Inferred] |
| Security | VAPT and security audit before go-live; WAF; rate limiting | [GO] |
| Incident reporting | CERT-In reporting within 6 hours | [Certain] |
| Data protection | DPDP Act 2023 compliance: notice, consent, grievance officer, breach reporting | [Certain] (Act), verify Rules |
| Data residency | Data stored in India | [Likely] |
| Observability | Logs, metrics, traces; SLA dashboard for ops | [Inferred] |
| DR | RPO ≤ 15 min, RTO ≤ 4 h | [Inferred] |
| Backup | Daily full, hourly incremental, 1-year retention | [Inferred] |

**Note:** Verify DPDP Rules notification status and state-instrumentality exemptions under Section 17 before relying on them.

---

### BRD-13: Operations, Cost, and O&M

| ID | Requirement | Source |
|---|---|---|
| FR-13.1 | 5-year O&M and enhancement | [GO] Phase IV |
| FR-13.2 | Annual O&M, AI tokens, and cloud budget: Rs 1.20 Cr/yr from FY 2027-28 | [GO] 9(ii) |
| FR-13.3 | SMS/WhatsApp, AI tokens billed at actuals; monthly cost report | [GO] 7 |
| FR-13.4 | Spend caps and alerts at 70/90/100% of budget | [Inferred] |
| FR-13.5 | Cost tagging per module and channel | [Inferred] |

**5-year view (indicative):** Build Rs 2.00 Cr (sanctioned) + O&M Rs 1.20 Cr/yr × 5 = Rs 6.00 Cr. Excludes variable SMS/AI cost, line-dept API work, and GST on O&M. [Likely]

---

## 4. End-to-End Flows

### E2E-1: Citizen Feedback on a Scheme

1. Citizen logs in (BRD-01).
2. Opens scheme page on Vetri TN (BRD-02).
3. Submits support/opposition or rating.
4. Moderation runs (BRD-05). Approve → publish. Reject → reason code. Borderline → human review.
5. Post routed to nodal officer (BRD-06).
6. Feedback appears in project thread on both platforms (BRD-07).
7. Dashboard aggregates sentiment (BRD-09).

### E2E-2: Grievance to ATR to Closure

1. Citizen submits grievance via Makkal Arangam, linked to project.
2. Moderation → routing → SLA timer starts.
3. Nodal officer responds or requests clarification.
4. Nodal officer publishes ATR.
5. Citizen notified (BRD-08).
6. If citizen disputes, re-route with reason.
7. Closure. Escalate on SLA breach at each step.

### E2E-3: People's Forum Petition

1. Petition created, campaign opens.
2. Signatures collected with verification and dedup.
3. At 10,000 → Government queue. Response tracked.
4. At 5,00,000 → LA Secretariat queue (Phase III).
5. Signatories notified at each milestone.

### E2E-4: Project Status Change

1. Dept updates status on Vetri TN.
2. Event `project.status_changed` emitted (BRD-07).
3. Makkal Arangam index updated.
4. Notifications sent to commenters (BRD-08).
5. After 1 year completed → archive mode.

### E2E-5: Executive Reporting

1. Nightly aggregation builds dashboard views.
2. Secretary, HoD, and Collector see scoped data.
3. Monthly SLA and citizen-engagement metrics go to Project Steering Committee.
4. Quarterly review to ACS/Chief Secretary (IT).

---

## 5. Phasing (dates indicative)

Sanction date 24.11.2026. Day counts from GO.

| Phase | Go-live (day count) | Approx. date | Scope | Risk |
|---|---|---|---|---|
| I | 100 days | ~4 Mar 2027 | Requirements, vendor selection, architecture, API freeze, UI prototype, GoTN site launch | High. See Issue 3 |
| II | 200 days | ~12 Jun 2027 | Asset directory, engagement modules, People's Forum signature workflow, linking layer, security audit, VAPT, GIGW/WCAG certification, UAT, Secretariat sites | High |
| III | 300 days | ~20 Sep 2027 | Public launch, LA workflow onboarding, dept sites | Medium |
| IV | 5 years O&M | From Phase III | Maintenance, enhancement, content by DPMUs | Cost (Issue 4) |

**Phase I recommendation [Inferred]:** Split into I-A (requirements, vendor, architecture, API contract) and I-B (GoTN site). Do not gate GoTN launch on vendor selection.

---

## 6. RACI (proposed)

| Activity | Mudhalvarin Mugavari | DoeG | TNeGA | Secretariat Depts | TNAIM | Finance |
|---|---|---|---|---|---|---|
| Policy for Makkal Arangam | A | C | C | C | I | I |
| Build platforms | I | C | R/A | C | C | I |
| Dept content | I | C | C | R/A | I | I |
| AI moderation model | C | C | R | I | A | I |
| Cybersecurity compliance | C | A | R | I | I | I |
| Cost control | C | C | R | I | I | A |
| ATR publication | I | I | I | R/A | I | I |

R = Responsible, A = Accountable, C = Consulted, I = Informed.

---

## 7. Traceability to GO

| GO Para | Topic | BRD |
|---|---|---|
| 2 | Vision: Vetri TN website, Makkal Arangam | BRD-02, BRD-03 |
| 3(a)–(c) | Feedback portal, demand portal, GoTN template | BRD-02, BRD-03, BRD-10 |
| 3(d) | Analytics dashboard | BRD-09 |
| 3(e) | KYG merge | BRD-10 |
| 3(f) | Two platforms, common linking layer | BRD-07 |
| 3(g) | Moderation, routing, ATR | BRD-05, BRD-06 |
| 3(h) | Bilingual PWA, auth | BRD-01, BRD-11 |
| 4(a)–(f) | Linking mechanics, notifications, archive | BRD-02, BRD-03, BRD-07, BRD-08 |
| 5 | Responsibilities and phases | Sections 5, 6 |
| 6–7 | Cost, exclusions | BRD-13 |
| 8–9 | Sanction and O&M budget | BRD-13 |
| 10–11 | Heads of account, fund draw | Finance note (below) |
| 12 | Utilisation certificate, unspent balance | BRD-13 |

**Finance note:** Expenditure debited to two Heads: BE "Creation of Digital Platform as Makkal Arangam" and BF "VETRI Tamil Nadu Website", both Grants-in-Aid. Split sanction across both heads must be confirmed against the Rs 2 Cr total. [Certain]

---

## 8. Decisions Needed from Government

1. Resolve the Rs 7,71,894 budget gap (Issue 1).
2. Define anonymous submission policy (Issue 5).
3. Confirm Aadhaar e-KYC is mandatory or optional, with a non-Aadhaar path (Issue 6).
4. Set moderation categories, accuracy targets, and appeal rules (Issue 7).
5. Name one data fiduciary per data set (Issue 8).
6. Define People's Forum verification, dedup, validity, and response deadline (Issue 9).
7. Confirm line-dept API funding (Issue 11).
8. Define KYG merge scope (Issue 12).
9. Set cost caps for variable opex (Issue 4).
10. Confirm DPDP Rules status and any Section 17 exemptions.

---

*Verify before relying on: DPDP Rules timelines, CERT-In reporting window, TRAI DLT requirements, Aadhaar Act use limits. Confidence on legal points is [Likely], not legal advice. Consult counsel.*
