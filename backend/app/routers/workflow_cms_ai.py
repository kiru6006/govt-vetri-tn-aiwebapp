import csv
from datetime import datetime, timezone
import io
import json
import uuid
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.ai.engine import (
    draft_bilingual_atr,
    extract_directive_from_notes,
    find_similar_demands,
    normalize_voice_or_tanglish,
    recompute_gap_findings,
    run_copilot_turn,
)
from app.core.database import get_db, rebuild_fts5
from app.core.security import CITIZEN_WRITE_ROLES, OFFICIAL_ROLES, get_optional_user, require_roles
from app.models.entities import (
    ActionTakenReport,
    DataQualityException,
    DemandOrPetition,
    Department,
    Directive,
    DocumentChunk,
    FeedbackComment,
    GODocument,
    ModerationResult,
    Notification,
    OutboxEvent,
    Project,
    SubmissionStatusHistory,
    User,
)
from app.schemas.dto import (
    ATRCreate,
    CMSProjectCreate,
    CMSProjectStatusUpdate,
    CopilotChatRequest,
    DemandStatusUpdate,
    DirectiveCreate,
    DirectiveStageUpdate,
    ExtractDirectiveRequest,
    GOExtractRequest,
    ModerationDecisionRequest,
    NormalizeVoiceRequest,
    SimilarDemandRequest,
)

workflow_router = APIRouter(prefix="/workflow", tags=["Workflow, SLA, ATR & Directives"])
cms_router = APIRouter(prefix="/cms", tags=["DPMU CMS & Data Hygiene"])
ai_router = APIRouter(prefix="/ai", tags=["AI Co-Pilot, Dedup & Moderation"])


# ── WORKFLOW ROUTER ──────────────────────────────────────────────────────────


@workflow_router.get("/inbox")
def nodal_inbox(user: User = Depends(require_roles(OFFICIAL_ROLES)), db: Session = Depends(get_db)):
    q = db.query(DemandOrPetition).filter(DemandOrPetition.moderation_status == "APPROVED")
    if user.role == "NODAL_OFFICER" and user.department_id:
        q = q.filter(DemandOrPetition.department_id == user.department_id)
    elif user.role == "DISTRICT_COLLECTOR" and user.district_id:
        q = q.filter(DemandOrPetition.district_id == user.district_id)

    demands = q.order_by(DemandOrPetition.sla_breached.desc(), DemandOrPetition.priority_score.desc()).all()
    directives = db.query(Directive).order_by(Directive.due_date.asc()).all()
    return {
        "demands": [
            {
                "id": d.id,
                "tracking_id": d.tracking_id,
                "title": d.title,
                "department_id": d.department_id,
                "district_id": d.district_id,
                "signature_count": d.signature_count,
                "escalation_tier": d.escalation_tier,
                "lifecycle_status": d.lifecycle_status,
                "priority_score": d.priority_score,
                "sla_due_at": d.sla_due_at,
                "sla_breached": d.sla_breached,
                "reopen_count": d.reopen_count,
            }
            for d in demands
        ],
        "directives": [
            {
                "id": dr.id,
                "directive_code": dr.directive_code,
                "title": dr.title,
                "source_type": dr.source_type,
                "source_id": dr.source_id,
                "assigned_position_id": dr.assigned_position_id,
                "stage": dr.stage,
                "due_date": dr.due_date,
                "readiness_status": dr.readiness_status,
            }
            for dr in directives
        ],
    }


