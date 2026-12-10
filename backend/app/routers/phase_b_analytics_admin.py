import csv
from datetime import datetime, timezone
import io
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.audit import is_flag_enabled, write_audit_log
from app.core.database import get_db
from app.core.security import OFFICIAL_ROLES, require_roles, require_user
from app.models.entities import (
    ActionTakenReport,
    Asset,
    ContentPage,
    ContentPageVersion,
    DemandOrPetition,
    Department,
    District,
    FeedbackComment,
    GapFinding,
    GovService,
    ModerationResult,
    Notification,
    NotificationPreference,
    OutboxEvent,
    Project,
    Signature,
    SLAConfiguration,
    User,
)

router = APIRouter(tags=["Phase B: Executive Analytics, Citizen Portal, Admin & CMS Versioning"])

METRICS_DICTIONARY = [
    {"id": "AN-001", "name": "Total Active Demands", "formula": "COUNT(demands_petitions WHERE moderation_status='APPROVED')", "owner": "Mudhalvarin Mugavari"},
    {"id": "AN-002", "name": "10K Tier-1 Petitions", "formula": "COUNT(demands WHERE signature_count >= 10000)", "owner": "Mudhalvarin Mugavari"},
    {"id": "AN-003", "name": "5L Assembly Petitions", "formula": "COUNT(demands WHERE signature_count >= 500000)", "owner": "Legislative Assembly Secretariat"},
    {"id": "AN-004", "name": "Aggregate Citizen Sentiment", "formula": "Ratio of POSITIVE/NEUTRAL/NEGATIVE across feedback_comments (zero PII)", "owner": "TNAIM"},
    {"id": "AN-005", "name": "SLA Compliance Rate", "formula": "(1 - breached/total) * 100 [Requires confirmed SLAConfiguration Q-003]", "owner": "Department Nodal"},
    {"id": "AN-006", "name": "ATR Verification Rate", "formula": "CONFIRMED / (CONFIRMED + DISPUTED) across action_taken_reports", "owner": "Mudhalvarin Mugavari"},
    {"id": "AN-007", "name": "Open High-Priority Gaps", "formula": "COUNT(gap_findings WHERE status='OPEN' AND priority_score >= 65)", "owner": "CMO / Collectors"},
]


class NotifPrefUpdate(BaseModel):
    in_app: bool = True
    sms: bool = True
    email: bool = False
    whatsapp: bool = False


class CMSPageCreate(BaseModel):
    slug: str = Field(..., min_length=3, max_length=100)
    department_id: str | None = None
    title_en: str = Field(..., min_length=3)
    title_ta: str = Field(default="")
    body_en: str = Field(..., min_length=5)
    body_ta: str = Field(default="")
    workflow_status: str = Field(default="DRAFT", pattern="^(DRAFT|IN_REVIEW|PUBLISHED|ARCHIVED)$")


@router.get("/analytics/metrics-dictionary")
def get_metrics_dictionary():
    return METRICS_DICTIONARY


@router.get("/analytics/executive")
def executive_analytics(
    user: User = Depends(require_roles(OFFICIAL_ROLES)),
    db: Session = Depends(get_db),
):
    dem_q = db.query(DemandOrPetition).filter(DemandOrPetition.moderation_status == "APPROVED")
    if user.role == "DISTRICT_COLLECTOR" and user.district_id:
        dem_q = dem_q.filter(DemandOrPetition.district_id == user.district_id)
    elif user.role in {"NODAL_OFFICER", "DEPT_ADMIN_DPMU"} and user.department_id:
        dem_q = dem_q.filter(DemandOrPetition.department_id == user.department_id)

    demands = dem_q.all()
    total_dem = len(demands)
    breached = sum(1 for d in demands if d.sla_breached)
    tier1 = sum(1 for d in demands if d.signature_count >= 10000)
    tier2 = sum(1 for d in demands if d.signature_count >= 500000)

    confirmed_sla = db.query(SLAConfiguration).filter(SLAConfiguration.is_confirmed.is_(True)).count() > 0

    fbs = db.query(FeedbackComment).filter(FeedbackComment.moderation_status == "APPROVED").all()
    sentiment = {
        "positive": sum(1 for f in fbs if f.sentiment == "POSITIVE"),
        "neutral": sum(1 for f in fbs if f.sentiment == "NEUTRAL" or not f.sentiment),
        "negative": sum(1 for f in fbs if f.sentiment == "NEGATIVE"),
    }

    return {
        "scope_role": user.role,
        "scope_district_id": user.district_id if user.role == "DISTRICT_COLLECTOR" else None,
        "scope_department_id": user.department_id if user.role in {"NODAL_OFFICER", "DEPT_ADMIN_DPMU"} else None,
        "sla_confirmed": confirmed_sla,
        "sla_note": None if confirmed_sla else "SLA not confirmed (Q-003) — showing indicative operational breach counts only.",
        "kpis": {
            "active_demands": total_dem,
            "sla_breached": breached,
            "tier1_10k_petitions": tier1,
            "tier2_5l_petitions": tier2,
            "published_atrs": db.query(ActionTakenReport).count(),
            "open_critical_gaps": db.query(GapFinding).filter(GapFinding.status == "OPEN", GapFinding.priority_score >= 65).count(),
        },
        "sentiment_aggregate": sentiment,
        "metrics_dictionary": METRICS_DICTIONARY,
    }


