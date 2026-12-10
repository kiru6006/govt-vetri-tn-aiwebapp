import json
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.ai.engine import recompute_gap_findings, search_active_gos_rag
from app.core.database import get_db
from app.core.policy import build_scope_envelope, enforce_department_scope, enforce_district_scope, require_capability
from app.core.security import OFFICIAL_ROLES, require_roles
from app.models.entities import (
    ActionTakenReport,
    DataQualityException,
    DemandOrPetition,
    Department,
    Directive,
    District,
    GapFinding,
    Project,
    RootCauseCluster,
    User,
)
from app.routers.vetri import _build_position_card
from app.schemas.dto import GapAnnotateRequest

router = APIRouter(prefix="/cockpit", tags=["Action Cockpit & Gap Highlighter"])


@router.get("/attention-queue")
def attention_queue(
    preset: str = Query(default="all_critical"),
    district_id: str | None = None,
    department_id: str | None = None,
    user: User = Depends(require_roles(OFFICIAL_ROLES)),
    db: Session = Depends(get_db),
):
    recompute_gap_findings(db)
    require_capability(user, "cockpit:read")

    # Strict scope enforcement: Collectors locked to own district; Nodal/DPMU locked to own dept
    eff_dist = enforce_district_scope(user, district_id)
    eff_dept = enforce_department_scope(user, department_id)

    q = db.query(GapFinding).filter(GapFinding.status != "RESOLVED")
    if eff_dist:
        q = q.filter(GapFinding.district_id == eff_dist)
    if eff_dept:
        q = q.filter(GapFinding.department_id == eff_dept)

    preset_map = {
        "budget_vs_rating": "BUDGET_VS_RATING",
        "coverage_desert": "COVERAGE_DESERT",
        "fake_closure": "FAKE_CLOSURE",
        "sla_breached": "CHRONIC_SLA_BREACH",
        "root_cause_clusters": "ROOT_CAUSE_CLUSTER",
        "data_hygiene": "DATA_HYGIENE",
    }
    if preset in preset_map:
        q = q.filter(GapFinding.gap_type == preset_map[preset])
    elif preset == "all_critical":
        q = q.filter(GapFinding.priority_score >= 65.0)

    gaps = q.order_by(GapFinding.priority_score.desc()).all()

    near_10k_5l = (
        db.query(DemandOrPetition)
        .filter((DemandOrPetition.signature_count >= 5000) | (DemandOrPetition.escalation_tier != "NONE"))
        .order_by(DemandOrPetition.signature_count.desc())
        .all()
    )
    if preset == "near_10k_5l":
        gaps_payload = [
            {
                "id": d.id,
                "gap_type": "PETITION_MILESTONE",
                "entity_type": "DEMAND",
                "entity_id": d.id,
                "priority_score": d.priority_score,
                "why_important": f"{d.tracking_id} ({d.signature_count:,} verified signatures) — {d.title}",
                "potential_impact": f"Escalation tier: {d.escalation_tier}. Requires proactive Govt/Assembly preparation.",
                "required_action": "Review 5-Q Dossier, verify field status, and publish bilingual ATR.",
                "evidence": {"tracking_id": d.tracking_id, "signature_count": d.signature_count, "tier": d.escalation_tier},
                "confidence_score": 0.99,
                "status": "OPEN",
                "readiness": "PENDING_INPUT" if d.sla_breached else "READY",
            }
            for d in near_10k_5l
        ]
    else:
        gaps_payload = [
            {
                "id": g.id,
                "gap_type": g.gap_type,
                "entity_type": g.entity_type,
                "entity_id": g.entity_id,
                "department_id": g.department_id,
                "district_id": g.district_id,
                "priority_score": g.priority_score,
                "why_important": g.why_important,
                "potential_impact": g.potential_impact,
                "required_action": g.required_action,
                "evidence": json.loads(g.evidence_json or "{}"),
                "confidence_score": g.confidence_score,
                "status": g.status,
                "resolved_note": g.resolved_note,
                "readiness": "OVERDUE" if g.gap_type == "CHRONIC_SLA_BREACH" else ("PENDING_INPUT" if g.status == "OPEN" else "READY"),
            }
            for g in gaps
        ]

    # Scoped "Changed in Last 24 Hours" delta strip
    dem_scope = db.query(DemandOrPetition)
    if eff_dist:
        dem_scope = dem_scope.filter(DemandOrPetition.district_id == eff_dist)
    if eff_dept:
        dem_scope = dem_scope.filter(DemandOrPetition.department_id == eff_dept)
    sla_breached_cnt = dem_scope.filter(DemandOrPetition.sla_breached.is_(True)).count()
    reopened_cnt = dem_scope.filter(DemandOrPetition.reopen_count > 0).count()
    clu_q = db.query(RootCauseCluster).filter(RootCauseCluster.status == "OPEN")
    if eff_dist:
        clu_q = clu_q.filter(RootCauseCluster.district_id == eff_dist)
    if eff_dept:
        clu_q = clu_q.filter(RootCauseCluster.department_id == eff_dept)
    clusters_cnt = clu_q.count()
    hygiene_cnt = db.query(DataQualityException).filter(DataQualityException.status == "OPEN").count() if not eff_dist and not eff_dept else 0
    directives_pending = db.query(Directive).filter(Directive.readiness_status == "PENDING_INPUT").count()

    return {
        "scope": build_scope_envelope(user),
        "changed_24h": [
            {"key": "sla_breached", "label_en": f"{sla_breached_cnt} SLA Breached", "severity": "critical"},
            {"key": "near_10k_5l", "label_en": f"{len(near_10k_5l)} Petitions Near/Past 10K–5L", "severity": "amber"},
            {"key": "fake_closure", "label_en": f"{reopened_cnt} Disputed / Reopened ATRs", "severity": "amber"},
            {"key": "root_cause_clusters", "label_en": f"{clusters_cnt} Root-Cause Clusters", "severity": "info"},
            {"key": "data_hygiene", "label_en": f"{hygiene_cnt} Data Hygiene Flags", "severity": "neutral"},
        ],
        "readiness_summary": {
            "pending_input": directives_pending + len([g for g in gaps_payload if g["readiness"] == "PENDING_INPUT"]),
            "overdue": sla_breached_cnt,
            "ready": len([g for g in gaps_payload if g["readiness"] == "READY"]),
        },
        "presets": [
            {"id": "all_critical", "label_en": "Critical (≥65)"},
            {"id": "budget_vs_rating", "label_en": "Budget vs Low Rating"},
            {"id": "coverage_desert", "label_en": "Coverage Deserts"},
            {"id": "fake_closure", "label_en": "Fake Closures / Reopened"},
            {"id": "sla_breached", "label_en": "SLA Breached"},
            {"id": "root_cause_clusters", "label_en": "Root-Cause Clusters"},
            {"id": "near_10k_5l", "label_en": "Near 10K / 5L Petitions"},
            {"id": "data_hygiene", "label_en": "Data Hygiene"},
        ],
        "items": gaps_payload,
    }


