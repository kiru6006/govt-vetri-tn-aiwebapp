# 04 — AI / NLP & Agentic Problem-Solver Architecture

**Role of AI:** Problem Solver · Gap Highlighter · Solution Drafter · Bilingual Moderator  
**AI Knowledge Partner:** TNAIM (Tamil Nadu Artificial Intelligence Mission)  
**Constitutional & Governance Guardrails:** Art. 19(1)(a) Free-Speech Protection · Zero Autonomous Policy Enforcement · Mandatory Human-in-the-Loop (HITL) · Strict Neutral Audit Language

---

## 1. Provider-Agnostic AI Architecture & Fallback Chain

Never hardcode a single vendor. Every AI operation runs through a typed `AIProvider` interface with automatic degradation and token-budget circuit breakers:

```mermaid
flowchart LR
    REQ["FastAPI Service Request"] --> ORCH["AI Orchestrator (Budget & Guardrail Gate)"]
    ORCH -->|"Primary (TNAIM / Cloud)"| P1["Gemini / OpenAI Provider"]
    ORCH -->|"Secondary (On-Prem SDC)"| P2["Ollama / vLLM (Tamil-Capable LLM)"]
    ORCH -->|"Budget Cap / Offline Fallback"| P3["Deterministic Local Engine (FTS5 + TF-IDF + Tamil/EN Lexicon + Rules)"]
    ORCH --> LOG[("ai_audit_logs & moderation_results")]
```

- **Budget Circuit-Breakers:** Configurable monthly token cap with alerts at `70%`, `90%`, and `100%` (auto-switches non-critical summarization to local deterministic engine at `100%` while keeping moderation active).
- **Full Provenance Logging:** Every AI invocation stores `model_name`, `prompt_version`, `latency_ms`, `tokens_used`, `confidence_score`, `decision`, and `human_override` in SQLite.

---

## 2. Pipeline 1: Pre-Publication Bilingual Moderation (Tamil + English + Tanglish)

Every citizen submission (demand, idea, scheme review, comment) passes through the moderation pipeline **before** public indexing:

1. **Language & Script Detection:** Identifies English (`en`), Tamil Unicode (`ta`), or Code-Mixed Romanized Tamil (`tanglish`, e.g., *"road romba mosama irukku"*).
2. **Normalisation:** Strips zero-width obfuscation, leetspeak, and repeated characters; transliterates Tanglish for semantic classification while preserving original citizen text.
3. **Harm Classification (Strictly Bounded Categories):**
   - `VIOLENT_THREAT` (credible threats of violence/harm)
   - `EXPLICIT_OBSCENITY` (graphic profanity/slurs in Tamil, English, or Tanglish)
   - `HATE_SPEECH` (incitement against protected groups/caste/religion)
   - `PII_EXPOSURE` (accidental Aadhaar number, bank account, or private address posted publicly -> auto-mask, do NOT reject)
   - `SPAM_BOT` (repetitive gibberish / promotional links)
4. **Art. 19(1)(a) Free-Speech Whitelist (Mandatory Guardrail):**
   - **Hard Policy:** Criticism of government schemes, delays, budgets, departments, or public officials is **NEVER** grounds for rejection.
   - Prompts and rule-checks explicitly distinguish *civic criticism* (*"This highway project is delayed by 2 years and poorly executed"*) from *abusive harm*.
5. **Confidence Routing:**
   - `CLEAN` & `confidence >= 0.85` -> **Auto-Approve & Publish** -> Auto-Route to Department Nodal Officer.
   - `FLAGGED` & `confidence >= 0.95` (strictly within Threat/Obscenity/Hate) -> **Auto-Reject** with bilingual `reason_code` + **1-click Citizen Appeal** (routes to human `AI_MODERATOR`, 7-day resolution SLA).
   - `BORDERLINE` (`0.40 <= confidence < 0.95`) -> **Hold in HITL Moderator Queue** (24-hour review SLA).

---