VALID_DEMAND_TRANSITIONS: dict[str, set[str]] = {
    "SUBMITTED": {"AI_PROCESSING", "AWAITING_MODERATION", "ASSIGNED", "REJECTED"},
    "AWAITING_MODERATION": {"ASSIGNED", "REJECTED"},
    "ASSIGNED": {"UNDER_REVIEW", "ACTION_IN_PROGRESS", "ATR_PUBLISHED"},
    "UNDER_REVIEW": {"ADDL_INFO_REQUESTED", "ACTION_IN_PROGRESS", "AWAITING_SENIOR_APPROVAL", "ATR_PUBLISHED"},
    "ADDL_INFO_REQUESTED": {"UNDER_REVIEW", "ACTION_IN_PROGRESS"},
    "ACTION_IN_PROGRESS": {"AWAITING_SENIOR_APPROVAL", "ATR_PUBLISHED"},
    "AWAITING_SENIOR_APPROVAL": {"ATR_PUBLISHED", "ACTION_IN_PROGRESS"},
    "ATR_PUBLISHED": {"CLOSED", "REOPENED"},
    "REOPENED": {"UNDER_REVIEW", "ACTION_IN_PROGRESS", "ATR_PUBLISHED"},
    "CLOSED": {"REOPENED"},
    "REJECTED": {"AWAITING_MODERATION"},
}


@workflow_router.patch("/demands/{demand_id}/status")
def update_demand_status(
    demand_id: str,
    payload: DemandStatusUpdate,
    user: User = Depends(require_roles(OFFICIAL_ROLES)),
    db: Session = Depends(get_db),
):
    from app.core.audit import write_audit_log

    d = db.get(DemandOrPetition, demand_id)
    if not d:
        raise HTTPException(status_code=404, detail="Demand not found")
    if payload.to_status == "CLOSED":
        has_atr = db.query(ActionTakenReport).filter(ActionTakenReport.demand_id == d.id).count() > 0
        if not has_atr:
            raise HTTPException(
                status_code=400,
                detail="Cannot close a demand without a published Action Taken Report (ATR).",
            )
    allowed = VALID_DEMAND_TRANSITIONS.get(d.lifecycle_status, set())
    if payload.to_status != d.lifecycle_status and payload.to_status not in allowed:
        write_audit_log(
            db,
            action="INVALID_STATE_TRANSITION_BLOCKED",
            entity_type="DEMAND",
            entity_id=d.id,
            actor_user_id=user.id,
            actor_role=user.role,
            before={"status": d.lifecycle_status},
            after={"attempted": payload.to_status},
        )
        db.commit()
        raise HTTPException(
            status_code=409,
            detail={
                "code": "INVALID_STATE_TRANSITION",
                "message_en": f"Transition from '{d.lifecycle_status}' to '{payload.to_status}' is not permitted.",
            },
        )
    old = d.lifecycle_status
    d.lifecycle_status = payload.to_status
    d.updated_at = datetime.now(timezone.utc).isoformat()
    db.add(
        SubmissionStatusHistory(
            id=f"HIST-{uuid.uuid4().hex[:8].upper()}",
            demand_id=d.id,
            from_status=old,
            to_status=payload.to_status,
            actor_user_id=user.id,
            actor_position_id=user.position_id,
            remarks=payload.remarks,
        )
    )
    write_audit_log(
        db,
        action="DEMAND_STATUS_CHANGED",
        entity_type="DEMAND",
        entity_id=d.id,
        actor_user_id=user.id,
        actor_role=user.role,
        before={"status": old},
        after={"status": payload.to_status},
    )
    db.commit()
    return {"demand_id": d.id, "from_status": old, "to_status": d.lifecycle_status}


