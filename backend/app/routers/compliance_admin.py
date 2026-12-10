from datetime import datetime, timedelta, timezone
import hashlib
import uuid
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.audit import is_flag_enabled, write_audit_log
from app.core.config import settings
from app.core.database import get_db
from app.core.security import CITIZEN_WRITE_ROLES, OFFICIAL_ROLES, create_access_token, hash_salted, require_roles, require_user
from app.models.entities import (
    Attachment,
    AuditLog,
    BreachIncident,
    ConsentLog,
    DataPrincipalRequest,
    FeatureFlag,
    User,
)

router = APIRouter(tags=["Compliance, DPDP, Feature Flags & Audit"])

ALLOWED_UPLOAD_MIMES = {"application/pdf", "image/jpeg", "image/png"}


class FeatureFlagUpdate(BaseModel):
    value: bool


class DPDPRequestCreate(BaseModel):
    request_type: str = Field(..., pattern="^(ACCESS|CORRECTION|ERASURE|GRIEVANCE)$")
    description: str = Field(..., min_length=5, max_length=2000)


class DPDPRequestResolve(BaseModel):
    status: str = Field(..., pattern="^(IN_PROGRESS|COMPLETED|REJECTED)$")
    resolution_note: str = Field(..., min_length=5, max_length=1000)


class BreachCreate(BaseModel):
    title: str = Field(..., min_length=5, max_length=200)
    severity: str = Field(default="HIGH", pattern="^(LOW|MEDIUM|HIGH|CRITICAL)$")
    summary: str = Field(..., min_length=10, max_length=2000)


class NonAadhaarVerifyRequest(BaseModel):
    id_type: str = Field(..., pattern="^(VOTER_ID|RATION_CARD|PASSPORT|DRIVING_LICENSE)$")
    id_number_last4: str = Field(..., min_length=4, max_length=16)


# ── Public Grievance Officer Config (DPDP Act 2023) ─────────────────────────


@router.get("/config/grievance-officer")
def get_grievance_officer():
    return {
        "name": settings.grievance_officer_name,
        "email": settings.grievance_officer_email,
        "phone": settings.grievance_officer_phone,
        "app_env": settings.app_env,
        "demo_mode_active": settings.allow_demo_role_switch and settings.app_env != "production",
    }


# ── Non-Aadhaar Verification & Account Activity ─────────────────────────────