## 3. Pipeline 2: Semantic Deduplication & Root-Cause Clustering

Solves two major civic failures: (a) citizens fragmenting signatures across 50 duplicate petitions and never reaching 10,000; (b) Nodal Officers drowning in identical tickets.

### 3.1 Compose-Time Deduplication ("Endorse Instead of Duplicate")
- As a citizen types/speaks a demand title & description, the UI calls `POST /api/v1/ai/similar-demands` (debounced 500ms).
- Backend runs hybrid retrieval: **SQLite FTS5 BM25** + **384-dim multilingual sentence embedding cosine similarity** filtered by `district_id` and `category_id` (or `linked_project_id`).
- Any active demand with combined score $\ge 0.78$ surfaces as a banner:
  > *"342 citizens in Madurai already raised a similar demand (`MA-2026-0412`). Endorse it to help reach 10,000 signatures instead of creating a duplicate?"*
- Citizen can either **1-Click Endorse** or proceed to **Submit New Demand** (never forcibly blocked).

### 3.2 Root-Cause Blocker Clustering (Anti-Alert-Fatigue)
- Adopted from `vetri-tncm-aios` & `govt-highways-agent`.
- Nightly/on-demand clustering groups unlinked and linked demands sharing high semantic similarity + geo-proximity into a `root_cause_clusters` record:
  - Extracts a neutral root-cause label (e.g., *"Stalled TWAD Pipeline — Forest Clearance Pending"*), primary owning department, co-owner departments, total citizen count, and linked project ID.
  - Officials view **1 Root-Cause Blocker Card** representing 38 citizen demands; publishing one verified ATR + directive can cascade updates to all 38 linked citizens (with individual opt-out/dispute intact).

---

## 4. Pipeline 3: Automated 6-Vector Gap Highlighter & Investigation Dossier

Replaces passive colorful charts with **evidence-backed governance gap detection**:

| Gap Vector | Trigger Signal | Evidence Attached | Suggested Action |
|---|---|---|---|
| **1. Budget vs Citizen Satisfaction** | Sanctioned cost ≥ ₹1 Cr AND rating < 2.5★ (≥5 reviews) OR >60% oppose | Cost, rating breakdown, top 3 negative themes, linked demands | Trigger independent field inspection & publish milestone audit. |
| **2. Service / Coverage Desert** | ≥15 demands in District+Category (90d) AND 0 ongoing projects | Demand count, affected taluks, comparison with state median | Flag to Planning/Finance & Dept HoD for next sanction cycle. |
| **3. Fake Closure / Reopen Loop** | Demand reopened ≥1x OR dept disputed-ATR rate > 20% | Reopen timestamps, citizen dispute reasons, original ATR | Escalate to HoD; require photographic/geo-tagged proof before re-closure. |
| **4. Chronic SLA Breach** | Dept overdue > 15% (30d) OR Nodal Position overdue ≥ 5 items | Overdue list, ageing days, position vacancy check | Escalate to Secretary/Collector; check if position is vacant. |
| **5. Systemic Root-Cause Cluster** | ≥10 independent demands pointing to 1 blocker | Cluster ID, member demands, co-owner dept bottleneck | Convene inter-departmental coordination directive (`DIR-YYYY-XXXX`). |
| **6. Data Hygiene & Stale G.O.** | Missing Nodal Position, active scheme citing superseded G.O., or unarchived >365d project | Entity ID, broken reference, days stale | Route to DPMU Data Quality Exception Queue. |

### 4.1 Strict Neutrality & Audit Language Guardrail
- Adopted from `govt-highways-agent`:
  - **Prohibited vocabulary** in AI outputs: `"corrupt"`, `"scam"`, `"fraud"`, `"embezzlement"`, `"incompetent"`, `"guilty"`.
  - **Required objective framing:** *"Citizen satisfaction (1.8/5 across 42 verified reviews) diverges from reported financial utilization (84%); field verification recommended."*
  - **Mandatory 5-Field Priority Briefing** for all gaps with deterministic score $S \ge 65$:
    1. `why_important`
    2. `potential_impact`
    3. `required_action`
    4. `evidence_source` (clickable DB IDs & G.O. citations)
    5. `confidence_score` (explicitly displayed; `<0.75` flagged for manual verification)