@workflow_router.post("/demands/{demand_id}/atr")
def publish_atr(
    demand_id: str,
    payload: ATRCreate,
    user: User = Depends(require_roles(OFFICIAL_ROLES)),
    db: Session = Depends(get_db),
):
    d = db.get(DemandOrPetition, demand_id)
    if not d:
        raise HTTPException(status_code=404, detail="Demand not found")
    atr = ActionTakenReport(
        id=f"ATR-{uuid.uuid4().hex[:8].upper()}",
        demand_id=d.id,
        nodal_officer_id=user.id,
        position_id=user.position_id,
        summary_en=payload.summary_en,
        summary_ta=payload.summary_ta,
        evidence_summary=payload.evidence_summary,
        ai_draft_assisted=payload.ai_draft_assisted,
        citizen_verification_status="PENDING",
    )
    db.add(atr)
    old = d.lifecycle_status
    d.lifecycle_status = "ATR_PUBLISHED"
    d.sla_breached = False
    d.updated_at = datetime.now(timezone.utc).isoformat()
    db.add(
        SubmissionStatusHistory(
            id=f"HIST-{uuid.uuid4().hex[:8].upper()}",
            demand_id=d.id,
            from_status=old,
            to_status="ATR_PUBLISHED",
            actor_user_id=user.id,
            actor_position_id=user.position_id,
            remarks="Official ATR published; awaiting citizen verification.",
        )
    )
    db.add(
        Notification(
            id=f"NOTIF-{uuid.uuid4().hex[:8].upper()}",
            user_id=d.author_id,
            title_en=f"Official ATR Published for {d.tracking_id}",
            title_ta=f"{d.tracking_id} கோரிக்கைக்கு அதிகாரப்பூர்வ ATR வெளியிடப்பட்டது",
            body_en=payload.summary_en[:160],
            deep_link=f"/makkal/{d.id}",
            dedup_key=f"atr-{atr.id}-{d.author_id}",
        )
    )
    db.add(
        OutboxEvent(
            id=f"EVT-{uuid.uuid4().hex[:8].upper()}",
            event_type="atr.published",
            aggregate_id=d.id,
            payload_json=json.dumps({"atr_id": atr.id, "tracking_id": d.tracking_id}),
        )
    )
    db.commit()
    recompute_gap_findings(db)
    return {"atr_id": atr.id, "demand_id": d.id, "lifecycle_status": d.lifecycle_status}


@workflow_router.post("/directives")
def create_directive(
    payload: DirectiveCreate,
    user: User = Depends(require_roles(OFFICIAL_ROLES)),
    db: Session = Depends(get_db),
):
    code = f"DIR-2026-{uuid.uuid4().hex[:4].upper()}"
    dr = Directive(
        id=f"DIR-{uuid.uuid4().hex[:8].upper()}",
        directive_code=code,
        source_type=payload.source_type,
        source_id=payload.source_id,
        issued_by_position_id=user.position_id or "POS-CMO-SEC",
        assigned_position_id=payload.assigned_position_id,
        title=payload.title,
        action_required=payload.action_required,
        evidence_required=payload.evidence_required,
        due_date=payload.due_date,
        stage="DIRECTIVE_ISSUED",
        readiness_status="PENDING_INPUT",
    )
    db.add(dr)
    db.commit()
    return {"id": dr.id, "directive_code": dr.directive_code, "stage": dr.stage}


VALID_DIRECTIVE_TRANSITIONS: dict[str, set[str]] = {
    "ISSUE_IDENTIFIED": {"EVIDENCE_REVIEWED", "DIRECTIVE_ISSUED"},
    "EVIDENCE_REVIEWED": {"AUTHORITY_IDENTIFIED", "DIRECTIVE_ISSUED"},
    "AUTHORITY_IDENTIFIED": {"DIRECTIVE_ISSUED"},
    "DIRECTIVE_ISSUED": {"OFFICIAL_ACKNOWLEDGED", "MILESTONE_IN_PROGRESS"},
    "OFFICIAL_ACKNOWLEDGED": {"MILESTONE_IN_PROGRESS", "EVIDENCE_VERIFIED_CLOSED"},
    "MILESTONE_IN_PROGRESS": {"EVIDENCE_VERIFIED_CLOSED"},
    "EVIDENCE_VERIFIED_CLOSED": set(),  # Immutable once verified & closed
}


@workflow_router.patch("/directives/{directive_id}/stage")
def advance_directive(
    directive_id: str,
    payload: DirectiveStageUpdate,
    user: User = Depends(require_roles(OFFICIAL_ROLES)),
    db: Session = Depends(get_db),
):
    dr = db.get(Directive, directive_id)
    if not dr:
        raise HTTPException(status_code=404, detail="Directive not found")
    allowed = VALID_DIRECTIVE_TRANSITIONS.get(dr.stage, set())
    if payload.stage != dr.stage and payload.stage not in allowed:
        raise HTTPException(
            status_code=409,
            detail={
                "code": "INVALID_DIRECTIVE_TRANSITION",
                "message_en": f"Directive transition '{dr.stage}' -> '{payload.stage}' is not permitted.",
            },
        )
    dr.stage = payload.stage
    if payload.readiness_status:
        dr.readiness_status = payload.readiness_status
    elif payload.stage == "EVIDENCE_VERIFIED_CLOSED":
        dr.readiness_status = "CLOSED"
    db.commit()
    return {"id": dr.id, "directive_code": dr.directive_code, "stage": dr.stage, "readiness_status": dr.readiness_status}