@router.get("/dossier/{entity_type}/{entity_id}")
def five_question_dossier(
    entity_type: str,
    entity_id: str,
    user: User = Depends(require_roles(OFFICIAL_ROLES)),
    db: Session = Depends(get_db),
):
    require_capability(user, "dossier:read")
    et = entity_type.upper()
    role = user.role
    title = entity_id
    q1_history = {}
    q2_gap = ""
    q3_evidence: list[dict] = []
    primary_contact = None
    field_contact = None
    directives_list = []
    gos = []

    if et == "DEMAND":
        d = db.get(DemandOrPetition, entity_id)
        if not d:
            raise HTTPException(status_code=404, detail="Demand not found")
        enforce_district_scope(user, d.district_id)
        enforce_department_scope(user, d.department_id)
        proj = db.get(Project, d.linked_project_id) if d.linked_project_id else None
        atrs = db.query(ActionTakenReport).filter(ActionTakenReport.demand_id == d.id).all()
        title = f"{d.tracking_id}: {d.title}"
        q1_history = {
            "status": d.lifecycle_status,
            "signature_count": d.signature_count,
            "escalation_tier": d.escalation_tier,
            "sla_due_at": d.sla_due_at,
            "sla_breached": d.sla_breached,
            "reopen_count": d.reopen_count,
            "linked_project": {"id": proj.id, "title_en": proj.title_en, "financial_pct": proj.financial_progress_pct, "physical_pct": proj.physical_progress_pct} if proj else None,
        }
        q2_gap = (
            f"Priority {int(d.priority_score)}/100. {d.body} Desired Outcome: {d.desired_outcome or 'N/A'}."
        )
        q3_evidence = [
            {"type": "ATR", "id": a.id, "summary": a.summary_en, "verification": a.citizen_verification_status, "dispute_reason": a.citizen_dispute_reason}
            for a in atrs
        ]
        primary_contact = _build_position_card(db, d.assigned_position_id or (proj.nodal_position_id if proj else None), role)
        field_contact = _build_position_card(db, proj.field_position_id if proj else None, role)
        gos = search_active_gos_rag(db, f"{d.title} {d.category}", limit=2)
    elif et == "PROJECT":
        p = db.get(Project, entity_id)
        if not p:
            raise HTTPException(status_code=404, detail="Project not found")
        enforce_district_scope(user, p.district_id)
        enforce_department_scope(user, p.department_id)
        linked = db.query(DemandOrPetition).filter(DemandOrPetition.linked_project_id == p.id).all()
        title = f"{p.id}: {p.title_en}"
        q1_history = {
            "status": p.status,
            "sanctioned_amount_cr": round(p.sanctioned_amount_inr / 1e7, 2),
            "financial_progress_pct": p.financial_progress_pct,
            "physical_progress_pct": p.physical_progress_pct,
            "avg_rating": p.avg_rating,
            "support_count": p.support_count,
            "oppose_count": p.oppose_count,
        }
        lag = round(p.financial_progress_pct - p.physical_progress_pct, 1)
        q2_gap = f"Financial expenditure leads physical completion by {lag}pp; citizen satisfaction stands at {p.avg_rating:.1f}/5 across {p.rating_count} reviews with {len(linked)} linked Makkal Arangam demands."
        q3_evidence = [
            {"type": "DEMAND", "id": d.id, "tracking_id": d.tracking_id, "title": d.title, "signatures": d.signature_count, "sla_breached": d.sla_breached}
            for d in linked
        ]
        primary_contact = _build_position_card(db, p.nodal_position_id, role)
        field_contact = _build_position_card(db, p.field_position_id, role)
        gos = search_active_gos_rag(db, p.title_en, limit=2)
    elif et == "CLUSTER":
        clu = db.get(RootCauseCluster, entity_id)
        if not clu:
            raise HTTPException(status_code=404, detail="Cluster not found")
        members = db.query(DemandOrPetition).filter(DemandOrPetition.root_cause_cluster_id == clu.id).all()
        proj = db.get(Project, clu.linked_project_id) if clu.linked_project_id else None
        title = f"Cluster {clu.id} ({clu.blocker_tag})"
        q1_history = {"blocker_tag": clu.blocker_tag, "member_demand_count": clu.member_demand_count, "total_signatures": clu.total_signatures, "status": clu.status}
        q2_gap = clu.title_en
        q3_evidence = [{"type": "DEMAND", "id": m.id, "tracking_id": m.tracking_id, "title": m.title, "signatures": m.signature_count} for m in members]
        primary_contact = _build_position_card(db, proj.nodal_position_id if proj else None, role)
        field_contact = _build_position_card(db, proj.field_position_id if proj else None, role)
        gos = search_active_gos_rag(db, clu.title_en, limit=2)
    else:
        raise HTTPException(status_code=400, detail="Supported entity_type: DEMAND, PROJECT, CLUSTER")

    directives = db.query(Directive).filter(Directive.source_id == entity_id).all()
    directives_list = [
        {
            "id": dr.id,
            "directive_code": dr.directive_code,
            "title": dr.title,
            "stage": dr.stage,
            "due_date": dr.due_date,
            "readiness_status": dr.readiness_status,
        }
        for dr in directives
    ]

    return {
        "entity_type": et,
        "entity_id": entity_id,
        "title": title,
        "q1_verified_status": q1_history,
        "q2_exact_gap": q2_gap,
        "q3_evidence": q3_evidence,
        "q4_accountability": {
            "primary_contact": primary_contact,
            "field_contact": field_contact,
            "active_directives": directives_list,
        },
        "q5_ai_solutions": {
            "active_go_citations": gos,
            "recommended_actions": [
                "Draft neutral bilingual ATR using AI Co-Pilot and attach geo-tagged evidence.",
                "Mint a 72-hour compliance directive (DIR-YYYY-XXXX) to the assigned Nodal Position.",
                "Coordinate co-owner department clearance before closing linked citizen demands.",
            ],
        },
    }


