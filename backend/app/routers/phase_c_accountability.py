import json
import uuid
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.audit import write_audit_log
from app.core.database import get_db
from app.core.security import OFFICIAL_ROLES, require_roles
from app.models.entities import (
    CrossDepartmentCase,
    DataSource,
    DecisionRecord,
    EvidenceRecord,
    FieldVerification,
    GapFinding,
    Project,
    User,
)

router = APIRouter(tags=["Phase C: Accountability Graph, Blockers, Decisions, Field Verification"])


class CrossDeptCreate(BaseModel):
    title: str = Field(..., min_length=5, max_length=240)
    lead_department_id: str
    supporting_dept_ids: list[str] = []
    blocker_summary: str = Field(..., min_length=10)
    recovery_plan: str | None = None
    escalation_level: str = "DISTRICT"


class CrossDeptClose(BaseModel):
    closure_evidence_id: str | None = None


class DecisionCreate(BaseModel):
    meeting_ref: str = Field(..., min_length=3, max_length=80)
    issue: str = Field(..., min_length=5)
    decision: str = Field(..., min_length=5)
    conditions: str | None = None
    dissent: str | None = None
    next_review_date: str | None = None
    linked_directive_id: str | None = None


class FieldVerificationCreate(BaseModel):
    entity_type: str = "PROJECT"
    entity_id: str
    geo_lat: float | None = None
    geo_lng: float | None = None
    checklist: dict = {}
    notes: str = Field(..., min_length=5)
    recommendation: str = Field(default="PROCEED", pattern="^(PROCEED|MODIFY|HOLD|ESCALATE)$")


# ── Cross-Department Blocker Case Management ────────────────────────────────


@router.get("/workflow/cross-dept-cases")
def list_cross_dept_cases(user: User = Depends(require_roles(OFFICIAL_ROLES)), db: Session = Depends(get_db)):
    rows = db.query(CrossDepartmentCase).order_by(CrossDepartmentCase.created_at.desc()).all()
    return [
        {
            "id": c.id,
            "title": c.title,
            "lead_department_id": c.lead_department_id,
            "supporting_dept_ids": json.loads(c.supporting_dept_ids_json or "[]"),
            "blocker_summary": c.blocker_summary,
            "recovery_plan": c.recovery_plan,
            "escalation_level": c.escalation_level,
            "status": c.status,
            "closure_evidence_id": c.closure_evidence_id,
            "created_at": c.created_at,
        }
        for c in rows
    ]


@router.post("/workflow/cross-dept-cases")
def create_cross_dept_case(
    payload: CrossDeptCreate,
    user: User = Depends(require_roles(OFFICIAL_ROLES)),
    db: Session = Depends(get_db),
):
    c = CrossDepartmentCase(
        id=f"XDC-{uuid.uuid4().hex[:6].upper()}",
        title=payload.title,
        lead_department_id=payload.lead_department_id,
        lead_position_id=user.position_id,
        supporting_dept_ids_json=json.dumps(payload.supporting_dept_ids),
        blocker_summary=payload.blocker_summary,
        recovery_plan=payload.recovery_plan,
        escalation_level=payload.escalation_level,
        status="OPEN",
    )
    db.add(c)
    write_audit_log(db, action="CROSS_DEPT_CASE_CREATED", entity_type="CROSS_DEPT_CASE", entity_id=c.id, actor_user_id=user.id, actor_role=user.role)
    db.commit()
    return {"id": c.id, "title": c.title, "status": c.status}