@router.get("/analytics/export")
def export_analytics_csv(
    scope: str = Query(default="demands"),
    user: User = Depends(require_roles(OFFICIAL_ROLES)),
    db: Session = Depends(get_db),
):
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["tracking_id", "district_id", "department_id", "category", "signatures", "escalation_tier", "lifecycle_status", "priority_score"])
    rows = db.query(DemandOrPetition).filter(DemandOrPetition.moderation_status == "APPROVED").all()
    for d in rows:
        writer.writerow([d.tracking_id, d.district_id, d.department_id, d.category, d.signature_count, d.escalation_tier, d.lifecycle_status, d.priority_score])

    write_audit_log(
        db,
        action="EXPORT_EXECUTED",
        entity_type="ANALYTICS_EXPORT",
        entity_id=scope,
        actor_user_id=user.id,
        actor_role=user.role,
        after={"format": "csv", "row_count": len(rows)},
    )
    db.commit()
    return Response(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="vetri_tn_{scope}_export.csv"'},
    )


# ── Citizen Home Dashboard & Notification Preferences ─────────────────────────


@router.get("/makkal/me/dashboard")
def citizen_dashboard(user: User = Depends(require_user), db: Session = Depends(get_db)):
    my_demands = db.query(DemandOrPetition).filter(DemandOrPetition.author_id == user.id).order_by(DemandOrPetition.created_at.desc()).all()
    my_sigs = db.query(Signature).filter(Signature.user_id == user.id).all()
    endorsed_ids = [s.demand_id for s in my_sigs]
    endorsed = db.query(DemandOrPetition).filter(DemandOrPetition.id.in_(endorsed_ids)).all() if endorsed_ids else []
    notifs = db.query(Notification).filter(Notification.user_id == user.id).order_by(Notification.created_at.desc()).limit(10).all()

    return {
        "user_name": user.full_name,
        "role": user.role,
        "is_kyc_verified": bool(user.kyc_verified_hash),
        "counts": {
            "submitted": len(my_demands),
            "endorsed": len(endorsed),
            "unread_notifications": sum(1 for n in notifs if not n.is_read),
        },
        "my_demands": [
            {"id": d.id, "tracking_id": d.tracking_id, "title": d.title, "lifecycle_status": d.lifecycle_status, "signature_count": d.signature_count, "escalation_tier": d.escalation_tier}
            for d in my_demands
        ],
        "endorsed_petitions": [
            {"id": d.id, "tracking_id": d.tracking_id, "title": d.title, "signature_count": d.signature_count, "escalation_tier": d.escalation_tier}
            for d in endorsed
        ],
    }


@router.get("/auth/preferences")
def get_notif_prefs(user: User = Depends(require_user), db: Session = Depends(get_db)):
    pref = db.get(NotificationPreference, user.id)
    if not pref:
        return {"in_app": True, "sms": True, "email": False, "whatsapp": False}
    return {"in_app": pref.in_app, "sms": pref.sms, "email": pref.email, "whatsapp": pref.whatsapp}