@workflow_router.get("/assembly-queue")
def assembly_5l_queue(
    user: User = Depends(require_roles({"LA_SECRETARIAT", "EXECUTIVE_VIEWER", "SUPER_ADMIN"})),
    db: Session = Depends(get_db),
):
    q = db.query(DemandOrPetition)
    if user.role == "LA_SECRETARIAT":
        # LA Secretariat sees ONLY formally referred >= 5,00,000 signature petitions
        q = q.filter(DemandOrPetition.signature_count >= 500_000)
    else:
        q = q.filter((DemandOrPetition.escalation_tier == "TIER_2_5L_ASSEMBLY") | (DemandOrPetition.signature_count >= 400_000))
    rows = q.order_by(DemandOrPetition.signature_count.desc()).all()
    return [
        {
            "id": d.id,
            "tracking_id": d.tracking_id,
            "title": d.title,
            "department_id": d.department_id,
            "signature_count": d.signature_count,
            "escalation_tier": d.escalation_tier,
            "eligible_for_1day_debate": d.signature_count >= 500_000,
            "lifecycle_status": d.lifecycle_status,
        }
        for d in rows
    ]


# ── DPMU CMS & DATA HYGIENE ROUTER ───────────────────────────────────────────


@cms_router.post("/projects")
def cms_create_project(
    payload: CMSProjectCreate,
    user: User = Depends(require_roles({"DEPT_ADMIN_DPMU", "SUPER_ADMIN"})),
    db: Session = Depends(get_db),
):
    pid = f"VTN-PRJ-2026-{uuid.uuid4().hex[:4].upper()}"
    p = Project(
        id=pid,
        scheme_id=payload.scheme_id,
        department_id=payload.department_id,
        district_id=payload.district_id,
        title_en=payload.title_en,
        title_ta=payload.title_ta,
        summary_en=payload.summary_en,
        summary_ta=payload.summary_ta,
        sanctioned_amount_inr=payload.sanctioned_amount_inr,
        est_cost_inr=payload.sanctioned_amount_inr,
        status=payload.status,
        completed_at=payload.completed_at,
    )
    db.add(p)
    db.commit()
    rebuild_fts5(db)
    return {"id": p.id, "status": p.status}


@cms_router.patch("/projects/{project_id}/status")
def cms_update_project_status(
    project_id: str,
    payload: CMSProjectStatusUpdate,
    user: User = Depends(require_roles({"DEPT_ADMIN_DPMU", "NODAL_OFFICER", "SUPER_ADMIN"})),
    db: Session = Depends(get_db),
):
    p = db.get(Project, project_id)
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    old = p.status
    p.status = payload.status
    if payload.physical_progress_pct is not None:
        p.physical_progress_pct = payload.physical_progress_pct
    if payload.financial_progress_pct is not None:
        p.financial_progress_pct = payload.financial_progress_pct
    if payload.completed_at:
        p.completed_at = payload.completed_at

    # Cross-platform status change notification to linked demand authors
    notified = 0
    if old != p.status:
        linked_demands = db.query(DemandOrPetition).filter(DemandOrPetition.linked_project_id == p.id).all()
        for ld in linked_demands:
            dedup = f"proj-status-{p.id}-{p.status}-{ld.author_id}"
            if db.query(Notification).filter(Notification.dedup_key == dedup).first() is None:
                db.add(
                    Notification(
                        id=f"NOTIF-{uuid.uuid4().hex[:8].upper()}",
                        user_id=ld.author_id,
                        title_en=f"Project Status Changed: {p.title_en} ({old} → {p.status})",
                        title_ta=f"திட்ட நிலை மாற்றம்: {p.title_ta} ({old} → {p.status})",
                        body_en=f"Linked project {p.id} updated by DPMU.",
                        deep_link=f"/vetri/{p.id}",
                        dedup_key=dedup,
                    )
                )
                notified += 1
        db.add(
            OutboxEvent(
                id=f"EVT-{uuid.uuid4().hex[:8].upper()}",
                event_type="project.status_changed",
                aggregate_id=p.id,
                payload_json=json.dumps({"from": old, "to": p.status}),
            )
        )
    db.commit()
    recompute_gap_findings(db)
    return {"project_id": p.id, "from": old, "to": p.status, "citizens_notified": notified}