---

## 5. Pipeline 4: Dual-Persona Vetri AI Copilot & Bilingual Hybrid RAG

Mounted directly in FastAPI (`/api/v1/ai/copilot/chat` via Server-Sent Events) — zero dead regex stubs. Automatically switches persona and toolset based on workspace & RBAC role:

### 5.1 Citizen Persona (Public Workspace — Makkal Arangam & Vetri TN)
- **Languages:** Tamil (`ta`), English (`en`), Tanglish input -> clean Tamil/English output.
- **Callable Tools:** `search_schemes_by_life_event`, `get_project_status_and_atr`, `check_active_gos_rag`, `find_similar_petitions`, `draft_structured_demand`.
- **Example:** Citizen asks in Tamil/Tanglish *"enga oorla drinking water varala, enna scheme irukku?"* -> Copilot lists active drinking water schemes in their district, cites the active G.O., shows 2 active local petitions to endorse, or pre-fills a Makkal Arangam demand form.

### 5.2 Official Persona (Official Workspace — Nodal Officer / Collector / CMO)
- **Context Injection:** Automatically receives `{ current_route, active_entity_type, active_entity_id, active_district_id, active_department_id }`.
- **Callable Tools:** `get_gap_dossier`, `summarize_petition_thread`, `search_active_gos_rag`, `draft_bilingual_atr`, `extract_directive_from_notes`, `get_dual_contacts`.
- **Key Workflows:**
  1. **AI ATR Co-Drafter:** Reads a 10,000-signature demand thread + linked project + relevant G.O.s -> outputs a structured bilingual (`en` + `ta`) draft ATR marked `AI DRAFT — REQUIRES OFFICER REVIEW`.
  2. **Chat-to-Directive Extractor:** Extracts `{ title, assignee_position_id, co_owner_depts, due_date, required_evidence }` from official review notes -> officer clicks **"Confirm & Mint Directive"** -> creates official `DIR-YYYY-XXXX`.

### 5.3 Bilingual Hybrid RAG over G.O.s & Schemes
- Adopted from `tngov-2point0`:
  - **Ingestion:** PDF/text G.O.s -> 512-token chunks (64-token overlap) stored in `document_chunks` with FTS5 index + embedding vector.
  - **Retrieval Guardrails:**
    1. Hard metadata filter: `go_documents.status == 'ACTIVE'` (never cite superseded G.O.s as current policy).
    2. Hybrid fusion: Reciprocal Rank Fusion (RRF) of SQLite FTS5 BM25 + vector cosine similarity.
    3. **Confidence Floor:** If top cosine similarity `< 0.72`, fall back to exact keyword citations and explicitly state: *"No exact active G.O. match found; showing closest keyword references."*
    4. **Mandatory Citations:** Every policy statement includes clickable `[G.O.(Ms) No. XX]` badge linking to the source record.

---

## 6. AI Quality, Regression & Evaluation Harness

- **Golden Dataset (`backend/tests/ai_eval_dataset.json`):** 100+ labelled Tamil, English, and Tanglish test cases covering:
  - Legitimate harsh policy criticism (must **PASS**, 0% false-positive censorship).
  - Profanity, caste slurs, threats in Tamil/Tanglish/English (must **FLAG/REJECT**, ≥95% precision).
  - Duplicate petition pairs across Tamil + English (must score ≥0.78 similarity).
  - Neutrality audit check (0% prohibited accusatory terms in generated gap briefings/ATRs).
- **Model Governance Dashboard (Admin):** Tracks AI auto-approve rate, HITL queue depth, citizen appeal overturn rate (target < 5%), and token budget burn.
