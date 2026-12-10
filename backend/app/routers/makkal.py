from datetime import datetime, timedelta, timezone
import json
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.ai.engine import compute_priority_score, moderate_content, recompute_gap_findings
from app.core.config import settings
from app.core.database import get_db, rebuild_fts5
from app.core.security import CITIZEN_WRITE_ROLES, VERIFIED_SIGN_ROLES, get_optional_user, require_roles
from app.models.entities import (
    ActionTakenReport,
    DemandOrPetition,
    Department,
    District,
    Escalation,
    FeedbackComment,
    ModerationResult,
    Notification,
    OutboxEvent,
    Project,
    Signature,
    SubmissionStatusHistory,
    User,
)
from app.schemas.dto import AppealCreateRequest, ATRVerifyRequest, DemandCommentCreate, DemandCreate

router = APIRouter(prefix="/makkal", tags=["Makkal Arangam (People's Forum)"])


def _citizen_stage(lifecycle_status: str) -> dict:
    if lifecycle_status in {"SUBMITTED", "AI_PROCESSING", "AWAITING_MODERATION"}:
        return {"step": 1, "label_en": "Received & Moderated", "label_ta": "பெறப்பட்டது"}
    if lifecycle_status in {"PUBLISHED", "ASSIGNED", "UNDER_REVIEW", "ADDL_INFO_REQUESTED"}:
        return {"step": 2, "label_en": "Assigned & Reviewing", "label_ta": "துறை ஆய்வில்"}
    if lifecycle_status in {"ACTION_IN_PROGRESS", "AWAITING_SENIOR_APPROVAL", "ATR_PUBLISHED", "REOPENED"}:
        return {"step": 3, "label_en": "Action Taken / ATR", "label_ta": "நடவடிக்கை / ATR"}
    return {"step": 4, "label_en": "Verified & Closed", "label_ta": "தீர்வு உறுதிசெய்யப்பட்டது"}


def _serialize_demand(db: Session, d: DemandOrPetition, current_user: User | None = None) -> dict:
    dept = db.get(Department, d.department_id)
    dist = db.get(District, d.district_id)
    author = db.get(User, d.author_id)
    proj = db.get(Project, d.linked_project_id) if d.linked_project_id else None
    has_signed = False
    if current_user:
        has_signed = (
            db.query(Signature)
            .filter(Signature.demand_id == d.id, Signature.user_id == current_user.id)
            .first()
            is not None
        )
    author_display = (
        (author.display_alias or "Verified Citizen (Pseudonymous)")
        if d.is_pseudonymous_public
        else (author.full_name if author else "Verified Citizen")
    )
    return {
        "id": d.id,
        "tracking_id": d.tracking_id,
        "author_display": author_display,
        "is_pseudonymous_public": d.is_pseudonymous_public,
        "submission_type": d.submission_type,
        "category": d.category,
        "linked_project_id": d.linked_project_id,
        "linked_project_title_en": proj.title_en if proj else None,
        "linked_project_title_ta": proj.title_ta if proj else None,
        "linked_project_status": proj.status if proj else None,
        "department_id": d.department_id,
        "department_name_en": dept.name_en if dept else d.department_id,
        "department_name_ta": dept.name_ta if dept else d.department_id,
        "district_id": d.district_id,
        "district_name_en": dist.name_en if dist else d.district_id,
        "district_name_ta": dist.name_ta if dist else d.district_id,
        "taluk": d.taluk,
        "title": d.title,
        "body": d.body,
        "desired_outcome": d.desired_outcome,
        "language": d.language,
        "root_cause_cluster_id": d.root_cause_cluster_id,
        "signature_count": d.signature_count,
        "tier1_target": settings.tier1_signatures,
        "tier2_target": settings.tier2_signatures,
        "escalation_tier": d.escalation_tier,
        "moderation_status": d.moderation_status,
        "lifecycle_status": d.lifecycle_status,
        "citizen_stage": _citizen_stage(d.lifecycle_status),
        "priority_score": d.priority_score,
        "sla_due_at": d.sla_due_at,
        "sla_breached": d.sla_breached,
        "reopen_count": d.reopen_count,
        "has_signed": has_signed,
        "created_at": d.created_at,
        "updated_at": d.updated_at,
    }


