# 07 — Anti-Dashboard UI/UX & GIGW 3.0 / WCAG 2.1 AA Design System

**Design Philosophy:** **Actionable Civic Intelligence, NOT a Colorful Dashboard.**  
Every pixel must answer one of three questions:
- **For Citizens (Makkal Arangam & Vetri TN Public):** *"What scheme/project affects me, what is its real status/ATR, and how do I raise or endorse a demand in 60 seconds?"*
- **For Officials (Vetri TN Action Cockpit):** *"What is broken or stalled right now, what evidence proves it, who owns the fix, and what action do I take in one click?"*

---

## 1. Anti-Dashboard Rules (Strict UI Review Gate)

1. **No Vanity KPI Walls:** Never open an official page with 8 rainbow cards and 4 pie charts. Open with the **"Changed in Last 24 Hours" Strip** + **"Immediate Attention & Gap Queue"** sorted by 0–100 deterministic priority.
2. **Every Metric Must Trigger an Action:** Any number shown (e.g., `14 SLA Breached`) must be a clickable filter that immediately loads the exact worklist, dual-contact action team, and 5-Question Investigation Dossier.
3. **Calm, Authoritative Civic Palette (No Neon/AI-Slop Gradients):**
   - **Primary Government Blue:** `#0B3D91` (Header, primary CTAs, active nav)
   - **Tamil Heritage Amber / Gold:** `#D97706` (High-attention readiness alerts, 10K/5L milestones)
   - **Surface Canvas:** `#F8FAFC` (Neutral Slate-50 background) + `#FFFFFF` crisp bordered cards (`1px solid #E2E8F0`)
   - **Semantic Status Tokens (High-Contrast ≥ 4.5:1):**
     - `READY / VERIFIED`: `#15803D` (Deep Emerald) on `#DCFCE7`
     - `PENDING INPUT / NEAR SLA`: `#B45309` (Deep Amber) on `#FEF3C7`
     - `CRITICAL / SLA BREACHED`: `#B91C1C` (Deep Crimson) on `#FEE2E2`
     - `ARCHIVED (>1 YR)`: `#475569` (Slate-600) on `#F1F5F9`
4. **Typography (100% Bilingual):**
   - English: `Noto Sans` (headings `600/700`, body `400`, tabular numerals `tabular-nums` for budgets, counts, and SLA timers).
   - Tamil: `Noto Sans Tamil` with generous line-height (`1.65` body) and zero fixed-height text containers so Tamil vowel signs never clip at `A+` (125%) scale.

---

## 2. Mandatory GIGW 3.0 & WCAG 2.1/2.2 AA Accessibility Bar

Pinned at the very top of **every** page (`36px` height on desktop, compact wrap on 320px mobile):

```text
┌──────────────────────────────────────────────────────────────────────────────────┐
│ Government of Tamil Nadu | தமிழ்நாடு அரசு   [Skip to Main] [A-] [A] [A+] [Contrast] [தமிழ்/EN] │
└──────────────────────────────────────────────────────────────────────────────────┘
```

- **Skip to Main Content:** First focusable element (`<a href="#main-content">`).
- **Font Size Switcher:** `A-` (90%), `A` (100%), `A+` (125%) persisted in `useA11yStore` (`localStorage`).
- **High-Contrast Mode:** Toggles `.high-contrast` CSS variables (pure `#000000` canvas, `#FFFFFF` text, `#FFD700` focus rings & links — ≥ 7:1 AAA contrast).
- **Language Switcher:** Instant zero-reload switch between `English` and `தமிழ்` across all UI chrome, status badges, and bilingual DB fields.
- **Touch & Keyboard Standards:** Minimum `44×44px` tap targets on mobile; visible `2px solid #0B3D91` focus outlines; ARIA live regions (`aria-live="polite"`) for AI Copilot responses, signature increments, and toast alerts.

---

## 3. Dual-Workspace `AppShell` Partitioning

Adopted from `tngov-2point0`: clear separation between Citizen Public Space and Official Action Space, with a clean **Demo Role Switcher** pill in the utility bar for testing/review.

