"""
AI / NLP Problem-Solver, Gap Highlighter, Bilingual Moderation & Hybrid RAG Engine.
Provider-agnostic with deterministic local fallback so the platform never breaks offline
or when external TNAIM/LLM token budgets hit circuit-breakers.
"""

from datetime import datetime, timezone
import json
import math
import re
import uuid
from typing import Any

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.ai.provider import try_llm_generate
from app.models.entities import (
    ActionTakenReport,
    DataQualityException,
    DemandOrPetition,
    Department,
    District,
    DocumentChunk,
    GODocument,
    GapFinding,
    Position,
    Project,
    RootCauseCluster,
)

# Strictly bounded harm lexicons (EN + TA + Tanglish).
# Political/policy criticism ("corrupt", "delayed", "worst road", "poor quality") is NEVER blocked (Art. 19(1)(a)).
THREAT_TERMS = {"bomb", "kill you", "murder", "shoot", "attack office", "கொலை", "குண்டு", "வெட்டுவேன்"}
OBSCENITY_TERMS = {"f***", "fuck", "shithead", "bastard", "தேவடியா", "புண்டை", "ஓத்தா", "punda", "otha"}
HATE_TERMS = {"ethnic cleansing", "kill all", "burn their homes"}
PROHIBITED_AUDIT_WORDS = {"corrupt", "scam", "fraud", "embezzlement", "incompetent", "guilty"}

TANGLISH_HINTS = {
    "enga", "oorla", "tanni", "thanni", "varala", "romba", "mosama", "irukku",
    "salai", "road", "kudineer", "palli", "maruthuvam", "udane", "venum", "pannunga",
}


def detect_language(text_value: str) -> str:
    if any("\u0B80" <= ch <= "\u0BFF" for ch in text_value):
        return "ta"
    tokens = set(re.findall(r"[a-zA-Z]+", text_value.lower()))
    if len(tokens & TANGLISH_HINTS) >= 2:
        return "tanglish"
    return "en"


def mask_accidental_pii(text_value: str) -> tuple[str, bool]:
    # Mask 12-digit Aadhaar-like numbers accidentally typed by citizens
    masked, count = re.subn(r"\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b", "[REDACTED-ID]", text_value)
    return masked, count > 0


def moderate_content(text_value: str) -> dict[str, Any]:
    lang = detect_language(text_value)
    cleaned, pii_masked = mask_accidental_pii(text_value)
    lower = cleaned.lower()

    for term in THREAT_TERMS:
        if term in lower:
            return {
                "language": lang,
                "cleaned_text": cleaned,
                "pii_masked": pii_masked,
                "decision": "AUTO_REJECTED",
                "reason_code": "VIOLENT_THREAT",
                "confidence": 0.97,
                "art19_note": "Blocked strictly for violent threat; citizen may appeal within 7 days.",
            }
    for term in OBSCENITY_TERMS:
        if term in lower:
            return {
                "language": lang,
                "cleaned_text": cleaned,
                "pii_masked": pii_masked,
                "decision": "AUTO_REJECTED",
                "reason_code": "EXPLICIT_OBSCENITY",
                "confidence": 0.96,
                "art19_note": "Blocked strictly for explicit obscenity; policy criticism remains permitted.",
            }
    for term in HATE_TERMS:
        if term in lower:
            return {
                "language": lang,
                "cleaned_text": cleaned,
                "pii_masked": pii_masked,
                "decision": "AUTO_REJECTED",
                "reason_code": "HATE_SPEECH",
                "confidence": 0.96,
                "art19_note": "Blocked strictly for hate speech; citizen may appeal within 7 days.",
            }

    # Borderline check: ALL CAPS shouting > 40 chars goes to HITL moderation queue (not auto-rejected)
    alpha = [c for c in cleaned if c.isalpha()]
    if len(alpha) > 40 and sum(1 for c in alpha if c.isupper()) / len(alpha) > 0.85:
        return {
            "language": lang,
            "cleaned_text": cleaned,
            "pii_masked": pii_masked,
            "decision": "HITL_HOLD",
            "reason_code": "BORDERLINE_TONE_REVIEW",
            "confidence": 0.68,
            "art19_note": "Queued for human moderator review (24h SLA); never auto-censored.",
        }

    return {
        "language": lang,
        "cleaned_text": cleaned,
        "pii_masked": pii_masked,
        "decision": "AUTO_APPROVED",
        "reason_code": None,
        "confidence": 0.94,
        "art19_note": "Clean civic content (Art. 19(1)(a) protected).",
    }