@router.put("/auth/preferences")
def update_notif_prefs(payload: NotifPrefUpdate, user: User = Depends(require_user), db: Session = Depends(get_db)):
    pref = db.get(NotificationPreference, user.id)
    if not pref:
        pref = NotificationPreference(user_id=user.id)
        db.add(pref)
    pref.in_app = payload.in_app
    pref.sms = payload.sms
    pref.email = payload.email
    pref.whatsapp = payload.whatsapp
    pref.updated_at = datetime.now(timezone.utc).isoformat()
    db.commit()
    return {"saved": True, **payload.model_dump()}


# ── Public Standalone Asset & Service Directories ───────────────────────────


@router.get("/vetri/assets")
def list_assets(db: Session = Depends(get_db)):
    rows = db.query(Asset).all()
    return [
        {"id": a.id, "project_id": a.project_id, "asset_type": a.asset_type, "name_en": a.name_en, "name_ta": a.name_ta, "condition_status": a.condition_status, "is_demo": a.is_demo}
        for a in rows
    ]


@router.get("/vetri/services")
def list_services(db: Session = Depends(get_db)):
    rows = db.query(GovService).all()
    confirmed_sla = db.query(SLAConfiguration).filter(SLAConfiguration.is_confirmed.is_(True)).count() > 0
    return [
        {
            "id": s.id,
            "department_id": s.department_id,
            "title_en": s.title_en,
            "title_ta": s.title_ta,
            "life_event_category": s.life_event_category,
            "sla_days": s.sla_days if confirmed_sla else None,
            "sla_label": f"{s.sla_days} Days" if confirmed_sla else "SLA not confirmed (Q-003)",
            "status": s.status,
            "is_demo": s.is_demo,
        }
        for s in rows
    ]


# ── Outbox / DLQ Integration Monitor & Replay ───────────────────────────────


@router.get("/integration/outbox")
def list_outbox_events(
    user: User = Depends(require_roles({"SUPER_ADMIN", "EXECUTIVE_VIEWER"})),
    db: Session = Depends(get_db),
):
    rows = db.query(OutboxEvent).order_by(OutboxEvent.created_at.desc()).limit(50).all()
    return [
        {"id": e.id, "event_type": e.event_type, "aggregate_id": e.aggregate_id, "status": e.status, "retry_count": e.retry_count, "created_at": e.created_at}
        for e in rows
    ]


@router.post("/integration/outbox/{event_id}/replay")
def replay_outbox_event(
    event_id: str,
    user: User = Depends(require_roles({"SUPER_ADMIN"})),
    db: Session = Depends(get_db),
):
    e = db.get(OutboxEvent, event_id)
    if not e:
        raise HTTPException(status_code=404, detail="Outbox event not found")
    e.status = "PROCESSED"
    e.retry_count += 1
    e.processed_at = datetime.now(timezone.utc).isoformat()
    write_audit_log(db, action="OUTBOX_REPLAYED", entity_type="OUTBOX_EVENT", entity_id=e.id, actor_user_id=user.id, actor_role=user.role)
    db.commit()
    return {"id": e.id, "status": e.status, "retry_count": e.retry_count}


# ── CMS Versioning, Rollback & Bilingual Publish Gate ───────────────────────


@router.post("/cms/pages")
def upsert_cms_page(
    payload: CMSPageCreate,
    user: User = Depends(require_roles({"DEPT_ADMIN_DPMU", "CONTENT_ADMIN", "SUPER_ADMIN"})),
    db: Session = Depends(get_db),
):
    if payload.workflow_status == "PUBLISHED" and (not payload.title_ta.strip() or not payload.body_ta.strip()):
        raise HTTPException(
            status_code=422,
            detail={
                "code": "BILINGUAL_REQUIRED",
                "message_en": "Cannot publish content page without both English and Tamil translations (GIGW 3.0).",
            },
        )
    page = db.query(ContentPage).filter(ContentPage.slug == payload.slug).first()
    if page:
        page.version += 1
        page.title_en = payload.title_en
        page.title_ta = payload.title_ta
        page.body_en = payload.body_en
        page.body_ta = payload.body_ta
        page.workflow_status = payload.workflow_status
        page.updated_by = user.id
    else:
        page = ContentPage(
            id=f"CMS-{uuid.uuid4().hex[:8].upper()}",
            department_id=payload.department_id,
            slug=payload.slug,
            title_en=payload.title_en,
            title_ta=payload.title_ta,
            body_en=payload.body_en,
            body_ta=payload.body_ta,
            workflow_status=payload.workflow_status,
            version=1,
            updated_by=user.id,
        )
        db.add(page)
        db.flush()

    db.add(
        ContentPageVersion(
            id=f"CMSV-{uuid.uuid4().hex[:8].upper()}",
            page_id=page.id,
            version=page.version,
            title_en=page.title_en,
            title_ta=page.title_ta,
            body_en=page.body_en,
            body_ta=page.body_ta,
            saved_by=user.id,
        )
    )
    db.commit()
    return {"id": page.id, "slug": page.slug, "version": page.version, "workflow_status": page.workflow_status}