```text
┌────────────────────────────────────────────────────────────────────────────┐
│ GIGW 3.0 TOP UTILITY BAR (Skip | A- A A+ | High Contrast | தமிழ்/EN | Role) │
├────────────────────────────────────────────────────────────────────────────┤
│ MAIN HEADER: [TN Emblem] Vetri Tamil Nadu & Makkal Arangam   [Search] [Auth]│
│ Workspace Tabs (when Official): [Public Citizen View] | [Official Cockpit]  │
├─────────────────┬──────────────────────────────────────────────────────────┤
│ Sidebar (>=1024)│ MAIN CONTENT (#main-content)                             │
│                 │                                                          │
│ Public Mode:    │  • Public: Life-Event Finder, Vetri Projects,            │
│ - GoTN Portal   │    Makkal Arangam Petitions, Departments (KYG)           │
│ - Vetri TN      │                                                          │
│ - Makkal Forum  │  • Official: Immediate Attention Queue, 8 Gap Presets,   │
│ - Departments   │    5-Q Investigation Dossier, Nodal ATR Studio,          │
│                 │    Moderation Desk, DPMU CMS, Assembly 5L Queue          │
│ Official Mode:  │                                                          │
│ - Action Cockpit│                                                          │
│ - Gap Presets   │                                                          │
│ - Nodal Inbox   │                                  [Floating Vetri AI Btn] │
│ - Moderation    │                                                          │
│ - DPMU CMS      │                                                          │
│ - Assembly 5L   │                                                          │
└─────────────────┴──────────────────────────────────────────────────────────┘
  Mobile (<768px): Bottom Nav Bar (Home | Vetri TN | Makkal | Cockpit/Profile)
```

---

## 4. Key Screen Wireframes & Problem-Solver Interactions

### 4.1 Public Home — Life-Event & Plain-Language Entry (No Dept Guesswork)
- **Hero Search + Voice Bar:** *"What issue or government service do you need help with?"* with microphone icon (Tamil/English voice) and Tanglish support.
- **Life-Event Quick Cards:** `Drinking Water`, `Roads & Transport`, `Schools & Scholarships`, `Health & Hospitals`, `Land & Revenue`, `Electricity & Civic`.
- **Two Action Lanes Side-by-Side:**
  1. **Vetri Tamil Nadu (Track & Evaluate):** Active schemes/projects in user's district with real citizen ratings & published ATRs.
  2. **Makkal Arangam (Demand & Endorse):** High-momentum citizen petitions nearing **10,000** (Govt Consideration) or **5,00,000** (Legislative Assembly 1-Day Discussion) with 1-click **"Endorse"** button.

### 4.2 Vetri TN Project Detail — Unified Thread & Archive Guard
- **4-Level Breadcrumb:** `Department -> Scheme -> Project -> Assets (N)`
- **Archive Banner (if completed > 365 days ago):** Slate lock banner: *"Completed on DD-MM-YYYY (>1 year ago). Read-Only Archive Mode per G.O.(Ms) No. 31."* All write CTAs disabled with clear explanation.
- **Dual-Contact Ownership Card:** Shows Primary Nodal Officer (Position + incumbent) & Field Contact (masked per ABAC).
- **Primary Action:** **"Raise a Demand in Makkal Arangam"** (pre-fills `linked_project_id` and locks inherited `department_id`).
- **Unified Project Feedback Thread:** Single chronological stream combining Vetri TN Support/Oppose reviews, 1–5★ ratings, linked Makkal Arangam petitions (with live signature bars), and official published ATRs.

### 4.3 Makkal Arangam Composer — Anti-Duplication & Project Linking
- **Step 1 — Speak or Type (Tamil / English / Tanglish):** Live **"AI Normalize & Translate"** helper cleans voice/Tanglish into structured bilingual demand + `Desired Outcome`.
- **Step 2 — Live Similar-Demand Alert:** As user types, if an active petition matches (≥0.78), an amber card appears: *"342 citizens already raised this issue — Endorse Existing Demand"* (prevents signature fragmentation).
- **Step 3 — Tag Vetri TN Project (Autocomplete):** Searches active Vetri TN projects; selecting one displays a live project card and shows *"Auto-routed to: [Inherited Department]"*.
- **Step 4 — Privacy & Consent:** Optional *"Display my name as Masked Alias publicly (Identity still verified by Govt)"* toggle + mandatory DPDP consent checkbox.

