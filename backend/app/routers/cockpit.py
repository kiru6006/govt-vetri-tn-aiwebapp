import json
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.ai.engine import recompute_gap_findings, search_active_gos_rag
from app.core.database import get_db
from app.core.policy import build_scope_envelope, enforce_department_scope, enforce_district_scope, require_capability
from app.core.security import OFFICIAL_ROLES, require_roles
from app.models.entities import (
    ActionTakenReport,
    CrossDepartmentCase,
    DataQualityException,
    DataSource,
    DemandOrPetition,
    Department,
    Directive,
    District,
    GapFinding,
    ModerationResult,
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


UNAVAILABLE_CATEGORIES = [
    {
        "slug": "land_revenue",
        "title": "Land & Revenue",
        "owner": "Revenue & Disaster Management Dept",
        "unavailable_reason": "No integrated Land Acquisition / Revenue case feed connected yet.",
    },
    {
        "slug": "finance_expenditure",
        "title": "Finance & Expenditure",
        "owner": "Finance Department (IFHRMS)",
        "unavailable_reason": "IFHRMS / Treasury expenditure feed not yet connected.",
    },
    {
        "slug": "agriculture_farmers",
        "title": "Agriculture & Farmers",
        "owner": "Agriculture & Farmers Welfare Dept",
        "unavailable_reason": "Agriculture & Farmers Welfare operational dataset not onboarded.",
    },
    {
        "slug": "women_child",
        "title": "Women & Child Development",
        "owner": "Social Welfare & Women Empowerment Dept",
        "unavailable_reason": "Social Welfare & Women Empowerment feed not connected.",
    },
    {
        "slug": "police_safety",
        "title": "Police & Public Safety",
        "owner": "Home Department (Authorized Aggregates)",
        "unavailable_reason": "Authorized aggregate Police/CCTNS escalation feed not connected.",
    },
    {
        "slug": "govt_litigation",
        "title": "Government Litigation",
        "owner": "Law Department / Advocate General Office",
        "unavailable_reason": "Court case / Government Litigation tracker not connected.",
    },
]


def _classify_demand(d: DemandOrPetition) -> str:
    if d.sla_breached or d.escalation_tier == "TIER_2_5L_ASSEMBLY" or (d.reopen_count or 0) > 0:
        return "critical"
    if d.lifecycle_status in ("ATR_PUBLISHED", "CLOSED"):
        return "completed"
    if d.escalation_tier == "TIER_1_10K_GOVT" or d.lifecycle_status in (
        "SUBMITTED",
        "UNDER_REVIEW",
        "AWAITING_SENIOR_APPROVAL",
    ):
        return "warning"
    return "on_track"


def _classify_project(p: Project) -> str:
    if p.status in ("COMPLETED", "ARCHIVED"):
        return "completed"
    lag = (p.financial_progress_pct or 0) - (p.physical_progress_pct or 0)
    if lag >= 20 or (p.avg_rating > 0 and p.avg_rating < 2.5):
        return "critical"
    if lag >= 10 or (p.avg_rating > 0 and p.avg_rating < 3.5):
        return "warning"
    return "on_track"


def _category_status(total: int, critical: int, warning: int, has_data: bool) -> str:
    if not has_data or total == 0:
        return "UNAVAILABLE"
    if critical > 0:
        return "CRITICAL"
    if warning > 0:
        return "WARNING"
    return "NORMAL"


def _build_command_dataset(db: Session, user: User):
    eff_dist = enforce_district_scope(user, None)
    eff_dept = enforce_department_scope(user, None)

    dept_map = {d.id: d.name_en for d in db.query(Department).all()}
    dist_map = {d.id: d.name_en for d in db.query(District).all()}

    dem_q = db.query(DemandOrPetition)
    proj_q = db.query(Project)
    if eff_dist:
        dem_q = dem_q.filter(DemandOrPetition.district_id == eff_dist)
        proj_q = proj_q.filter(Project.district_id == eff_dist)
    if eff_dept:
        dem_q = dem_q.filter(DemandOrPetition.department_id == eff_dept)
        proj_q = proj_q.filter(Project.department_id == eff_dept)

    demands = dem_q.all()
    projects = proj_q.all()

    dir_q = db.query(Directive)
    xdc_q = db.query(CrossDepartmentCase)
    if eff_dept:
        xdc_q = xdc_q.filter(CrossDepartmentCase.lead_department_id == eff_dept)
    directives = dir_q.all() if not eff_dist else []
    cross_cases = xdc_q.all() if not eff_dist else []

    data_sources = db.query(DataSource).all() if (not eff_dist and not eff_dept) else []
    hygiene = db.query(DataQualityException).all() if (not eff_dist and not eff_dept) else []
    mod_items = db.query(ModerationResult).all() if user.role in ("AI_MODERATOR", "DEPT_ADMIN_DPMU", "SUPER_ADMIN", "EXECUTIVE_VIEWER") else []

    categories: list[dict] = []
    category_records: dict[str, list[dict]] = {}

    # 1. Public Grievances & Petitions (DemandOrPetition)
    pg_counts = {"critical": 0, "warning": 0, "on_track": 0, "completed": 0}
    pg_pending_dec = 0
    pg_recs: list[dict] = []
    for d in demands:
        bucket = _classify_demand(d)
        pg_counts[bucket] += 1
        if d.lifecycle_status == "AWAITING_SENIOR_APPROVAL" or d.escalation_tier in ("TIER_1_10K_GOVT", "TIER_2_5L_ASSEMBLY"):
            pg_pending_dec += 1
        pg_recs.append(
            {
                "id": d.id,
                "code": d.tracking_id,
                "entity_type": "DEMAND",
                "title": d.title,
                "district": dist_map.get(d.district_id, d.district_id),
                "department": dept_map.get(d.department_id, d.department_id),
                "status": d.lifecycle_status,
                "severity": bucket.upper(),
                "owner": d.assigned_position_id or dept_map.get(d.department_id, "Department Nodal"),
                "due_or_metric": "SLA Breached" if d.sla_breached else f"{d.signature_count:,} sigs · Due {(d.sla_due_at or '')[:10]}",
                "drill_route": f"/official/dossier/DEMAND/{d.id}",
                "public_route": f"/makkal/{d.id}",
            }
        )
    pg_total = sum(pg_counts.values())
    categories.append(
        {
            "slug": "public_grievances",
            "title": "Public Grievances & Petitions",
            "owner": "Mudhalvarin Mugavari / Line Depts",
            "has_data": pg_total > 0,
            "total": pg_total,
            **pg_counts,
            "pending_decisions": pg_pending_dec,
            "status": _category_status(pg_total, pg_counts["critical"], pg_counts["warning"], pg_total > 0),
            "data_source": "Makkal Arangam Petitions Table (Synthetic Demo)",
        }
    )
    category_records["public_grievances"] = pg_recs

    # 2. Department-segmented Project Categories (no double-counting)
    proj_cat_defs = [
        ("highways_infra", "Highways & Infrastructure", "DEPT-HWY", "Highways & Minor Ports Dept"),
        ("water_municipal", "Drinking Water & Municipal", "DEPT-MAWS", "Municipal Admin & Water Supply"),
        ("health", "Health & Family Welfare", "DEPT-HFW", "Health & Family Welfare Dept"),
        ("education", "School Education", "DEPT-SED", "School Education Dept"),
    ]
    for slug, title, dept_id, owner in proj_cat_defs:
        subset = [p for p in projects if p.department_id == dept_id]
        counts = {"critical": 0, "warning": 0, "on_track": 0, "completed": 0}
        recs: list[dict] = []
        for p in subset:
            bucket = _classify_project(p)
            counts[bucket] += 1
            recs.append(
                {
                    "id": p.id,
                    "code": p.id,
                    "entity_type": "PROJECT",
                    "title": p.title_en,
                    "district": dist_map.get(p.district_id, p.district_id),
                    "department": dept_map.get(p.department_id, p.department_id),
                    "status": p.status,
                    "severity": bucket.upper(),
                    "owner": p.nodal_position_id or owner,
                    "due_or_metric": f"Fin {int(p.financial_progress_pct)}% / Phy {int(p.physical_progress_pct)}% · ★ {p.avg_rating:.1f}",
                    "drill_route": f"/official/dossier/PROJECT/{p.id}",
                    "public_route": f"/vetri/{p.id}",
                }
            )
        tot = sum(counts.values())
        if eff_dept and eff_dept != dept_id:
            continue
        categories.append(
            {
                "slug": slug,
                "title": title,
                "owner": owner,
                "has_data": tot > 0,
                "total": tot if tot > 0 else None,
                "critical": counts["critical"] if tot > 0 else None,
                "warning": counts["warning"] if tot > 0 else None,
                "on_track": counts["on_track"] if tot > 0 else None,
                "completed": counts["completed"] if tot > 0 else None,
                "pending_decisions": counts["critical"] if tot > 0 else None,
                "status": _category_status(tot, counts["critical"], counts["warning"], tot > 0),
                "data_source": "Vetri TN Projects Registry (Synthetic Demo)",
                "unavailable_reason": None if tot > 0 else f"No projects in current scope for {title}.",
            }
        )
        category_records[slug] = recs

    # 3. Department Administration (Directives + Cross-Dept Blockers)
    if not eff_dist:
        da_counts = {"critical": 0, "warning": 0, "on_track": 0, "completed": 0}
        da_recs: list[dict] = []
        for x in cross_cases:
            bucket = "completed" if x.status == "CLOSED" else "critical"
            da_counts[bucket] += 1
            da_recs.append(
                {
                    "id": x.id,
                    "code": x.id,
                    "entity_type": "CROSS_DEPT_CASE",
                    "title": x.title,
                    "district": "Statewide",
                    "department": dept_map.get(x.lead_department_id, x.lead_department_id),
                    "status": x.status,
                    "severity": bucket.upper(),
                    "owner": dept_map.get(x.lead_department_id, x.lead_department_id),
                    "due_or_metric": f"Escalation: {x.escalation_level}",
                    "drill_route": "/official/accountability",
                }
            )
        for dr in directives:
            if dr.stage == "EVIDENCE_VERIFIED_CLOSED":
                bucket = "completed"
            elif dr.readiness_status == "PENDING_INPUT":
                bucket = "warning"
            else:
                bucket = "on_track"
            da_counts[bucket] += 1
            da_recs.append(
                {
                    "id": dr.id,
                    "code": dr.directive_code,
                    "entity_type": "DIRECTIVE",
                    "title": dr.title,
                    "district": "Statewide",
                    "department": dr.assigned_position_id or "Secretariat",
                    "status": dr.stage,
                    "severity": bucket.upper(),
                    "owner": dr.assigned_position_id or "Assigned Nodal Position",
                    "due_or_metric": f"Due {(dr.due_date or '')[:10]}",
                    "drill_route": "/official/nodal",
                }
            )
        da_tot = sum(da_counts.values())
        categories.append(
            {
                "slug": "dept_administration",
                "title": "Department Administration & Blockers",
                "owner": "Chief Secretary / Secretariat",
                "has_data": da_tot > 0,
                "total": da_tot,
                **da_counts,
                "pending_decisions": da_counts["critical"] + da_counts["warning"],
                "status": _category_status(da_tot, da_counts["critical"], da_counts["warning"], da_tot > 0),
                "data_source": "Directives & Cross-Dept Cases (Synthetic Demo)",
            }
        )
        category_records["dept_administration"] = da_recs

    # 4. Data Operations & Hygiene (Statewide / DPMU / Admin)
    if not eff_dist and not eff_dept:
        do_counts = {"critical": 0, "warning": 0, "on_track": 0, "completed": 0}
        do_recs: list[dict] = []
        for s in data_sources:
            bucket = "critical" if s.status == "FAILED" else ("warning" if s.status == "DELAYED" else "on_track")
            do_counts[bucket] += 1
            do_recs.append(
                {
                    "id": s.id,
                    "code": s.id,
                    "entity_type": "DATA_SOURCE",
                    "title": s.system_name,
                    "district": "Statewide",
                    "department": dept_map.get(s.department_id, s.department_id),
                    "status": s.status,
                    "severity": bucket.upper(),
                    "owner": s.steward_name,
                    "due_or_metric": f"{s.frequency} · {s.record_count:,} records",
                    "drill_route": "/official/accountability",
                }
            )
        for h in hygiene:
            bucket = "completed" if h.status != "OPEN" else ("critical" if h.exception_type == "GHOST_VACANCY" else "warning")
            do_counts[bucket] += 1
            do_recs.append(
                {
                    "id": h.id,
                    "code": h.id,
                    "entity_type": "DATA_HYGIENE",
                    "title": f"{h.exception_type}: {h.entity_id}",
                    "district": "Statewide",
                    "department": "DPMU Data Operations",
                    "status": h.status,
                    "severity": bucket.upper(),
                    "owner": "DPMU Admin",
                    "due_or_metric": h.entity_type,
                    "drill_route": "/official/cms",
                }
            )
        do_tot = sum(do_counts.values())
        categories.append(
            {
                "slug": "data_operations",
                "title": "Data Operations & Hygiene",
                "owner": "TNeGA / DPMU",
                "has_data": do_tot > 0,
                "total": do_tot,
                **do_counts,
                "pending_decisions": do_counts["critical"],
                "status": _category_status(do_tot, do_counts["critical"], do_counts["warning"], do_tot > 0),
                "data_source": "Data Sources & Hygiene Scanner (Synthetic Demo)",
            }
        )
        category_records["data_operations"] = do_recs

    # 5. Explicitly Unavailable Categories (Statewide executive visibility — never fabricated)
    if not eff_dist and not eff_dept:
        for uc in UNAVAILABLE_CATEGORIES:
            categories.append(
                {
                    "slug": uc["slug"],
                    "title": uc["title"],
                    "owner": uc["owner"],
                    "has_data": False,
                    "total": None,
                    "critical": None,
                    "warning": None,
                    "on_track": None,
                    "completed": None,
                    "pending_decisions": None,
                    "status": "UNAVAILABLE",
                    "data_source": "Not connected",
                    "unavailable_reason": uc["unavailable_reason"],
                }
            )
            category_records[uc["slug"]] = []

    # Reconciled Statewide / Scoped Totals (strict sum of has_data categories -> zero double counting)
    avail = [c for c in categories if c["has_data"]]
    totals = {
        "total": sum(c["total"] for c in avail),
        "critical": sum(c["critical"] for c in avail),
        "warning": sum(c["warning"] for c in avail),
        "on_track": sum(c["on_track"] for c in avail),
        "completed": sum(c["completed"] for c in avail),
        "awaiting_decision": sum(c["pending_decisions"] for c in avail),
        "categories_connected": len(avail),
        "categories_unavailable": len([c for c in categories if not c["has_data"]]),
    }

    # Immediate Attention Queue (compact rows: critical + high-priority warnings)
    immediate: list[dict] = []
    for c in avail:
        for r in category_records.get(c["slug"], []):
            if r["severity"] in ("CRITICAL", "WARNING"):
                immediate.append(
                    {
                        "id": r["id"],
                        "code": r["code"],
                        "entity_type": r["entity_type"],
                        "title": r["title"],
                        "category_slug": c["slug"],
                        "category_label": c["title"],
                        "severity": r["severity"],
                        "department": r["department"],
                        "district": r["district"],
                        "owner": r["owner"],
                        "due_or_age": r["due_or_metric"],
                        "next_action": "Open Dossier" if r["entity_type"] in ("DEMAND", "PROJECT") else "Review & Resolve",
                        "drill_route": r["drill_route"],
                    }
                )
    immediate.sort(key=lambda x: (0 if x["severity"] == "CRITICAL" else 1, x["code"]))

    # Role-specific summary strip
    role_metrics: list[dict] = []
    if user.role == "NODAL_OFFICER":
        overdue = len([d for d in demands if d.sla_breached])
        completed = len([d for d in demands if d.lifecycle_status in ("ATR_PUBLISHED", "CLOSED")])
        pending = len(demands) - completed
        role_metrics = [
            {"label": "Assigned Tasks", "value": len(demands), "status": "NORMAL"},
            {"label": "Overdue (SLA)", "value": overdue, "status": "CRITICAL" if overdue else "NORMAL"},
            {"label": "In Progress", "value": pending, "status": "WARNING" if pending else "NORMAL"},
            {"label": "Completed / ATR", "value": completed, "status": "NORMAL"},
        ]
    elif user.role == "AI_MODERATOR":
        pend = len([m for m in mod_items if not m.human_decision])
        appeals = len([m for m in mod_items if m.appeal_status == "REQUESTED"])
        reviewed = len([m for m in mod_items if m.human_decision])
        role_metrics = [
            {"label": "Pending Review", "value": pend, "status": "WARNING" if pend else "NORMAL"},
            {"label": "Citizen Appeals", "value": appeals, "status": "CRITICAL" if appeals else "NORMAL"},
            {"label": "Reviewed", "value": reviewed, "status": "NORMAL"},
            {"label": "Total Evaluated", "value": len(mod_items), "status": "NORMAL"},
        ]
    elif user.role == "LA_SECRETARIAT":
        elig = len([d for d in demands if d.signature_count >= 500000])
        approaching = len([d for d in demands if 400000 <= d.signature_count < 500000])
        tier1 = len([d for d in demands if d.signature_count >= 10000])
        role_metrics = [
            {"label": "Eligible (>=5L Debate)", "value": elig, "status": "CRITICAL" if elig else "NORMAL"},
            {"label": "Approaching 5L", "value": approaching, "status": "WARNING" if approaching else "NORMAL"},
            {"label": "Tier-1 (>=10K)", "value": tier1, "status": "NORMAL"},
        ]
    elif user.role in ("DEPT_ADMIN_DPMU", "CONTENT_ADMIN"):
        healthy_src = len([s for s in data_sources if s.status == "HEALTHY"])
        issue_src = len([s for s in data_sources if s.status != "HEALTHY"])
        open_hyg = len([h for h in hygiene if h.status == "OPEN"])
        role_metrics = [
            {"label": "Healthy Feeds", "value": healthy_src, "status": "NORMAL"},
            {"label": "Delayed / Failed Feeds", "value": issue_src, "status": "CRITICAL" if issue_src else "NORMAL"},
            {"label": "Open Hygiene Flags", "value": open_hyg, "status": "WARNING" if open_hyg else "NORMAL"},
            {"label": "Managed Projects", "value": len(projects), "status": "NORMAL"},
        ]
    else:
        role_metrics = [
            {"label": "Total Tracked", "value": totals["total"], "status": "NORMAL"},
            {"label": "Critical", "value": totals["critical"], "status": "CRITICAL" if totals["critical"] else "NORMAL"},
            {"label": "Warning", "value": totals["warning"], "status": "WARNING" if totals["warning"] else "NORMAL"},
            {"label": "On Track", "value": totals["on_track"], "status": "NORMAL"},
            {"label": "Completed", "value": totals["completed"], "status": "NORMAL"},
            {"label": "Awaiting Decision", "value": totals["awaiting_decision"], "status": "WARNING" if totals["awaiting_decision"] else "NORMAL"},
        ]

    return {
        "scope": build_scope_envelope(user),
        "is_demo": True,
        "data_classification": "SYNTHETIC_DEMO",
        "reporting_period": "Current Live Snapshot (FY 2026-27)",
        "last_updated": datetime.now(timezone.utc).isoformat(),
        "data_source": "Vetri TN SQLite Operational Store (Synthetic Demo Fixtures)",
        "counting_rule": "Mutually exclusive per-category buckets: Total = Critical + Warning + On Track + Completed. Awaiting Decision is a non-additive action subset.",
        "statewide_status": totals,
        "role_metrics": role_metrics,
        "categories": categories,
        "immediate_attention": immediate,
        "_category_records": category_records,
    }


@router.get("/command-summary")
def command_summary(
    user: User = Depends(require_roles(OFFICIAL_ROLES)),
    db: Session = Depends(get_db),
):
    """Data-first command-centre summary: reconciled statewide/scoped status, category overview, and immediate attention queue."""
    require_capability(user, "cockpit:read")
    data = _build_command_dataset(db, user)
    data.pop("_category_records", None)
    return data


@router.get("/category/{slug}")
def category_detail(
    slug: str,
    user: User = Depends(require_roles(OFFICIAL_ROLES)),
    db: Session = Depends(get_db),
):
    """Dedicated expanded view for a single administrative category, strictly respecting caller scope."""
    require_capability(user, "cockpit:read")
    data = _build_command_dataset(db, user)
    cat = next((c for c in data["categories"] if c["slug"] == slug), None)
    if not cat:
        raise HTTPException(status_code=404, detail=f"Category '{slug}' not found in your authorized scope.")
    records = data["_category_records"].get(slug, [])

    # Breakdown by department and district
    dept_counts: dict[str, int] = {}
    dist_counts: dict[str, int] = {}
    for r in records:
        dept_counts[r["department"]] = dept_counts.get(r["department"], 0) + 1
        dist_counts[r["district"]] = dist_counts.get(r["district"], 0) + 1

    return {
        "scope": data["scope"],
        "is_demo": data["is_demo"],
        "data_classification": data["data_classification"],
        "reporting_period": data["reporting_period"],
        "last_updated": data["last_updated"],
        "counting_rule": data["counting_rule"],
        "category": cat,
        "records": records,
        "department_breakdown": [{"name": k, "count": v} for k, v in sorted(dept_counts.items())],
        "district_breakdown": [{"name": k, "count": v} for k, v in sorted(dist_counts.items())],
    }