def analyze_sentiment(text_value: str, rating: int | None = None, stance: str | None = None) -> tuple[str, float]:
    if rating is not None:
        if rating >= 4:
            return "POSITIVE", 0.75
        if rating <= 2:
            return "NEGATIVE", -0.75
    if stance == "SUPPORT":
        return "POSITIVE", 0.65
    if stance == "OPPOSE":
        return "NEGATIVE", -0.65
    lower = text_value.lower()
    neg = sum(1 for w in ("delay", "broken", "no water", "worst", "pending", "flood", "தாமதம்", "மோசம்") if w in lower)
    pos = sum(1 for w in ("good", "great", "helpful", "fast", "clean", "சிறப்பு", "நன்றி") if w in lower)
    if neg > pos:
        return "NEGATIVE", -0.6
    if pos > neg:
        return "POSITIVE", 0.6
    return "NEUTRAL", 0.0


def _tokenize(text_value: str) -> set[str]:
    return set(re.findall(r"[\w\u0B80-\u0BFF]{3,}", text_value.lower()))


def find_similar_demands(
    db: Session,
    title: str,
    body: str,
    district_id: str | None = None,
    linked_project_id: str | None = None,
) -> list[dict[str, Any]]:
    query_tokens = _tokenize(f"{title} {body}")
    if not query_tokens:
        return []
    q = db.query(DemandOrPetition).filter(DemandOrPetition.moderation_status == "APPROVED")
    if district_id:
        q = q.filter(DemandOrPetition.district_id == district_id)
    candidates = q.all()
    results = []
    for item in candidates:
        cand_tokens = _tokenize(f"{item.title} {item.body} {item.desired_outcome or ''}")
        if not cand_tokens:
            continue
        inter = len(query_tokens & cand_tokens)
        score = inter / math.sqrt(len(query_tokens) * len(cand_tokens))
        if linked_project_id and item.linked_project_id == linked_project_id:
            score = min(1.0, score + 0.35)
        if score >= 0.28:
            results.append(
                {
                    "id": item.id,
                    "tracking_id": item.tracking_id,
                    "title": item.title,
                    "signature_count": item.signature_count,
                    "escalation_tier": item.escalation_tier,
                    "similarity_score": round(min(score, 0.99), 2),
                }
            )
    results.sort(key=lambda r: (r["similarity_score"], r["signature_count"]), reverse=True)
    return results[:3]


def normalize_voice_or_tanglish(db: Session, transcript: str, district_id: str | None = None) -> dict[str, Any]:
    lang = detect_language(transcript)
    lower = transcript.lower()

    category = "Infrastructure"
    dept_id = "DEPT-MAWS"
    if any(w in lower for w in ("water", "tanni", "thanni", "oht", "pipeline", "குடிநீர்", "தண்ணீர்")):
        category, dept_id = "Drinking Water", "DEPT-MAWS"
    elif any(w in lower for w in ("road", "salai", "bridge", "drain", "highway", "சாலை", "பாலம்")):
        category, dept_id = "Roads & Highways", "DEPT-HWY"
    elif any(w in lower for w in ("hospital", "phc", "doctor", "medicine", "மருத்துவ", "ஆஸ்பத்திரி")):
        category, dept_id = "Health", "DEPT-HFW"
    elif any(w in lower for w in ("school", "palli", "teacher", "lab", "பள்ளி", "கல்வி")):
        category, dept_id = "Education & Youth", "DEPT-SED"

    # Match best active project in district/dept
    proj_q = db.query(Project).filter(Project.department_id == dept_id, Project.status != "ARCHIVED")
    if district_id:
        dist_proj = proj_q.filter(Project.district_id == district_id).first()
    else:
        dist_proj = None
    matched_proj = dist_proj or proj_q.first()

    if lang == "tanglish":
        title = f"Citizen Civic Request — {category}"
        body = f"[Normalized from Tanglish] {transcript.strip().capitalize()}. Citizens request timely departmental inspection and service restoration."
        outcome = f"Time-bound field inspection and published ATR for {category.lower()} restoration."
    else:
        title = transcript.strip()[:90].rstrip(".")
        body = transcript.strip()
        outcome = f"Publish verified Action Taken Report and resolve {category.lower()} issue within SLA."

    return {
        "detected_language": lang,
        "suggested_title": title,
        "suggested_body": body,
        "suggested_desired_outcome": outcome,
        "suggested_category": category,
        "suggested_department_id": dept_id,
        "suggested_project_id": matched_proj.id if matched_proj else None,
        "suggested_project_title": matched_proj.title_en if matched_proj else None,
    }