### 4.4 Official Action Cockpit — Anti-Dashboard Problem Solver
Replaces traditional executive dashboards for Nodal Officers, Collectors, Secretaries, and CMO:
1. **Global Cascading Filter Bar (URL-synced):** `District` · `Department` · `Timeframe` · `Readiness`
2. **"What Changed in Last 24 Hours" Strip:** Compact 1-line delta pills (`+3 SLA Breaches`, `+1 Petition crossed 10K`, `+2 Disputed ATRs`, `+1 New Root-Cause Cluster`).
3. **8 One-Click Executive Gap Preset Chips:**
   `[Critical >=65]` `[Budget vs Low Rating]` `[Coverage Deserts]` `[Fake Closures / Reopened]` `[SLA Breached]` `[Root-Cause Clusters]` `[Near 10K / 5L]` `[Data Hygiene]`
4. **Immediate Attention Queue (Ranked 0–100):** Each row displays:
   - Priority Score Badge (`88/100`) + Proximity Urgency (`BREACHED 2d` / `DUE TODAY`)
   - Readiness Pill: Green `READY` vs pulsing Amber `PENDING INPUT (Missing Collector Field Report)`
   - Cluster summary (*"38 citizen demands -> 1 stalled TWAD clearance"*)
   - 1-Click Actions: **`Open 5-Q Dossier`** · **`Call/Contact Action Team`** · **`Draft ATR / Issue Directive`**

### 4.5 5-Question Investigation Dossier (Slide-Over / Dedicated Page)
Every gap, stalled project, or 10K+ petition opens into five structured, scannable sections:
1. **Q1 — Verified Status & History:** Exact timeline, budget vs physical progress, prior ATRs.
2. **Q2 — Exact Gap / Root Blocker:** Objective, neutral audit statement (e.g., *"38 demands in Madurai North cite uncommissioned overhead tank despite 92% fund release"*).
3. **Q3 — Evidence & Citizen Impact:** Clickable linked petitions, ratings, dispute logs, and active G.O. citations.
4. **Q4 — Accountability & Readiness:** Dual-Contact Action Team (Primary Decision Maker + Field Officer) with 1-click contact modal & missing-input checklist.
5. **Q5 — AI Solution & Action Studio:**
   - **Draft Bilingual ATR (AI Co-Pilot)** -> editable side-by-side EN/TA -> **"Publish Official ATR"**.
   - **Mint Directive (`DIR-YYYY-XXXX`)** -> pre-extracted assignee, due date, and required evidence -> **"Confirm & Issue Directive"**.

### 4.6 Floating Dual-Persona Vetri AI Copilot
- Accessible via persistent bottom-right button (`Alt+K` keyboard shortcut).
- Displays active context chip (e.g., `Context: Project VTN-PRJ-2026-014` or `Context: Madurai District Gaps`).
- Persona badge (`Citizen Helper` vs `Official Solution Co-Pilot`) with 3 contextual quick-prompt buttons, streaming bilingual answers, clickable G.O. citation pills, and 1-click **"Apply Draft"** buttons.

---

## 5. Responsive Breakpoint Contract

| Viewport | Navigation | Layout Rules |
|---|---|---|
| **Mobile (`320px–767px`)** | Fixed 4-item Bottom Nav + compact GIGW strip | Single-column cards, stacked 5-Q Dossier accordion, full-width 44px+ buttons, zero horizontal scroll (`overflow-x` audited). |
| **Tablet (`768px–1023px`)** | Collapsible drawer sidebar + top header | 2-column grid for directory/gap cards; slide-over Investigation Dossier. |
| **Desktop (`1024px–1439px`)** | Persistent `240px` left sidebar | Master-detail split view on Action Cockpit (Queue left, 5-Q Dossier right). |
| **Wide (`1440px+`)** | Persistent sidebar + max-w-7xl centered canvas | Comfortable reading measure (`65–75ch`), side-by-side bilingual EN/TA ATR editor. |