@cms_router.post("/projects/bulk-csv")
async def cms_bulk_csv_upload(
    file: UploadFile = File(...),
    user: User = Depends(require_roles({"DEPT_ADMIN_DPMU", "SUPER_ADMIN"})),
    db: Session = Depends(get_db),
):
    raw = (await file.read()).decode("utf-8", errors="ignore")
    reader = csv.DictReader(io.StringIO(raw))
    created = 0
    errors = []
    for idx, row in enumerate(reader, start=2):
        try:
            pid = row.get("id") or f"VTN-CSV-{uuid.uuid4().hex[:6].upper()}"
            db.add(
                Project(
                    id=pid,
                    department_id=row["department_id"],
                    district_id=row["district_id"],
                    title_en=row["title_en"],
                    title_ta=row.get("title_ta") or row["title_en"],
                    summary_en=row.get("summary_en") or row["title_en"],
                    summary_ta=row.get("summary_ta") or row["title_en"],
                    sanctioned_amount_inr=float(row.get("sanctioned_amount_inr") or 0),
                    status=row.get("status") or "ONGOING",
                )
            )
            created += 1
        except Exception as exc:
            errors.append({"row": idx, "error": str(exc)})
    db.commit()
    rebuild_fts5(db)
    return {"created": created, "errors": errors}


@cms_router.post("/gos/extract")
def cms_extract_go(
    payload: GOExtractRequest,
    user: User = Depends(require_roles({"DEPT_ADMIN_DPMU", "CONTENT_ADMIN", "SUPER_ADMIN"})),
    db: Session = Depends(get_db),
):
    gid = f"GO-{uuid.uuid4().hex[:6].upper()}"
    first_line = payload.raw_text.strip().splitlines()[0][:240]
    go = GODocument(
        id=gid,
        go_number=payload.go_number,
        department_id=payload.department_id,
        title_en=first_line,
        issued_date=datetime.now(timezone.utc).date().isoformat(),
        status="ACTIVE",
        summary_en=payload.raw_text.strip()[:500],
        full_text=payload.raw_text.strip(),
    )
    db.add(go)
    db.add(
        DocumentChunk(
            id=f"CHK-{gid}",
            source_type="GO",
            source_id=gid,
            chunk_index=0,
            language="en",
            content=f"{payload.go_number}: {payload.raw_text.strip()[:1200]}",
            is_active=True,
        )
    )
    db.commit()
    rebuild_fts5(db)
    return {"go_id": gid, "go_number": go.go_number, "indexed_for_rag": True}


@cms_router.get("/data-hygiene")
def list_data_hygiene(user: User = Depends(require_roles(OFFICIAL_ROLES)), db: Session = Depends(get_db)):
    rows = db.query(DataQualityException).order_by(DataQualityException.detected_at.desc()).all()
    return [
        {
            "id": r.id,
            "exception_type": r.exception_type,
            "entity_type": r.entity_type,
            "entity_id": r.entity_id,
            "description": r.description,
            "status": r.status,
            "detected_at": r.detected_at,
        }
        for r in rows
    ]


# ── AI CO-PILOT, DEDUP & MODERATION ROUTER ───────────────────────────────────


@ai_router.post("/similar-demands")
def api_similar_demands(payload: SimilarDemandRequest, db: Session = Depends(get_db)):
    return {
        "matches": find_similar_demands(
            db, payload.title, payload.body, payload.district_id, payload.linked_project_id
        )
    }