@router.get("/demands")
def list_demands(
    district_id: str | None = None,
    department_id: str | None = None,
    linked_project_id: str | None = None,
    escalation_tier: str | None = None,
    sort: str = Query(default="signatures"),
    q: str | None = None,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    query = db.query(DemandOrPetition).filter(DemandOrPetition.moderation_status == "APPROVED")
    if district_id:
        query = query.filter(DemandOrPetition.district_id == district_id)
    if department_id:
        query = query.filter(DemandOrPetition.department_id == department_id)
    if linked_project_id:
        query = query.filter(DemandOrPetition.linked_project_id == linked_project_id)
    if escalation_tier:
        query = query.filter(DemandOrPetition.escalation_tier == escalation_tier)

    if sort == "priority":
        query = query.order_by(DemandOrPetition.priority_score.desc())
    elif sort == "recent":
        query = query.order_by(DemandOrPetition.created_at.desc())
    else:
        query = query.order_by(DemandOrPetition.signature_count.desc())

    rows = query.all()
    if q:
        ql = q.lower()
        rows = [d for d in rows if ql in d.title.lower() or ql in d.body.lower() or ql in d.tracking_id.lower()]
    return [_serialize_demand(db, d, user) for d in rows]


@router.post("/demands")
def create_demand(
    payload: DemandCreate,
    user: User = Depends(require_roles(CITIZEN_WRITE_ROLES)),
    db: Session = Depends(get_db),
):
    if not payload.consent_granted:
        raise HTTPException(status_code=400, detail="DPDP consent checkbox must be accepted.")

    # Cross-Platform Linking: inherit department & nodal position from linked Vetri TN project
    dept_id = payload.department_id or "DEPT-MM"
    assigned_pos = None
    linked_scheme = None
    linked_proj = None
    if payload.linked_project_id:
        linked_proj = db.get(Project, payload.linked_project_id)
        if not linked_proj:
            raise HTTPException(status_code=404, detail="Linked Vetri TN project not found.")
        if linked_proj.status == "ARCHIVED":
            raise HTTPException(
                status_code=409,
                detail={
                    "code": "ARCHIVED_READ_ONLY",
                    "message_en": "Cannot link new demands to a project in 1-year Archive Mode.",
                    "message_ta": "காப்பக நிலையில் உள்ள திட்டத்துடன் புதிய கோரிக்கையை இணைக்க முடியாது.",
                },
            )
        dept_id = linked_proj.department_id
        assigned_pos = linked_proj.nodal_position_id
        linked_scheme = linked_proj.scheme_id

    # Pre-Publication Bilingual AI Moderation (Art. 19(1)(a) guarded)
    mod = moderate_content(f"{payload.title} {payload.body} {payload.desired_outcome}")
    if mod["decision"] == "AUTO_APPROVED":
        mod_status, life_status = "APPROVED", "ASSIGNED"
    elif mod["decision"] == "HITL_HOLD":
        mod_status, life_status = "FLAGGED_HITL", "AWAITING_MODERATION"
    else:
        mod_status, life_status = "REJECTED", "REJECTED"

    demand_id = f"DEM-{uuid.uuid4().hex[:8].upper()}"
    tracking_id = f"MA-2026-{uuid.uuid4().hex[:6].upper()}"
    sla_due = (datetime.now(timezone.utc) + timedelta(days=15)).isoformat()

    dem = DemandOrPetition(
        id=demand_id,
        tracking_id=tracking_id,
        author_id=user.id,
        is_pseudonymous_public=payload.is_pseudonymous_public,
        submission_type=payload.submission_type,
        category=payload.category,
        linked_project_id=payload.linked_project_id,
        linked_scheme_id=linked_scheme,
        department_id=dept_id,
        assigned_position_id=assigned_pos,
        district_id=payload.district_id,
        taluk=payload.taluk,
        title=payload.title,
        body=mod["cleaned_text"],
        desired_outcome=payload.desired_outcome,
        language=mod["language"],
        normalized_en=f"{payload.title}. {mod['cleaned_text']}",
        signature_count=1 if mod_status == "APPROVED" else 0,
        moderation_status=mod_status,
        lifecycle_status=life_status,
        sla_due_at=sla_due,
    )
    dem.priority_score = compute_priority_score(dem, linked_proj)
    db.add(dem)
    db.flush()

    mod_rec = ModerationResult(
        id=f"MOD-{uuid.uuid4().hex[:8].upper()}",
        entity_type="DEMAND",
        entity_id=dem.id,
        detected_language=mod["language"],
        decision=mod["decision"],
        reason_code=mod["reason_code"],
        confidence_score=mod["confidence"],
    )
    db.add(mod_rec)
    db.add(
        SubmissionStatusHistory(
            id=f"HIST-{uuid.uuid4().hex[:8].upper()}",
            demand_id=dem.id,
            from_status="SUBMITTED",
            to_status=life_status,
            actor_user_id=user.id,
            remarks=f"AI Moderation: {mod['decision']} ({mod['art19_note']})",
        )
    )
    if mod_status == "APPROVED" and user.kyc_verified_hash:
        db.add(
            Signature(
                id=f"SIG-{uuid.uuid4().hex[:8].upper()}",
                demand_id=dem.id,
                user_id=user.id,
                kyc_hash_snapshot=user.kyc_verified_hash,
            )
        )
    db.add(
        OutboxEvent(
            id=f"EVT-{uuid.uuid4().hex[:8].upper()}",
            event_type="demand.created",
            aggregate_id=dem.id,
            payload_json=json.dumps({"tracking_id": tracking_id, "linked_project_id": payload.linked_project_id, "department_id": dept_id}),
        )
    )
    db.commit()
    rebuild_fts5(db)
    recompute_gap_findings(db)
    return {
        "demand": _serialize_demand(db, dem, user),
        "moderation": {
            "id": mod_rec.id,
            "decision": mod["decision"],
            "reason_code": mod["reason_code"],
            "art19_note": mod["art19_note"],
            "pii_masked": mod["pii_masked"],
        },
    }


@router.get("/demands/{demand_id}")
def get_demand_detail(demand_id: str, user: User | None = Depends(get_optional_user), db: Session = Depends(get_db)):
    d = db.get(DemandOrPetition, demand_id)
    if not d:
        raise HTTPException(status_code=404, detail="Demand not found")
    atrs = db.query(ActionTakenReport).filter(ActionTakenReport.demand_id == d.id).order_by(ActionTakenReport.published_at.desc()).all()
    history = db.query(SubmissionStatusHistory).filter(SubmissionStatusHistory.demand_id == d.id).order_by(SubmissionStatusHistory.changed_at.desc()).all()
    comments = (
        db.query(FeedbackComment)
        .filter(FeedbackComment.target_type == "DEMAND", FeedbackComment.target_id == d.id, FeedbackComment.moderation_status == "APPROVED")
        .order_by(FeedbackComment.created_at.desc())
        .all()
    )
    escalations = db.query(Escalation).filter(Escalation.demand_id == d.id).order_by(Escalation.created_at.desc()).all()
    return {
        "demand": _serialize_demand(db, d, user),
        "atrs": [
            {
                "id": a.id,
                "summary_en": a.summary_en,
                "summary_ta": a.summary_ta,
                "evidence_summary": a.evidence_summary,
                "ai_draft_assisted": a.ai_draft_assisted,
                "citizen_verification_status": a.citizen_verification_status,
                "citizen_dispute_reason": a.citizen_dispute_reason,
                "published_at": a.published_at,
            }
            for a in atrs
        ],
        "history": [
            {"id": h.id, "from_status": h.from_status, "to_status": h.to_status, "remarks": h.remarks, "changed_at": h.changed_at}
            for h in history
        ],
        "comments": [
            {"id": c.id, "body": c.body, "language": c.language, "created_at": c.created_at}
            for c in comments
        ],
        "escalations": [
            {"id": e.id, "escalation_type": e.escalation_type, "signature_snapshot": e.signature_snapshot, "notes": e.notes, "created_at": e.created_at}
            for e in escalations
        ],
    }


@router.post("/demands/{demand_id}/sign")
def sign_demand(
    demand_id: str,
    user: User = Depends(require_roles(VERIFIED_SIGN_ROLES)),
    db: Session = Depends(get_db),
):
    if not user.kyc_verified_hash:
        raise HTTPException(
            status_code=403,
            detail={
                "code": "KYC_REQUIRED_TO_SIGN",
                "message_en": "Aadhaar e-KYC or TN-SSO verification is required to sign petitions (prevents duplicate/bot signatures).",
                "message_ta": "கோரிக்கையில் கையொப்பமிட ஆதார் e-KYC அல்லது TN-SSO சரிபார்ப்பு அவசியம்.",
            },
        )
    d = db.get(DemandOrPetition, demand_id)
    if not d:
        raise HTTPException(status_code=404, detail="Demand not found")

    sig = Signature(
        id=f"SIG-{uuid.uuid4().hex[:8].upper()}",
        demand_id=d.id,
        user_id=user.id,
        kyc_hash_snapshot=user.kyc_verified_hash,
    )
    db.add(sig)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail={
                "code": "ALREADY_SIGNED",
                "message_en": "You have already endorsed this petition (1 verified signature per citizen).",
                "message_ta": "இந்த கோரிக்கையை நீங்கள் ஏற்கனவே ஆதரித்துள்ளீர்கள்.",
            },
        )

    d.signature_count += 1
    milestone_triggered = None

    if d.signature_count >= settings.tier2_signatures and d.escalation_tier != "TIER_2_5L_ASSEMBLY":
        d.escalation_tier = "TIER_2_5L_ASSEMBLY"
        milestone_triggered = "TIER_2_5L_ASSEMBLY"
        db.add(
            Escalation(
                id=f"ESC-{uuid.uuid4().hex[:8].upper()}",
                demand_id=d.id,
                escalation_type="TIER_2_5L_ASSEMBLY",
                signature_snapshot=d.signature_count,
                assembly_session_ref="TNLA-2026-SPECIAL-1DAY",
                notes="Crossed 5,00,000 verified signatures — escalated to Legislative Assembly Secretariat for 1-Day Discussion.",
            )
        )
        db.add(
            Notification(
                id=f"NOTIF-{uuid.uuid4().hex[:8].upper()}",
                user_id=user.id,
                title_en=f"5,00,000 Milestone Reached: {d.tracking_id} Escalated to Legislative Assembly!",
                title_ta=f"5,00,000 கையொப்ப இலக்கு எட்டப்பட்டது: {d.tracking_id} சட்டமன்ற விவாதத்திற்கு பரிந்துரைக்கப்பட்டது!",
                body_en="Escalated to TN Legislative Assembly Secretariat for dedicated 1-Day Discussion per G.O.(Ms) No. 31.",
                deep_link=f"/makkal/{d.id}",
                dedup_key=f"5l-{d.id}-{user.id}",
            )
        )
    elif d.signature_count >= settings.tier1_signatures and d.escalation_tier == "NONE":
        d.escalation_tier = "TIER_1_10K_GOVT"
        milestone_triggered = "TIER_1_10K_GOVT"
        db.add(
            Escalation(
                id=f"ESC-{uuid.uuid4().hex[:8].upper()}",
                demand_id=d.id,
                escalation_type="TIER_1_10K",
                signature_snapshot=d.signature_count,
                notes="Crossed 10,000 verified signatures — auto-queued for formal Government Consideration.",
            )
        )
        db.add(
            Notification(
                id=f"NOTIF-{uuid.uuid4().hex[:8].upper()}",
                user_id=user.id,
                title_en=f"10,000 Milestone Reached: {d.tracking_id} Taken Up for Government Consideration!",
                title_ta=f"10,000 கையொப்ப இலக்கு எட்டப்பட்டது: {d.tracking_id} அரசின் பரிசீலனைக்கு எடுக்கப்பட்டது!",
                body_en="Department Nodal Officer priority SLA activated.",
                deep_link=f"/makkal/{d.id}",
                dedup_key=f"10k-{d.id}-{user.id}",
            )
        )

    proj = db.get(Project, d.linked_project_id) if d.linked_project_id else None
    d.priority_score = compute_priority_score(d, proj)
    db.commit()
    return {
        "signed": True,
        "signature_count": d.signature_count,
        "escalation_tier": d.escalation_tier,
        "milestone_triggered": milestone_triggered,
    }