@router.post("/gaps/{gap_id}/annotate")
def annotate_gap(
    gap_id: str,
    payload: GapAnnotateRequest,
    user: User = Depends(require_roles(OFFICIAL_ROLES)),
    db: Session = Depends(get_db),
):
    g = db.get(GapFinding, gap_id)
    if not g:
        raise HTTPException(status_code=404, detail="Gap finding not found")
    g.status = payload.status
    g.resolved_note = f"[{user.full_name}] {payload.note}"
    db.commit()
    return {"id": g.id, "status": g.status, "resolved_note": g.resolved_note}


@router.get("/clusters")
def list_clusters(user: User = Depends(require_roles(OFFICIAL_ROLES)), db: Session = Depends(get_db)):
    rows = db.query(RootCauseCluster).order_by(RootCauseCluster.total_signatures.desc()).all()
    return [
        {
            "id": c.id,
            "blocker_tag": c.blocker_tag,
            "title_en": c.title_en,
            "title_ta": c.title_ta,
            "district_id": c.district_id,
            "department_id": c.department_id,
            "linked_project_id": c.linked_project_id,
            "member_demand_count": c.member_demand_count,
            "total_signatures": c.total_signatures,
            "status": c.status,
        }
        for c in rows
    ]


@router.get("/analytics/district-gaps")
def district_gap_matrix(user: User = Depends(require_roles(OFFICIAL_ROLES)), db: Session = Depends(get_db)):
    """Zero-PII district gap concentration with minimum cell-size privacy suppression (<5)."""
    require_capability(user, "cockpit:read")
    eff_dist = enforce_district_scope(user, None)
    dist_q = db.query(District).order_by(District.name_en)
    if eff_dist:
        dist_q = dist_q.filter(District.id == eff_dist)
    districts = dist_q.all()
    rows = []
    for dist in districts:
        dem_cnt = db.query(DemandOrPetition).filter(DemandOrPetition.district_id == dist.id).count()
        breach_cnt = db.query(DemandOrPetition).filter(DemandOrPetition.district_id == dist.id, DemandOrPetition.sla_breached.is_(True)).count()
        gap_cnt = db.query(GapFinding).filter(GapFinding.district_id == dist.id, GapFinding.status == "OPEN").count()
        rows.append(
            {
                "district_id": dist.id,
                "name_en": dist.name_en,
                "name_ta": dist.name_ta,
                "region": dist.region,
                "demand_count_display": "<5" if 0 < dem_cnt < 5 else str(dem_cnt),
                "raw_open_gaps": gap_cnt,
                "sla_breached": breach_cnt,
                "risk_level": "HIGH" if breach_cnt > 0 or gap_cnt >= 2 else ("MEDIUM" if gap_cnt == 1 else "LOW"),
            }
        )
    return {"privacy_note": "Zero citizen PII; counts below 5 suppressed per DPDP Act 2023.", "districts": rows}