@router.patch("/workflow/cross-dept-cases/{case_id}/close")
def close_cross_dept_case(
    case_id: str,
    payload: CrossDeptClose,
    user: User = Depends(require_roles(OFFICIAL_ROLES)),
    db: Session = Depends(get_db),
):
    c = db.get(CrossDepartmentCase, case_id)
    if not c:
        raise HTTPException(status_code=404, detail="Cross-department case not found")
    if not payload.closure_evidence_id:
        raise HTTPException(
            status_code=409,
            detail={
                "code": "EVIDENCE_REQUIRED",
                "message_en": "Cross-department blocker cannot be closed without verified closure_evidence_id.",
            },
        )
    c.closure_evidence_id = payload.closure_evidence_id
    c.status = "CLOSED"
    write_audit_log(db, action="CROSS_DEPT_CASE_CLOSED", entity_type="CROSS_DEPT_CASE", entity_id=c.id, actor_user_id=user.id, actor_role=user.role, after={"evidence": payload.closure_evidence_id})
    db.commit()
    return {"id": c.id, "status": c.status, "closure_evidence_id": c.closure_evidence_id}


# ── Executive Decision Register ─────────────────────────────────────────────


@router.get("/workflow/decisions")
def list_decisions(user: User = Depends(require_roles(OFFICIAL_ROLES)), db: Session = Depends(get_db)):
    rows = db.query(DecisionRecord).order_by(DecisionRecord.created_at.desc()).all()
    return [
        {
            "id": d.id,
            "meeting_ref": d.meeting_ref,
            "issue": d.issue,
            "decision": d.decision,
            "conditions": d.conditions,
            "dissent": d.dissent,
            "next_review_date": d.next_review_date,
            "linked_directive_id": d.linked_directive_id,
            "created_at": d.created_at,
        }
        for d in rows
    ]


@router.post("/workflow/decisions")
def create_decision(
    payload: DecisionCreate,
    user: User = Depends(require_roles(OFFICIAL_ROLES)),
    db: Session = Depends(get_db),
):
    rec = DecisionRecord(
        id=f"DEC-{uuid.uuid4().hex[:6].upper()}",
        meeting_ref=payload.meeting_ref,
        authority_position_id=user.position_id,
        issue=payload.issue,
        decision=payload.decision,
        conditions=payload.conditions,
        dissent=payload.dissent,
        next_review_date=payload.next_review_date,
        linked_directive_id=payload.linked_directive_id,
    )
    db.add(rec)
    write_audit_log(db, action="DECISION_RECORDED", entity_type="DECISION", entity_id=rec.id, actor_user_id=user.id, actor_role=user.role)
    db.commit()
    return {"id": rec.id, "meeting_ref": rec.meeting_ref}


# ── Data Source Register & Reconciliation Cockpit ───────────────────────────


@router.get("/admin/data-sources")
def list_data_sources(user: User = Depends(require_roles(OFFICIAL_ROLES)), db: Session = Depends(get_db)):
    rows = db.query(DataSource).all()
    return {
        "disclaimer": "Delayed or failed feeds represent data-source health tasks, not departmental delivery allegations.",
        "sources": [
            {
                "id": s.id,
                "system_name": s.system_name,
                "department_id": s.department_id,
                "steward_name": s.steward_name,
                "frequency": s.frequency,
                "last_success_at": s.last_success_at,
                "record_count": s.record_count,
                "status": s.status,
            }
            for s in rows
        ],
    }


# ── Mobile-First Field Verification Workflow ────────────────────────────────


@router.get("/workflow/field-verifications")
def list_field_verifications(user: User = Depends(require_roles(OFFICIAL_ROLES)), db: Session = Depends(get_db)):
    rows = db.query(FieldVerification).order_by(FieldVerification.created_at.desc()).all()
    return [
        {
            "id": f.id,
            "entity_type": f.entity_type,
            "entity_id": f.entity_id,
            "geo_lat": f.geo_lat,
            "geo_lng": f.geo_lng,
            "checklist": json.loads(f.checklist_json or "{}"),
            "notes": f.notes,
            "recommendation": f.recommendation,
            "supervisor_status": f.supervisor_status,
            "created_at": f.created_at,
        }
        for f in rows
    ]