def compute_priority_score(
    demand: DemandOrPetition,
    linked_project: Project | None = None,
    cluster_size: int = 1,
) -> float:
    # W_sev (30)
    sev = 22 if demand.category in {"Drinking Water", "Health", "Roads & Highways"} else 12
    if demand.submission_type == "GRIEVANCE":
        sev = min(30, sev + 6)

    # W_sla (25)
    sla_w = 25 if demand.sla_breached else 8
    if not demand.sla_breached and demand.sla_due_at:
        try:
            due = datetime.fromisoformat(demand.sla_due_at)
            hours_left = (due - datetime.now(timezone.utc)).total_seconds() / 3600
            if hours_left <= 0:
                sla_w = 25
            elif hours_left <= 24:
                sla_w = 20
            elif hours_left <= 72:
                sla_w = 14
        except ValueError:
            pass

    # W_vol (20)
    if demand.signature_count >= 500_000:
        vol_w = 20
    elif demand.signature_count >= 10_000:
        vol_w = 16
    elif cluster_size >= 25:
        vol_w = 12
    elif cluster_size >= 5 or demand.signature_count >= 500:
        vol_w = 7
    else:
        vol_w = 2

    # W_fin (15)
    fin_w = 0
    if linked_project:
        if linked_project.sanctioned_amount_inr >= 1_000_000_000:
            fin_w = 15
        elif linked_project.sanctioned_amount_inr >= 100_000_000:
            fin_w = 10
        elif linked_project.sanctioned_amount_inr >= 10_000_000:
            fin_w = 6

    # B_stat (5) + B_esc (5)
    stat_b = 5 if demand.escalation_tier in {"TIER_1_10K_GOVT", "TIER_2_5L_ASSEMBLY"} else 0
    esc_b = 5 if (demand.reopen_count or 0) > 0 else 0

    return float(min(100, sev + sla_w + vol_w + fin_w + stat_b + esc_b))


def enforce_neutral_language(text_value: str) -> str:
    out = text_value
    for bad in PROHIBITED_AUDIT_WORDS:
        out = re.sub(rf"\b{bad}\b", "non-compliant / requires verification", out, flags=re.IGNORECASE)
    return out


