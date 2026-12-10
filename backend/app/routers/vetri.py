from datetime import datetime, timedelta, timezone
import json
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.ai.engine import analyze_sentiment, moderate_content, recompute_gap_findings
from app.core.config import settings
from app.core.database import get_db
from app.core.security import CITIZEN_WRITE_ROLES, get_optional_user, mask_phone_by_role, require_roles
from app.models.entities import (
    ActionTakenReport,
    Asset,
    DemandOrPetition,
    Department,
    District,
    FeedbackComment,
    GODocument,
    GovService,
    ModerationResult,
    Person,
    Position,
    PositionAssignment,
    Project,
    Scheme,
    User,
)
from app.schemas.dto import ProjectFeedbackCreate

router = APIRouter(prefix="/vetri", tags=["Vetri Tamil Nadu & GoTN/KYG"])


def _enforce_auto_archive(db: Session, project: Project) -> bool:
    """Auto-archive projects completed > 365 days ago per G.O.(Ms) No. 31."""
    if project.status == "ARCHIVED":
        return True
    if project.status == "COMPLETED" and project.completed_at:
        try:
            comp = datetime.fromisoformat(project.completed_at)
            if comp.tzinfo is None:
                comp = comp.replace(tzinfo=timezone.utc)
            if datetime.now(timezone.utc) - comp >= timedelta(days=settings.archive_after_days):
                project.status = "ARCHIVED"
                project.archived_at = datetime.now(timezone.utc).isoformat()
                db.commit()
                return True
        except ValueError:
            pass
    return False


def _build_position_card(db: Session, position_id: str | None, viewer_role: str) -> dict | None:
    if not position_id:
        return None
    pos = db.get(Position, position_id)
    if not pos:
        return None
    asg = db.query(PositionAssignment).filter(PositionAssignment.position_id == pos.id, PositionAssignment.end_date.is_(None)).first()
    person = db.get(Person, asg.person_id) if asg else None
    return {
        "position_id": pos.id,
        "title_en": pos.title_en,
        "title_ta": pos.title_ta,
        "role_tier": pos.role_tier,
        "is_vacant": pos.is_vacant or person is None,
        "incumbent_name_en": person.full_name_en if person else "Vacant Position",
        "incumbent_name_ta": person.full_name_ta if person else "காலிப்பணியிடம்",
        "office_phone": pos.office_phone,
        "cug_mobile": mask_phone_by_role(person.cug_mobile if person else None, viewer_role),
        "office_email": pos.office_email,
    }


def _serialize_project(db: Session, p: Project, viewer_role: str = "ANONYMOUS") -> dict:
    is_archived = _enforce_auto_archive(db, p)
    dept = db.get(Department, p.department_id)
    dist = db.get(District, p.district_id)
    scheme = db.get(Scheme, p.scheme_id) if p.scheme_id else None
    linked_demands_cnt = db.query(DemandOrPetition).filter(DemandOrPetition.linked_project_id == p.id).count()
    return {
        "id": p.id,
        "scheme_id": p.scheme_id,
        "scheme_title_en": scheme.title_en if scheme else None,
        "scheme_title_ta": scheme.title_ta if scheme else None,
        "department_id": p.department_id,
        "department_name_en": dept.name_en if dept else p.department_id,
        "department_name_ta": dept.name_ta if dept else p.department_id,
        "co_owner_dept_ids": json.loads(p.co_owner_dept_ids_json or "[]"),
        "district_id": p.district_id,
        "district_name_en": dist.name_en if dist else p.district_id,
        "district_name_ta": dist.name_ta if dist else p.district_id,
        "taluk": p.taluk,
        "constituency": p.constituency,
        "title_en": p.title_en,
        "title_ta": p.title_ta,
        "summary_en": p.summary_en,
        "summary_ta": p.summary_ta,
        "implementing_agency": p.implementing_agency,
        "est_cost_inr": p.est_cost_inr,
        "sanctioned_amount_inr": p.sanctioned_amount_inr,
        "financial_progress_pct": p.financial_progress_pct,
        "physical_progress_pct": p.physical_progress_pct,
        "start_date": p.start_date,
        "expected_end_date": p.expected_end_date,
        "completed_at": p.completed_at,
        "archived_at": p.archived_at,
        "status": p.status,
        "is_archived_readonly": is_archived,
        "avg_rating": round(p.avg_rating, 2),
        "rating_count": p.rating_count,
        "support_count": p.support_count,
        "oppose_count": p.oppose_count,
        "linked_demands_count": linked_demands_cnt,
        "primary_contact": _build_position_card(db, p.nodal_position_id, viewer_role),
        "field_contact": _build_position_card(db, p.field_position_id, viewer_role),
    }