@router.post("/workflow/field-verifications")
def create_field_verification(
    payload: FieldVerificationCreate,
    user: User = Depends(require_roles(OFFICIAL_ROLES)),
    db: Session = Depends(get_db),
):
    fv = FieldVerification(
        id=f"FV-{uuid.uuid4().hex[:6].upper()}",
        entity_type=payload.entity_type,
        entity_id=payload.entity_id,
        inspector_position_id=user.position_id,
        checklist_json=json.dumps(payload.checklist),
        geo_lat=payload.geo_lat,
        geo_lng=payload.geo_lng,
        notes=payload.notes,
        recommendation=payload.recommendation,
        supervisor_status="PENDING_REVIEW",
    )
    db.add(fv)
    write_audit_log(db, action="FIELD_VERIFICATION_SUBMITTED", entity_type=payload.entity_type, entity_id=payload.entity_id, actor_user_id=user.id, actor_role=user.role)
    db.commit()
    return {"id": fv.id, "supervisor_status": fv.supervisor_status}


# ── 8-Dimension Independent Project Health & 1-Page Executive Brief ─────────


@router.get("/vetri/projects/{project_id}/health-dimensions")
def project_health_dimensions(project_id: str, db: Session = Depends(get_db)):
    p = db.get(Project, project_id)
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    ev = db.query(EvidenceRecord).filter(EvidenceRecord.entity_id == p.id).all()
    return {
        "project_id": p.id,
        "dimensions": {
            "financial": "HIGH_UTILIZATION" if p.financial_progress_pct >= 80 else "ON_TRACK",
            "physical": "LAGGING" if (p.financial_progress_pct - p.physical_progress_pct) >= 15 else "ON_TRACK",
            "schedule": "AT_RISK" if p.status == "ONGOING" and p.physical_progress_pct < 70 else "ON_TRACK",
            "approval": "PENDING_CLEARANCE" if len(json.loads(p.co_owner_dept_ids_json or "[]")) > 0 else "CLEAR",
            "procurement": "NORMAL",
            "citizen_feedback": "LOW_RATING" if (p.rating_count >= 5 and p.avg_rating < 2.5) else "SATISFACTORY",
            "data_freshness": "FRESH" if p.updated_at else "STALE",
            "evidence_verification": "E2_VERIFIED" if ev else "REQUIRES_FIELD_VERIFICATION",
        },
        "evidence_records": [
            {"id": e.id, "class": e.evidence_class, "source_dept": e.source_dept, "source_ref": e.source_ref}
            for e in ev
        ],
    }


@router.get("/analytics/executive-brief")
def executive_brief(user: User = Depends(require_roles(OFFICIAL_ROLES)), db: Session = Depends(get_db)):
    top_gaps = db.query(GapFinding).filter(GapFinding.status == "OPEN").order_by(GapFinding.priority_score.desc()).limit(5).all()
    blockers = db.query(CrossDepartmentCase).filter(CrossDepartmentCase.status == "OPEN").all()
    decisions = db.query(DecisionRecord).order_by(DecisionRecord.created_at.desc()).limit(5).all()
    sources = db.query(DataSource).all()
    return {
        "disclaimer": "Administrative decision-support brief only. Findings indicate variance or data gaps requiring verification — never allegations of misconduct.",
        "top_gaps": [{"id": g.id, "gap_type": g.gap_type, "priority_score": g.priority_score, "confidence_state": g.confidence_state, "why_important": g.why_important} for g in top_gaps],
        "open_cross_dept_blockers": len(blockers),
        "recent_decisions": [{"id": d.id, "meeting_ref": d.meeting_ref, "decision": d.decision, "next_review_date": d.next_review_date} for d in decisions],
        "data_source_health": {
            "healthy": sum(1 for s in sources if s.status == "HEALTHY"),
            "delayed": sum(1 for s in sources if s.status == "DELAYED"),
            "failed": sum(1 for s in sources if s.status == "FAILED"),
        },
    }