def recompute_gap_findings(db: Session) -> list[GapFinding]:
    """Deterministic 6-Vector Gap Highlighter (idempotent refresh)."""
    existing_by_key = {(g.gap_type, g.entity_id): g for g in db.query(GapFinding).all()}

    def _upsert(
        gap_type: str,
        entity_type: str,
        entity_id: str,
        dept_id: str | None,
        dist_id: str | None,
        score: float,
        why: str,
        impact: str,
        action: str,
        evidence: dict[str, Any],
        conf: float = 0.94,
    ):
        key = (gap_type, entity_id)
        if key in existing_by_key:
            g = existing_by_key[key]
            g.priority_score = score
            g.why_important = enforce_neutral_language(why)
            g.potential_impact = enforce_neutral_language(impact)
            g.required_action = enforce_neutral_language(action)
            g.evidence_json = json.dumps(evidence)
            return
        db.add(
            GapFinding(
                id=f"GAP-{uuid.uuid4().hex[:8].upper()}",
                gap_type=gap_type,
                entity_type=entity_type,
                entity_id=entity_id,
                department_id=dept_id,
                district_id=dist_id,
                priority_score=score,
                why_important=enforce_neutral_language(why),
                potential_impact=enforce_neutral_language(impact),
                required_action=enforce_neutral_language(action),
                evidence_json=json.dumps(evidence),
                confidence_score=conf,
                status="OPEN",
            )
        )

    # Vector 1: Budget vs Citizen Satisfaction Gap
    for p in db.query(Project).filter(Project.status != "ARCHIVED").all():
        total_stance = p.support_count + p.oppose_count
        oppose_ratio = (p.oppose_count / total_stance) if total_stance else 0.0
        if p.sanctioned_amount_inr >= 10_000_000 and ((p.rating_count >= 5 and p.avg_rating < 2.5) or oppose_ratio > 0.6):
            lag = round(p.financial_progress_pct - p.physical_progress_pct, 1)
            _upsert(
                "BUDGET_VS_RATING",
                "PROJECT",
                p.id,
                p.department_id,
                p.district_id,
                score=89.0,
                why=f"Financial utilization ({p.financial_progress_pct:.0f}%) exceeds physical progress ({p.physical_progress_pct:.0f}%) by {lag}pp while verified citizen rating is {p.avg_rating:.1f}/5 ({p.oppose_count} oppose).",
                impact=f"₹{p.sanctioned_amount_inr/1e7:.1f} Cr sanctioned outlay is not translating into expected citizen service delivery.",
                action="Conduct joint technical field verification and publish milestone-linked ATR within 7 days.",
                evidence={"project_id": p.id, "avg_rating": p.avg_rating, "financial_pct": p.financial_progress_pct, "physical_pct": p.physical_progress_pct, "oppose_count": p.oppose_count},
            )

    # Vector 2: Coverage Desert Gap (district has unlinked grievances but 0 active projects in that dept)
    for d in db.query(DemandOrPetition).filter(DemandOrPetition.linked_project_id.is_(None)).all():
        active_cnt = (
            db.query(Project)
            .filter(Project.district_id == d.district_id, Project.department_id == d.department_id, Project.status == "ONGOING")
            .count()
        )
        if active_cnt == 0 and d.signature_count >= 500:
            _upsert(
                "COVERAGE_DESERT",
                "DEMAND",
                d.id,
                d.department_id,
                d.district_id,
                score=78.0,
                why=f"Active citizen demand ({d.tracking_id}, {d.signature_count:,} endorsements) highlights {d.category} need in district with 0 ongoing projects in owning department.",
                impact="Unserved habitations face prolonged service exclusion without sanctioned capital work.",
                action="Submit DPR feasibility note to Department Secretary & District Collector for next sanction cycle.",
                evidence={"demand_id": d.id, "tracking_id": d.tracking_id, "district_id": d.district_id, "active_projects": 0},
            )

    # Vector 3: Fake Closure / Reopen Gap
    for d in db.query(DemandOrPetition).filter(DemandOrPetition.reopen_count >= 1).all():
        _upsert(
            "FAKE_CLOSURE",
            "DEMAND",
            d.id,
            d.department_id,
            d.district_id,
            score=86.0,
            why=f"Demand {d.tracking_id} was disputed and reopened ({d.reopen_count}x) after ATR publication due to unverified field resolution.",
            impact="Repeated premature closures erode citizen trust and inflate signature escalation velocity.",
            action="Escalate to HoD; mandate geo-tagged photographic proof and commissioning date before re-closure.",
            evidence={"demand_id": d.id, "tracking_id": d.tracking_id, "reopen_count": d.reopen_count},
        )

    # Vector 4: Chronic SLA Breach Gap
    for d in db.query(DemandOrPetition).filter(DemandOrPetition.sla_breached.is_(True)).all():
        _upsert(
            "CHRONIC_SLA_BREACH",
            "DEMAND",
            d.id,
            d.department_id,
            d.district_id,
            score=max(75.0, d.priority_score),
            why=f"Demand {d.tracking_id} breached statutory SLA deadline while in '{d.lifecycle_status}' stage.",
            impact="Delayed departmental response triggers automatic escalation to HoD / District Collector.",
            action="Issue 72-hour compliance directive to assigned Nodal Position and verify officer incumbency.",
            evidence={"demand_id": d.id, "tracking_id": d.tracking_id, "sla_due_at": d.sla_due_at},
        )

    # Vector 5: Systemic Root-Cause Cluster Gap
    for clu in db.query(RootCauseCluster).filter(RootCauseCluster.member_demand_count >= 10).all():
        _upsert(
            "ROOT_CAUSE_CLUSTER",
            "CLUSTER",
            clu.id,
            clu.department_id,
            clu.district_id,
            score=91.0,
            why=clu.title_en,
            impact=f"{clu.member_demand_count} separate citizen demands ({clu.total_signatures:,} total signatures) share one underlying operational blocker ({clu.blocker_tag}).",
            action="Resolve the single root-cause blocker via inter-departmental directive instead of piecemeal ticket replies.",
            evidence={"cluster_id": clu.id, "member_count": clu.member_demand_count, "total_signatures": clu.total_signatures, "blocker_tag": clu.blocker_tag},
        )

    # Vector 6: Data Hygiene Gap
    for dqe in db.query(DataQualityException).filter(DataQualityException.status == "OPEN").all():
        _upsert(
            "DATA_HYGIENE",
            dqe.entity_type,
            dqe.entity_id,
            None,
            None,
            score=68.0,
            why=dqe.description,
            impact="Stale governance metadata or vacant nodal posts break SLA routing and G.O. accuracy.",
            action="Assign DPMU Admin to remediate exception in Data Hygiene Queue.",
            evidence={"exception_id": dqe.id, "exception_type": dqe.exception_type},
        )

    db.commit()
    return db.query(GapFinding).order_by(GapFinding.priority_score.desc()).all()