@router.post("/auth/verify-non-aadhaar")
def verify_non_aadhaar(
    payload: NonAadhaarVerifyRequest,
    request: Request,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    token_hash = hash_salted(f"NON_AADHAAR:{payload.id_type}:{user.id}:{payload.id_number_last4}")
    user.kyc_verified_hash = token_hash
    user.auth_provider = f"NON_AADHAAR_{payload.id_type}"
    if user.role == "CITIZEN_REGISTERED":
        user.role = "CITIZEN_VERIFIED"
    db.add(
        ConsentLog(
            id=f"CON-{uuid.uuid4().hex[:8].upper()}",
            user_id=user.id,
            purpose=f"NON_AADHAAR_VERIFY_{payload.id_type}",
            granted=True,
        )
    )
    write_audit_log(
        db,
        action="NON_AADHAAR_VERIFIED",
        entity_type="USER",
        entity_id=user.id,
        actor_user_id=user.id,
        actor_role=user.role,
        after={"id_type": payload.id_type},
        request_id=getattr(request.state, "request_id", None),
    )
    db.commit()
    token = create_access_token({"sub": user.id, "role": user.role})
    return {"access_token": token, "verified": True, "role": user.role, "provider": user.auth_provider}


@router.get("/auth/activity")
def get_user_activity(user: User = Depends(require_user), db: Session = Depends(get_db)):
    rows = (
        db.query(AuditLog)
        .filter(AuditLog.actor_user_id == user.id)
        .order_by(AuditLog.created_at.desc())
        .limit(30)
        .all()
    )
    return [
        {
            "id": r.id,
            "action": r.action,
            "entity_type": r.entity_type,
            "entity_id": r.entity_id,
            "created_at": r.created_at,
        }
        for r in rows
    ]


# ── Feature Flags Service ───────────────────────────────────────────────────


@router.get("/admin/feature-flags")
def list_feature_flags(db: Session = Depends(get_db)):
    rows = db.query(FeatureFlag).order_by(FeatureFlag.key).all()
    return [
        {
            "key": f.key,
            "value": f.value,
            "scope": f.scope,
            "description": f.description,
            "changed_by": f.changed_by,
            "updated_at": f.updated_at,
        }
        for f in rows
    ]


@router.put("/admin/feature-flags/{flag_key}")
def update_feature_flag(
    flag_key: str,
    payload: FeatureFlagUpdate,
    request: Request,
    user: User = Depends(require_roles({"SUPER_ADMIN"})),
    db: Session = Depends(get_db),
):
    flag = db.get(FeatureFlag, flag_key)
    if not flag:
        raise HTTPException(status_code=404, detail="Feature flag not found")
    old_val = flag.value
    flag.value = payload.value
    flag.changed_by = user.id
    flag.updated_at = datetime.now(timezone.utc).isoformat()
    write_audit_log(
        db,
        action="FEATURE_FLAG_UPDATED",
        entity_type="FEATURE_FLAG",
        entity_id=flag_key,
        actor_user_id=user.id,
        actor_role=user.role,
        before={"value": old_val},
        after={"value": payload.value},
        request_id=getattr(request.state, "request_id", None),
    )
    db.commit()
    return {"key": flag.key, "value": flag.value, "changed_by": flag.changed_by}


# ── Secure Attachment Upload + Pluggable Malware Scanner Gate ───────────────


@router.post("/makkal/attachments")
async def upload_attachment(
    owner_type: str = Form(default="DEMAND"),
    owner_id: str = Form(...),
    file: UploadFile = File(...),
    user: User = Depends(require_roles(CITIZEN_WRITE_ROLES)),
    db: Session = Depends(get_db),
):
    if file.content_type not in ALLOWED_UPLOAD_MIMES:
        raise HTTPException(
            status_code=400,
            detail={
                "code": "INVALID_MIME_TYPE",
                "message_en": f"File type '{file.content_type}' not allowed. Use PDF, JPG, or PNG.",
            },
        )
    content = await file.read()
    if len(content) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=413,
            detail={
                "code": "FILE_TOO_LARGE",
                "message_en": f"File exceeds max allowed size ({settings.max_upload_bytes // (1024*1024)} MB).",
            },
        )
    sha256 = hashlib.sha256(content).hexdigest()
    att = Attachment(
        id=f"ATT-{uuid.uuid4().hex[:8].upper()}",
        owner_type=owner_type,
        owner_id=owner_id,
        file_name=file.filename or "upload.bin",
        mime_type=file.content_type,
        size_bytes=len(content),
        storage_path=f"quarantine/{sha256[:16]}_{file.filename or 'file'}",
        sha256_checksum=sha256,
        scan_status="QUARANTINED",  # Pluggable MalwareScanner stub defaults to QUARANTINED
        uploaded_by=user.id,
    )
    db.add(att)
    write_audit_log(
        db,
        action="ATTACHMENT_UPLOADED",
        entity_type="ATTACHMENT",
        entity_id=att.id,
        actor_user_id=user.id,
        actor_role=user.role,
        after={"mime_type": att.mime_type, "size_bytes": att.size_bytes, "scan_status": att.scan_status},
    )
    db.commit()
    return {
        "id": att.id,
        "file_name": att.file_name,
        "size_bytes": att.size_bytes,
        "sha256_checksum": att.sha256_checksum,
        "scan_status": att.scan_status,
    }


# ── DPDP Act 2023 Data Principal Rights & CERT-In 6h Breach Register ────────