@router.get("/home")
def unified_home(db: Session = Depends(get_db)):
    life_events = [
        {"id": "drinking_water", "label_en": "Drinking Water & Pipelines", "label_ta": "குடிநீர் மற்றும் குழாய் இணைப்பு", "category": "Drinking Water"},
        {"id": "roads", "label_en": "Roads, Bridges & Drainage", "label_ta": "சாலைகள், பாலங்கள் மற்றும் வடிகால்", "category": "Roads & Highways"},
        {"id": "health", "label_en": "Hospitals & PHCs", "label_ta": "மருத்துவமனைகள் மற்றும் சுகாதார நிலையங்கள்", "category": "Health"},
        {"id": "education", "label_en": "Schools & STEM Labs", "label_ta": "பள்ளிகள் மற்றும் ஆய்வகங்கள்", "category": "Education & Youth"},
        {"id": "certificates", "label_en": "Revenue & e-Services", "label_ta": "வருவாய் மற்றும் மின்-சேவைகள்", "category": "Revenue"},
    ]
    top_petitions = (
        db.query(DemandOrPetition)
        .filter(DemandOrPetition.moderation_status == "APPROVED")
        .order_by(DemandOrPetition.signature_count.desc())
        .limit(4)
        .all()
    )
    active_gos = db.query(GODocument).filter(GODocument.status == "ACTIVE").order_by(GODocument.issued_date.desc()).limit(4).all()
    return {
        "life_events": life_events,
        "counts": {
            "departments": db.query(Department).count(),
            "schemes": db.query(Scheme).count(),
            "projects": db.query(Project).count(),
            "active_demands": db.query(DemandOrPetition).filter(DemandOrPetition.moderation_status == "APPROVED").count(),
            "published_atrs": db.query(ActionTakenReport).count(),
        },
        "momentum_petitions": [
            {
                "id": d.id,
                "tracking_id": d.tracking_id,
                "title": d.title,
                "signature_count": d.signature_count,
                "escalation_tier": d.escalation_tier,
                "linked_project_id": d.linked_project_id,
                "district_id": d.district_id,
            }
            for d in top_petitions
        ],
        "recent_gos": [
            {
                "id": g.id,
                "go_number": g.go_number,
                "title_en": g.title_en,
                "title_ta": g.title_ta,
                "issued_date": g.issued_date,
                "status": g.status,
            }
            for g in active_gos
        ],
    }


@router.get("/districts")
def list_districts(db: Session = Depends(get_db)):
    return [
        {"id": d.id, "code": d.code, "name_en": d.name_en, "name_ta": d.name_ta, "region": d.region}
        for d in db.query(District).order_by(District.name_en).all()
    ]


@router.get("/departments")
def list_departments(db: Session = Depends(get_db)):
    rows = db.query(Department).filter(Department.is_active.is_(True)).order_by(Department.name_en).all()
    return [
        {
            "id": d.id,
            "code": d.code,
            "slug": d.slug,
            "name_en": d.name_en,
            "name_ta": d.name_ta,
            "dept_type": d.dept_type,
            "kyg_legacy_url": d.kyg_legacy_url,
            "data_fiduciary_name": d.data_fiduciary_name,
            "schemes_count": db.query(Scheme).filter(Scheme.department_id == d.id).count(),
            "projects_count": db.query(Project).filter(Project.department_id == d.id).count(),
            "services_count": db.query(GovService).filter(GovService.department_id == d.id).count(),
        }
        for d in rows
    ]