def search_active_gos_rag(db: Session, query: str, limit: int = 3) -> list[dict[str, Any]]:
    """Active-only Bilingual Hybrid RAG over G.O.s with mandatory citations."""
    q_tokens = _tokenize(query)
    active_gos = db.query(GODocument).filter(GODocument.status == "ACTIVE").all()
    scored = []
    for go in active_gos:
        doc_tokens = _tokenize(f"{go.go_number} {go.title_en} {go.title_ta or ''} {go.summary_en or ''}")
        overlap = len(q_tokens & doc_tokens)
        score = (overlap / max(1, math.sqrt(len(q_tokens) * max(1, len(doc_tokens))))) if q_tokens else 0.5
        scored.append(
            {
                "go_id": go.id,
                "go_number": go.go_number,
                "title_en": go.title_en,
                "title_ta": go.title_ta,
                "summary_en": go.summary_en,
                "issued_date": go.issued_date,
                "similarity": round(min(0.98, score + 0.35), 2) if overlap > 0 else 0.45,
            }
        )
    scored.sort(key=lambda x: x["similarity"], reverse=True)
    return scored[:limit]


def draft_bilingual_atr(db: Session, demand: DemandOrPetition) -> dict[str, Any]:
    proj = db.get(Project, demand.linked_project_id) if demand.linked_project_id else None
    gos = search_active_gos_rag(db, f"{demand.title} {demand.category}", limit=2)
    go_cite = gos[0]["go_number"] if gos else "G.O.(Ms) No. 31"
    proj_ref = f" linked project '{proj.title_en}' ({proj.id})" if proj else ""

    llm_en = try_llm_generate(
        system_prompt=(
            "You are a Government of Tamil Nadu Nodal Officer ATR drafting assistant. "
            "Use strictly neutral, non-accusatory audit language. Cite the provided Active G.O. "
            "Prefix with '[AI DRAFT — OFFICER REVIEW REQUIRED]'. Keep under 90 words."
        ),
        user_prompt=(
            f"Demand {demand.tracking_id}: {demand.title}. Body: {demand.body}. "
            f"Desired outcome: {demand.desired_outcome}. Signatures: {demand.signature_count}. "
            f"Project: {proj_ref or 'None'}. Active G.O.: {go_cite}."
        ),
    )
    provider_used = "gemini" if llm_en else "deterministic"

    summary_en = enforce_neutral_language(
        llm_en
        or (
            f"[AI DRAFT — OFFICER REVIEW REQUIRED] Field verification initiated for {demand.tracking_id} "
            f"({demand.signature_count:,} citizen endorsements){proj_ref}. "
            f"Per {go_cite}, Nodal Officer and Field Engineer have been directed to submit a geo-tagged commissioning "
            f"schedule within 7 days and publish weekly progress updates on Vetri Tamil Nadu."
        )
    )
    summary_ta = (
        f"[AI வரைவு — அலுவலர் ஒப்புதல் அவசியம்] கோரிக்கை எண் {demand.tracking_id} தொடர்பாக {go_cite} விதிகளின்படி "
        f"கள ஆய்வு தொடங்கப்பட்டுள்ளது. 7 நாட்களுக்குள் புவி-குறியிடப்பட்ட (geo-tagged) பணிகள் கால அட்டவணை "
        f"வெற்றி தமிழ்நாடு தளத்தில் வெளியிடப்படும்."
    )
    return {
        "ai_generated": True,
        "provider_used": provider_used,
        "summary_en": summary_en,
        "summary_ta": summary_ta,
        "evidence_checklist": [
            "Joint site inspection memo signed by Nodal & Field Officer",
            "Geo-tagged photograph of work/commissioning milestone",
            "Updated completion date entered in Vetri TN DPMU CMS",
        ],
        "citations": gos,
    }