@router.post("/privacy/requests")
def create_dpdp_request(
    payload: DPDPRequestCreate,
    request: Request,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    due = (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
    req = DataPrincipalRequest(
        id=f"DPDP-{uuid.uuid4().hex[:8].upper()}",
        user_id=user.id,
        request_type=payload.request_type,
        description=payload.description,
        due_date=due,
    )
    db.add(req)
    write_audit_log(
        db,
        action="DPDP_REQUEST_CREATED",
        entity_type="DATA_PRINCIPAL_REQUEST",
        entity_id=req.id,
        actor_user_id=user.id,
        actor_role=user.role,
        after={"request_type": req.request_type},
        request_id=getattr(request.state, "request_id", None),
    )
    db.commit()
    return {"id": req.id, "request_type": req.request_type, "status": req.status, "due_date": req.due_date}


@router.get("/privacy/requests")
def list_dpdp_requests(user: User = Depends(require_user), db: Session = Depends(get_db)):
    q = db.query(DataPrincipalRequest)
    if user.role not in {"SUPER_ADMIN", "EXECUTIVE_VIEWER"}:
        q = q.filter(DataPrincipalRequest.user_id == user.id)
    rows = q.order_by(DataPrincipalRequest.created_at.desc()).all()
    return [
        {
            "id": r.id,
            "user_id": r.user_id,
            "request_type": r.request_type,
            "description": r.description,
            "status": r.status,
            "due_date": r.due_date,
            "resolution_note": r.resolution_note,
            "created_at": r.created_at,
        }
        for r in rows
    ]


@router.patch("/admin/privacy/requests/{req_id}")
def resolve_dpdp_request(
    req_id: str,
    payload: DPDPRequestResolve,
    user: User = Depends(require_roles({"SUPER_ADMIN", "EXECUTIVE_VIEWER"})),
    db: Session = Depends(get_db),
):
    r = db.get(DataPrincipalRequest, req_id)
    if not r:
        raise HTTPException(status_code=404, detail="DPDP request not found")
    r.status = payload.status
    r.resolution_note = payload.resolution_note
    write_audit_log(
        db,
        action="DPDP_REQUEST_UPDATED",
        entity_type="DATA_PRINCIPAL_REQUEST",
        entity_id=r.id,
        actor_user_id=user.id,
        actor_role=user.role,
        after={"status": r.status},
    )
    db.commit()
    return {"id": r.id, "status": r.status, "resolution_note": r.resolution_note}


@router.post("/admin/breaches")
def create_breach_incident(
    payload: BreachCreate,
    user: User = Depends(require_roles({"SUPER_ADMIN", "EXECUTIVE_VIEWER"})),
    db: Session = Depends(get_db),
):
    now = datetime.now(timezone.utc)
    due_6h = (now + timedelta(hours=6)).isoformat()  # CERT-In statutory 6-hour reporting window
    inc = BreachIncident(
        id=f"INC-{uuid.uuid4().hex[:8].upper()}",
        title=payload.title,
        severity=payload.severity,
        detected_at=now.isoformat(),
        cert_in_due_at=due_6h,
        summary=payload.summary,
    )
    db.add(inc)
    write_audit_log(
        db,
        action="BREACH_INCIDENT_LOGGED",
        entity_type="BREACH_INCIDENT",
        entity_id=inc.id,
        actor_user_id=user.id,
        actor_role=user.role,
        after={"severity": inc.severity, "cert_in_due_at": due_6h},
    )
    db.commit()
    return {
        "id": inc.id,
        "title": inc.title,
        "severity": inc.severity,
        "cert_in_due_at": inc.cert_in_due_at,
        "status": inc.status,
    }


@router.get("/admin/breaches")
def list_breach_incidents(
    user: User = Depends(require_roles({"SUPER_ADMIN", "EXECUTIVE_VIEWER"})),
    db: Session = Depends(get_db),
):
    rows = db.query(BreachIncident).order_by(BreachIncident.detected_at.desc()).all()
    return [
        {
            "id": r.id,
            "title": r.title,
            "severity": r.severity,
            "detected_at": r.detected_at,
            "cert_in_due_at": r.cert_in_due_at,
            "reported_at": r.reported_at,
            "status": r.status,
            "summary": r.summary,
        }
        for r in rows
    ]


# ── Read-Only Hash-Chained Audit Log Viewer ─────────────────────────────────


@router.get("/admin/audit-logs")
def list_audit_logs(
    action: str | None = Query(default=None),
    entity_type: str | None = Query(default=None),
    limit: int = Query(default=50, le=200),
    user: User = Depends(require_roles({"SUPER_ADMIN", "EXECUTIVE_VIEWER"})),
    db: Session = Depends(get_db),
):
    q = db.query(AuditLog)
    if action:
        q = q.filter(AuditLog.action == action)
    if entity_type:
        q = q.filter(AuditLog.entity_type == entity_type)
    rows = q.order_by(AuditLog.created_at.desc()).limit(limit).all()
    return [
        {
            "id": r.id,
            "actor_user_id": r.actor_user_id,
            "actor_role": r.actor_role,
            "action": r.action,
            "entity_type": r.entity_type,
            "entity_id": r.entity_id,
            "before_json": r.before_json,
            "after_json": r.after_json,
            "prev_hash": r.prev_hash,
            "entry_hash": r.entry_hash,
            "created_at": r.created_at,
        }
        for r in rows
    ]