@ai_router.post("/normalize-voice")
def api_normalize_voice(payload: NormalizeVoiceRequest, db: Session = Depends(get_db)):
    return normalize_voice_or_tanglish(db, payload.transcript, payload.district_id)


@ai_router.post("/copilot/chat")
def api_copilot_chat(
    payload: CopilotChatRequest,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    role = user.role if user else "ANONYMOUS"
    return run_copilot_turn(
        db,
        user_role=role,
        message=payload.message,
        language=payload.language,
        current_route=payload.current_route,
        active_entity_type=payload.active_entity_type,
        active_entity_id=payload.active_entity_id,
        user_district_id=user.district_id if user else None,
        user_department_id=user.department_id if user else None,
    )


@ai_router.post("/draft-atr/{demand_id}")
def api_draft_atr(
    demand_id: str,
    user: User = Depends(require_roles(OFFICIAL_ROLES)),
    db: Session = Depends(get_db),
):
    d = db.get(DemandOrPetition, demand_id)
    if not d:
        raise HTTPException(status_code=404, detail="Demand not found")
    return draft_bilingual_atr(db, d)


@ai_router.post("/extract-directive")
def api_extract_directive(
    payload: ExtractDirectiveRequest,
    user: User = Depends(require_roles(OFFICIAL_ROLES)),
    db: Session = Depends(get_db),
):
    return extract_directive_from_notes(db, payload.notes, payload.source_type, payload.source_id)


@ai_router.get("/moderation/queue")
def list_moderation_queue(
    user: User = Depends(require_roles({"AI_MODERATOR", "DEPT_ADMIN_DPMU", "SUPER_ADMIN"})),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(ModerationResult)
        .filter((ModerationResult.decision != "AUTO_APPROVED") | (ModerationResult.appeal_status == "REQUESTED"))
        .order_by(ModerationResult.created_at.desc())
        .all()
    )
    items = []
    for r in rows:
        snippet = ""
        if r.entity_type == "DEMAND":
            d = db.get(DemandOrPetition, r.entity_id)
            snippet = f"{d.title} — {d.body[:180]}" if d else ""
        else:
            c = db.get(FeedbackComment, r.entity_id)
            snippet = c.body[:180] if c else ""
        items.append(
            {
                "id": r.id,
                "entity_type": r.entity_type,
                "entity_id": r.entity_id,
                "snippet": snippet,
                "detected_language": r.detected_language,
                "decision": r.decision,
                "reason_code": r.reason_code,
                "confidence_score": r.confidence_score,
                "human_decision": r.human_decision,
                "appeal_status": r.appeal_status,
                "appeal_reason": r.appeal_reason,
                "created_at": r.created_at,
            }
        )
    return items


@ai_router.post("/moderation/{moderation_id}/decide")
def decide_moderation(
    moderation_id: str,
    payload: ModerationDecisionRequest,
    user: User = Depends(require_roles({"AI_MODERATOR", "DEPT_ADMIN_DPMU", "SUPER_ADMIN"})),
    db: Session = Depends(get_db),
):
    r = db.get(ModerationResult, moderation_id)
    if not r:
        raise HTTPException(status_code=404, detail="Moderation record not found")
    r.human_reviewer_id = user.id
    r.human_decision = payload.decision
    r.human_notes = payload.notes
    if payload.reason_code:
        r.reason_code = payload.reason_code
    if r.appeal_status == "REQUESTED":
        r.appeal_status = "OVERTURNED" if payload.decision == "APPROVED" else "UPHELD"

    if r.entity_type == "DEMAND":
        d = db.get(DemandOrPetition, r.entity_id)
        if d:
            d.moderation_status = payload.decision
            d.lifecycle_status = "ASSIGNED" if payload.decision == "APPROVED" else "REJECTED"
    else:
        c = db.get(FeedbackComment, r.entity_id)
        if c:
            c.moderation_status = payload.decision
    db.commit()
    return {"id": r.id, "human_decision": r.human_decision, "appeal_status": r.appeal_status}