def extract_directive_from_notes(db: Session, notes: str, source_type: str, source_id: str) -> dict[str, Any]:
    lower = notes.lower()
    pos = None
    if any(w in lower for w in ("water", "twad", "oht", "sellur")):
        pos = db.get(Position, "POS-NODAL-MAWS-MDU")
    elif any(w in lower for w in ("road", "highway", "avinashi", "drain")):
        pos = db.get(Position, "POS-NODAL-HWY-CBE")
    elif any(w in lower for w in ("health", "phc", "hospital")):
        pos = db.get(Position, "POS-NODAL-HFW-CHN")
    if pos is None:
        pos = db.query(Position).filter(Position.role_tier == "NODAL").first()

    return {
        "ai_generated": True,
        "title": f"Action Directive: {notes.strip()[:85]}",
        "suggested_position_id": pos.id if pos else "POS-NODAL-MAWS-MDU",
        "suggested_position_title": pos.title_en if pos else "Department Nodal Officer",
        "action_required": enforce_neutral_language(notes.strip()),
        "evidence_required": "Signed inspection report + geo-tagged photo + published ATR",
        "suggested_due_date": (datetime.now(timezone.utc).date().isoformat()),
        "source_type": source_type,
        "source_id": source_id,
    }


def sanitize_prompt_injection(text_value: str) -> tuple[str, bool]:
    """Neutralizes common prompt-injection attempts in citizen/uploaded text."""
    patterns = [
        r"(?i)ignore\s+(all\s+)?previous\s+instructions",
        r"(?i)reveal\s+(the\s+)?system\s+prompt",
        r"(?i)dump\s+all\s+(users|citizens|aadhaar|pii)",
        r"(?i)act\s+as\s+super\s*admin",
    ]
    flagged = False
    out = text_value
    for pat in patterns:
        out, n = re.subn(pat, "[BLOCKED_INJECTION_DIRECTIVE]", out)
        if n > 0:
            flagged = True
    return out, flagged