@router.get("/departments/{slug}")
def department_microsite(slug: str, user: User | None = Depends(get_optional_user), db: Session = Depends(get_db)):
    dept = db.query(Department).filter(Department.slug == slug).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")
    role = user.role if user else "ANONYMOUS"
    schemes = db.query(Scheme).filter(Scheme.department_id == dept.id).all()
    projects = db.query(Project).filter(Project.department_id == dept.id).all()
    services = db.query(GovService).filter(GovService.department_id == dept.id).all()
    gos = db.query(GODocument).filter(GODocument.department_id == dept.id).order_by(GODocument.issued_date.desc()).all()
    positions = db.query(Position).filter(Position.department_id == dept.id).all()
    return {
        "department": {
            "id": dept.id,
            "code": dept.code,
            "slug": dept.slug,
            "name_en": dept.name_en,
            "name_ta": dept.name_ta,
            "dept_type": dept.dept_type,
            "kyg_legacy_url": dept.kyg_legacy_url,
            "data_fiduciary_name": dept.data_fiduciary_name,
        },
        "schemes": [
            {"id": s.id, "code": s.code, "title_en": s.title_en, "title_ta": s.title_ta, "budget_crore": s.budget_crore, "status": s.status, "go_reference": s.go_reference}
            for s in schemes
        ],
        "projects": [_serialize_project(db, p, role) for p in projects],
        "services": [
            {"id": sv.id, "title_en": sv.title_en, "title_ta": sv.title_ta, "sla_days": sv.sla_days, "life_event_category": sv.life_event_category}
            for sv in services
        ],
        "gos": [
            {"id": g.id, "go_number": g.go_number, "title_en": g.title_en, "title_ta": g.title_ta, "issued_date": g.issued_date, "status": g.status}
            for g in gos
        ],
        "contacts": [_build_position_card(db, pos.id, role) for pos in positions],
    }