@router.post("/demands/{demand_id}/comments")
def comment_on_demand(
    demand_id: str,
    payload: DemandCommentCreate,
    user: User = Depends(require_roles(CITIZEN_WRITE_ROLES)),
    db: Session = Depends(get_db),
):
    d = db.get(DemandOrPetition, demand_id)
    if not d:
        raise HTTPException(status_code=404, detail="Demand not found")
    mod = moderate_content(payload.body)
    mod_status = "APPROVED" if mod["decision"] == "AUTO_APPROVED" else ("FLAGGED_HITL" if mod["decision"] == "HITL_HOLD" else "REJECTED")
    c = FeedbackComment(
        id=f"CMT-{uuid.uuid4().hex[:8].upper()}",
        target_type="DEMAND",
        target_id=d.id,
        author_id=user.id,
        body=mod["cleaned_text"],
        language=mod["language"],
        moderation_status=mod_status,
    )
    db.add(c)
    db.add(
        ModerationResult(
            id=f"MOD-{uuid.uuid4().hex[:8].upper()}",
            entity_type="COMMENT",
            entity_id=c.id,
            detected_language=mod["language"],
            decision=mod["decision"],
            reason_code=mod["reason_code"],
            confidence_score=mod["confidence"],
        )
    )
    db.commit()
    return {"comment_id": c.id, "moderation_status": mod_status, "reason_code": mod["reason_code"], "art19_note": mod["art19_note"]}