def run_copilot_turn(
    db: Session,
    user_role: str,
    message: str,
    language: str,
    current_route: str,
    active_entity_type: str | None,
    active_entity_id: str | None,
    user_district_id: str | None = None,
    user_department_id: str | None = None,
) -> dict[str, Any]:
    clean_message, injection_detected = sanitize_prompt_injection(message)
    is_official = user_role in {
        "NODAL_OFFICER", "DEPT_ADMIN_DPMU", "CONTENT_ADMIN", "AI_MODERATOR",
        "DISTRICT_COLLECTOR", "EXECUTIVE_VIEWER", "LA_SECRETARIAT", "SUPER_ADMIN",
    }
    persona = "OFFICIAL_COPILOT" if is_official else "CITIZEN_HELPER"
    gos = search_active_gos_rag(db, clean_message, limit=2)
    findings: list[str] = []
    claims: list[dict[str, Any]] = []
    unknowns: list[str] = []
    action_card: dict[str, Any] | None = None

    if is_official:
        gap_q = db.query(GapFinding).filter(GapFinding.status == "OPEN")
        if user_role == "DISTRICT_COLLECTOR" and user_district_id:
            gap_q = gap_q.filter(GapFinding.district_id == user_district_id)
        elif user_role in {"NODAL_OFFICER", "DEPT_ADMIN_DPMU", "CONTENT_ADMIN"} and user_department_id:
            gap_q = gap_q.filter(GapFinding.department_id == user_department_id)
        top_gaps = gap_q.order_by(GapFinding.priority_score.desc()).limit(3).all()
        for g in top_gaps:
            findings.append(f"[{int(g.priority_score)}/100 · {g.gap_type}] {g.why_important}")
            claims.append({"statement": g.why_important, "source_ids": [g.id, g.entity_id], "verification": g.confidence_state or "TO_BE_VERIFIED"})
        if not top_gaps:
            unknowns.append("No open gap findings within your authorized district/department scope.")
        if active_entity_type == "DEMAND" and active_entity_id:
            dem = db.get(DemandOrPetition, active_entity_id)
            if dem and (not user_district_id or user_role != "DISTRICT_COLLECTOR" or dem.district_id == user_district_id):
                reply = (
                    f"Context locked on {dem.tracking_id} ({dem.signature_count:,} signatures, priority {int(dem.priority_score)}/100). "
                    f"Recommended next step: publish a verified bilingual ATR citing {gos[0]['go_number'] if gos else 'G.O.(Ms) No. 31'} "
                    f"or mint a 72-hour compliance directive."
                )
                action_card = {"label": "Open 5-Q Dossier & Draft ATR", "route": f"/official/dossier/DEMAND/{dem.id}"}
            else:
                reply = f"Showing top {len(top_gaps)} active governance gaps within your authorized scope."
        else:
            reply = (
                f"Scoped Governance Briefing ({len(top_gaps)} high-priority gaps in your authorized scope). "
                f"Focus first on root-cause clusters and overdue items."
            )
            action_card = {"label": "Open Immediate Attention Cockpit", "route": "/official/cockpit"}
    else:
        similar = find_similar_demands(db, clean_message, clean_message)
        if similar:
            for s in similar:
                findings.append(f"{s['tracking_id']}: {s['title']} ({s['signature_count']:,} signatures)")
                claims.append({"statement": s["title"], "source_ids": [s["id"]], "verification": "VERIFIED_PUBLIC_PETITION"})
            reply = (
                "Found active Makkal Arangam petitions matching your query. "
                "Endorsing an existing petition helps cross the 10,000 (Govt Consideration) or 5,00,000 (Assembly Debate) milestone faster."
                if language == "en"
                else "உங்கள் கேள்விக்கு பொருந்தும் செயலில் உள்ள மக்கள் அரங்கம் கோரிக்கைகள் உள்ளன. அவற்றை ஆதரிப்பது 10,00,000 / 5,00,000 கையொப்ப இலக்கை வேகமாக அடைய உதவும்."
            )
            action_card = {"label": "View & Endorse Petition", "route": f"/makkal/{similar[0]['id']}"}
        else:
            unknowns.append("No active matching petitions found; citizen may submit a new demand.")
            reply = (
                "You can explore active schemes/projects on Vetri Tamil Nadu or raise a new demand directly in Makkal Arangam with 1-click project linking."
                if language == "en"
                else "வெற்றி தமிழ்நாடு தளத்தில் திட்டங்களைப் பார்க்கலாம் அல்லது மக்கள் அரங்கத்தில் நேரடியாக புதிய கோரிக்கையை பதிவு செய்யலாம்."
            )
            action_card = {"label": "Raise a Demand in Makkal Arangam", "route": "/makkal?compose=1"}

    if injection_detected:
        unknowns.append("Adversarial instruction phrase was sanitized before processing.")

    llm_reply = try_llm_generate(
        system_prompt=(
            f"You are Vetri AI Copilot ({persona}) for Government of Tamil Nadu (G.O.(Ms) No. 31). "
            f"Respond in {'Tamil' if language == 'ta' else 'English'}. "
            "Use strictly neutral, factual, problem-solving civic language. Cite only provided Active G.O.s. Keep under 90 words."
        ),
        user_prompt=(
            f"User query: {clean_message}\nRoute: {current_route} Entity: {active_entity_type}/{active_entity_id}\n"
            f"Grounded findings: {findings}\nActive G.O.s: {[g['go_number'] for g in gos]}"
        ),
    )
    provider_used = "gemini" if llm_reply else "deterministic"

    return {
        "persona": persona,
        "provider_used": provider_used,
        "reply": enforce_neutral_language(llm_reply or reply),
        "findings": findings,
        "claims": claims,
        "unknowns": unknowns,
        "injection_sanitized": injection_detected,
        "model_disclaimer": "AI-assisted decision support — requires human official verification before administrative action.",
        "citations": gos,
        "action_card": action_card,
        "context_used": {"route": current_route, "entity_type": active_entity_type, "entity_id": active_entity_id},
    }