@router.post("/cms/pages/{page_id}/rollback/{version}")
def rollback_cms_page(
    page_id: str,
    version: int,
    user: User = Depends(require_roles({"DEPT_ADMIN_DPMU", "SUPER_ADMIN"})),
    db: Session = Depends(get_db),
):
    page = db.get(ContentPage, page_id)
    if not page:
        raise HTTPException(status_code=404, detail="CMS page not found")
    snap = db.query(ContentPageVersion).filter(ContentPageVersion.page_id == page_id, ContentPageVersion.version == version).first()
    if not snap:
        raise HTTPException(status_code=404, detail=f"Version {version} not found")
    page.title_en = snap.title_en
    page.title_ta = snap.title_ta
    page.body_en = snap.body_en
    page.body_ta = snap.body_ta
    page.version += 1
    write_audit_log(db, action="CMS_ROLLBACK", entity_type="CONTENT_PAGE", entity_id=page.id, actor_user_id=user.id, actor_role=user.role, after={"rolled_back_to": version})
    db.commit()
    return {"id": page.id, "restored_from_version": version, "current_version": page.version}


# ── AI Moderation Drift Dashboard & Flag-Gated Assembly Export ──────────────


@router.get("/ai/moderation/drift-metrics")
def moderation_drift_metrics(
    user: User = Depends(require_roles({"AI_MODERATOR", "SUPER_ADMIN", "EXECUTIVE_VIEWER"})),
    db: Session = Depends(get_db),
):
    rows = db.query(ModerationResult).all()
    total = len(rows)
    reviewed = [r for r in rows if r.human_decision is not None]
    overturned = [r for r in rows if r.appeal_status == "OVERTURNED"]
    return {
        "total_evaluated": total,
        "human_reviewed": len(reviewed),
        "appeals_overturned": len(overturned),
        "override_rate_pct": round((len(overturned) / max(1, total)) * 100, 2),
        "art19_criticism_false_positive_target": "< 1.0% (Zero political censorship)",
    }


@router.get("/workflow/assembly/{demand_id}/export")
def assembly_secretariat_export(
    demand_id: str,
    user: User = Depends(require_roles({"LA_SECRETARIAT", "SUPER_ADMIN", "EXECUTIVE_VIEWER"})),
    db: Session = Depends(get_db),
):
    if not is_flag_enabled(db, "ASSEMBLY_EXPORT_ENABLED", default=False):
        raise HTTPException(
            status_code=403,
            detail={
                "code": "FEATURE_FLAG_DISABLED",
                "message_en": "ASSEMBLY_EXPORT_ENABLED feature flag is OFF (Phase III Legislative Assembly protocol pending).",
            },
        )
    d = db.get(DemandOrPetition, demand_id)
    if not d:
        raise HTTPException(status_code=404, detail="Demand not found")
    write_audit_log(db, action="ASSEMBLY_DOCKET_EXPORTED", entity_type="DEMAND", entity_id=d.id, actor_user_id=user.id, actor_role=user.role)
    db.commit()
    return {
        "docket_format": "TNLA-GOMS31-v1",
        "tracking_id": d.tracking_id,
        "title": d.title,
        "signature_count": d.signature_count,
        "escalation_tier": d.escalation_tier,
        "exported_at": datetime.now(timezone.utc).isoformat(),
    }