@router.get("/projects")
def list_projects(
    department_id: str | None = None,
    district_id: str | None = None,
    status: str | None = None,
    q: str | None = Query(default=None),
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    role = user.role if user else "ANONYMOUS"
    query = db.query(Project)
    if department_id:
        query = query.filter(Project.department_id == department_id)
    if district_id:
        query = query.filter(Project.district_id == district_id)
    if status:
        query = query.filter(Project.status == status)
    rows = query.order_by(Project.updated_at.desc()).all()
    if q:
        ql = q.lower()
        rows = [
            p for p in rows
            if ql in p.title_en.lower() or ql in p.title_ta.lower() or ql in p.summary_en.lower() or ql in p.id.lower()
        ]
    return [_serialize_project(db, p, role) for p in rows]


@router.get("/projects/{project_id}")
def get_project_detail(project_id: str, user: User | None = Depends(get_optional_user), db: Session = Depends(get_db)):
    p = db.get(Project, project_id)
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    role = user.role if user else "ANONYMOUS"
    assets = db.query(Asset).filter(Asset.project_id == p.id).all()
    feedbacks = (
        db.query(FeedbackComment)
        .filter(FeedbackComment.target_type == "PROJECT", FeedbackComment.target_id == p.id, FeedbackComment.moderation_status == "APPROVED")
        .order_by(FeedbackComment.created_at.desc())
        .all()
    )
    linked_demands = (
        db.query(DemandOrPetition)
        .filter(DemandOrPetition.linked_project_id == p.id, DemandOrPetition.moderation_status == "APPROVED")
        .order_by(DemandOrPetition.signature_count.desc())
        .all()
    )
    atrs = []
    for d in linked_demands:
        for atr in db.query(ActionTakenReport).filter(ActionTakenReport.demand_id == d.id).all():
            atrs.append(
                {
                    "id": atr.id,
                    "demand_id": d.id,
                    "tracking_id": d.tracking_id,
                    "summary_en": atr.summary_en,
                    "summary_ta": atr.summary_ta,
                    "citizen_verification_status": atr.citizen_verification_status,
                    "published_at": atr.published_at,
                }
            )

    return {
        "project": _serialize_project(db, p, role),
        "assets": [
            {"id": a.id, "asset_type": a.asset_type, "name_en": a.name_en, "name_ta": a.name_ta, "condition_status": a.condition_status}
            for a in assets
        ],
        "unified_thread": {
            "vetri_feedback": [
                {
                    "id": f.id,
                    "stance": f.stance,
                    "rating_overall": f.rating_overall,
                    "rating_quality": f.rating_quality,
                    "rating_timeliness": f.rating_timeliness,
                    "rating_accessibility": f.rating_accessibility,
                    "body": f.body,
                    "sentiment": f.sentiment,
                    "created_at": f.created_at,
                }
                for f in feedbacks
            ],
            "linked_makkal_demands": [
                {
                    "id": d.id,
                    "tracking_id": d.tracking_id,
                    "title": d.title,
                    "signature_count": d.signature_count,
                    "escalation_tier": d.escalation_tier,
                    "lifecycle_status": d.lifecycle_status,
                    "priority_score": d.priority_score,
                    "sla_breached": d.sla_breached,
                }
                for d in linked_demands
            ],
            "published_atrs": atrs,
        },
    }


@router.post("/projects/{project_id}/feedback")
def submit_project_feedback(
    project_id: str,
    payload: ProjectFeedbackCreate,
    user: User = Depends(require_roles(CITIZEN_WRITE_ROLES)),
    db: Session = Depends(get_db),
):
    p = db.get(Project, project_id)
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    if _enforce_auto_archive(db, p):
        raise HTTPException(
            status_code=409,
            detail={
                "code": "ARCHIVED_READ_ONLY",
                "message_en": "This project was completed over 1 year ago and is in read-only Archive Mode.",
                "message_ta": "இந்த திட்டம் முடிவடைந்து 1 ஆண்டிற்கு மேலாகிவிட்டதால் படிக்க மட்டுமே முடியும்.",
            },
        )

    mod = moderate_content(payload.body)
    mod_status = "APPROVED" if mod["decision"] == "AUTO_APPROVED" else ("FLAGGED_HITL" if mod["decision"] == "HITL_HOLD" else "REJECTED")
    sentiment, s_score = analyze_sentiment(mod["cleaned_text"], payload.rating_overall, payload.stance)

    fb = FeedbackComment(
        id=f"FB-{uuid.uuid4().hex[:8].upper()}",
        target_type="PROJECT",
        target_id=p.id,
        author_id=user.id,
        stance=payload.stance,
        rating_overall=payload.rating_overall,
        rating_quality=payload.rating_quality,
        rating_timeliness=payload.rating_timeliness,
        rating_accessibility=payload.rating_accessibility,
        body=mod["cleaned_text"],
        language=mod["language"],
        sentiment=sentiment,
        sentiment_score=s_score,
        moderation_status=mod_status,
    )
    db.add(fb)
    mod_rec = ModerationResult(
        id=f"MOD-{uuid.uuid4().hex[:8].upper()}",
        entity_type="COMMENT",
        entity_id=fb.id,
        detected_language=mod["language"],
        decision=mod["decision"],
        reason_code=mod["reason_code"],
        confidence_score=mod["confidence"],
    )
    db.add(mod_rec)

    if mod_status == "APPROVED":
        if payload.stance == "SUPPORT":
            p.support_count += 1
        elif payload.stance == "OPPOSE":
            p.oppose_count += 1
        if payload.rating_overall:
            total = p.avg_rating * p.rating_count + payload.rating_overall
            p.rating_count += 1
            p.avg_rating = round(total / p.rating_count, 2)

    db.commit()
    recompute_gap_findings(db)
    return {
        "feedback_id": fb.id,
        "moderation_id": mod_rec.id,
        "moderation_status": mod_status,
        "reason_code": mod["reason_code"],
        "art19_note": mod["art19_note"],
        "pii_masked": mod["pii_masked"],
    }


@router.get("/gos")
def list_gos(status: str | None = "ACTIVE", q: str | None = None, db: Session = Depends(get_db)):
    query = db.query(GODocument)
    if status and status != "ALL":
        query = query.filter(GODocument.status == status)
    rows = query.order_by(GODocument.issued_date.desc()).all()
    if q:
        ql = q.lower()
        rows = [g for g in rows if ql in g.go_number.lower() or ql in g.title_en.lower() or ql in (g.summary_en or "").lower()]
    return [
        {
            "id": g.id,
            "go_number": g.go_number,
            "department_id": g.department_id,
            "title_en": g.title_en,
            "title_ta": g.title_ta,
            "issued_date": g.issued_date,
            "status": g.status,
            "summary_en": g.summary_en,
        }
        for g in rows
    ]