@router.post("/demands/{demand_id}/verify-atr")
def verify_atr(
    demand_id: str,
    payload: ATRVerifyRequest,
    user: User = Depends(require_roles(CITIZEN_WRITE_ROLES)),
    db: Session = Depends(get_db),
):
    d = db.get(DemandOrPetition, demand_id)
    if not d:
        raise HTTPException(status_code=404, detail="Demand not found")
    atr = db.query(ActionTakenReport).filter(ActionTakenReport.demand_id == d.id).order_by(ActionTakenReport.published_at.desc()).first()
    if not atr:
        raise HTTPException(status_code=400, detail="No published ATR found to verify.")

    atr.citizen_verification_status = payload.status
    if payload.status == "CONFIRMED":
        old = d.lifecycle_status
        d.lifecycle_status = "CLOSED"
        remarks = "Citizen verified field resolution and confirmed closure."
    else:
        old = d.lifecycle_status
        d.lifecycle_status = "REOPENED"
        d.reopen_count += 1
        atr.citizen_dispute_reason = payload.dispute_reason or "Citizen reported issue unresolved."
        remarks = f"Citizen disputed ATR: {atr.citizen_dispute_reason}"

    db.add(
        SubmissionStatusHistory(
            id=f"HIST-{uuid.uuid4().hex[:8].upper()}",
            demand_id=d.id,
            from_status=old,
            to_status=d.lifecycle_status,
            actor_user_id=user.id,
            remarks=remarks,
        )
    )
    db.commit()
    recompute_gap_findings(db)
    return {"demand_id": d.id, "lifecycle_status": d.lifecycle_status, "reopen_count": d.reopen_count}


@router.post("/appeals/{moderation_id}")
def submit_appeal(
    moderation_id: str,
    payload: AppealCreateRequest,
    user: User = Depends(require_roles(CITIZEN_WRITE_ROLES)),
    db: Session = Depends(get_db),
):
    mod = db.get(ModerationResult, moderation_id)
    if not mod:
        raise HTTPException(status_code=404, detail="Moderation record not found")
    mod.appeal_status = "REQUESTED"
    mod.appeal_reason = payload.appeal_reason
    if mod.entity_type == "DEMAND":
        d = db.get(DemandOrPetition, mod.entity_id)
        if d:
            d.moderation_status = "APPEALED"
            d.lifecycle_status = "AWAITING_MODERATION"
    db.commit()
    return {"moderation_id": mod.id, "appeal_status": "REQUESTED", "sla_days": 7}
