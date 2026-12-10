import json
import uuid
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.security import (
    OFFICIAL_ROLES,
    create_access_token,
    get_optional_user,
    hash_salted,
    mask_mobile,
    require_roles,
    require_user,
)
from app.models.entities import AuditLog, ConsentLog, Department, District, Person, Position, PositionAssignment, User
from app.schemas.dto import DemoRoleSwitchRequest, EKYCVerifyRequest, OTPRequest, OTPVerifyRequest, PIIRevealRequest

router = APIRouter(prefix="/auth", tags=["Auth & Identity"])

DEMO_ROLE_MAP = {
    "CITIZEN_VERIFIED": "USR-CIT-VER",
    "CITIZEN_REGISTERED": "USR-CIT-REG",
    "NODAL_OFFICER": "USR-NODAL",
    "DEPT_ADMIN_DPMU": "USR-DPMU",
    "CONTENT_ADMIN": "USR-DPMU",
    "AI_MODERATOR": "USR-MOD",
    "DISTRICT_COLLECTOR": "USR-COLL",
    "EXECUTIVE_VIEWER": "USR-EXEC",
    "LA_SECRETARIAT": "USR-LA",
    "SUPER_ADMIN": "USR-ADMIN",
}


def _serialize_user(db: Session, user: User) -> dict:
    pos = db.get(Position, user.position_id) if user.position_id else None
    dept = db.get(Department, user.department_id) if user.department_id else None
    dist = db.get(District, user.district_id) if user.district_id else None
    return {
        "id": user.id,
        "full_name": user.full_name,
        "display_alias": user.display_alias,
        "mobile_masked": user.mobile_masked,
        "auth_provider": user.auth_provider,
        "is_kyc_verified": bool(user.kyc_verified_hash),
        "role": user.role,
        "is_official": user.role in OFFICIAL_ROLES,
        "district_id": user.district_id,
        "district_name_en": dist.name_en if dist else None,
        "department_id": user.department_id,
        "department_name_en": dept.name_en if dept else None,
        "position_id": user.position_id,
        "position_title_en": pos.title_en if pos else None,
        "preferred_lang": user.preferred_lang,
    }


@router.post("/otp/request")
def request_otp(payload: OTPRequest):
    return {
        "status": "OTP_SENT",
        "mobile_masked": mask_mobile(payload.mobile),
        "dev_hint_otp": "123456",
        "message_en": "OTP sent to your registered mobile number (Dev demo OTP: 123456).",
        "message_ta": "உங்கள் பதிவுசெய்யப்பட்ட மொபைல் எண்ணிற்கு OTP அனுப்பப்பட்டுள்ளது (டெமோ OTP: 123456).",
    }


@router.post("/otp/verify")
def verify_otp(payload: OTPVerifyRequest, db: Session = Depends(get_db)):
    if not payload.consent_granted:
        raise HTTPException(status_code=400, detail="DPDP Act 2023 consent is required to create an account.")
    if payload.otp not in {"123456", "000000"}:
        raise HTTPException(status_code=400, detail="Invalid OTP. Use 123456 in dev mode.")

    m_hash = hash_salted(payload.mobile)
    user = db.query(User).filter(User.mobile_hash == m_hash).first()
    if not user:
        user = User(
            id=f"USR-{uuid.uuid4().hex[:8].upper()}",
            full_name=payload.full_name,
            display_alias=f"Citizen #{uuid.uuid4().hex[:4].upper()}",
            mobile_masked=mask_mobile(payload.mobile),
            mobile_hash=m_hash,
            auth_provider="MOBILE_OTP",
            role="CITIZEN_REGISTERED",
            district_id=payload.district_id,
        )
        db.add(user)
        db.flush()

    db.add(
        ConsentLog(
            id=f"CON-{uuid.uuid4().hex[:8].upper()}",
            user_id=user.id,
            purpose="ACCOUNT_OTP_LOGIN",
            granted=True,
        )
    )
    db.commit()
    token = create_access_token({"sub": user.id, "role": user.role})
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(db, user)}


@router.post("/ekyc/verify")
def verify_ekyc(payload: EKYCVerifyRequest, user: User = Depends(require_user), db: Session = Depends(get_db)):
    # Tokenized verification — never store raw Aadhaar/VID
    token_hash = hash_salted(f"{payload.provider}:{user.id}:{payload.aadhaar_last4_or_vid}")
    user.kyc_verified_hash = token_hash
    user.auth_provider = payload.provider
    if user.role == "CITIZEN_REGISTERED":
        user.role = "CITIZEN_VERIFIED"
    db.add(
        ConsentLog(
            id=f"CON-{uuid.uuid4().hex[:8].upper()}",
            user_id=user.id,
            purpose="AADHAAR_EKYC_TOKENIZED",
            granted=True,
        )
    )
    db.commit()
    token = create_access_token({"sub": user.id, "role": user.role})
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(db, user)}


@router.post("/demo-switch")
def demo_role_switch(payload: DemoRoleSwitchRequest, request: Request, db: Session = Depends(get_db)):
    if not settings.allow_demo_role_switch:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Demo role switcher disabled.")
    if payload.role == "ANONYMOUS":
        return {"access_token": None, "user": None, "role": "ANONYMOUS"}
    uid = DEMO_ROLE_MAP.get(payload.role)
    if not uid:
        raise HTTPException(status_code=400, detail=f"Unknown role: {payload.role}")
    user = db.get(User, uid)
    if not user:
        raise HTTPException(status_code=404, detail="Demo user not seeded.")
    db.add(
        AuditLog(
            id=f"AUD-{uuid.uuid4().hex[:8].upper()}",
            actor_user_id=user.id,
            actor_role=user.role,
            action="DEMO_ROLE_SWITCH",
            entity_type="USER",
            entity_id=user.id,
            request_id=getattr(request.state, "request_id", None),
        )
    )
    db.commit()
    token = create_access_token({"sub": user.id, "role": user.role})
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(db, user)}


@router.get("/me")
def get_me(user: User | None = Depends(get_optional_user), db: Session = Depends(get_db)):
    if not user:
        return {"authenticated": False, "role": "ANONYMOUS", "user": None}
    return {"authenticated": True, "role": user.role, "user": _serialize_user(db, user)}


@router.post("/pii/reveal")
def reveal_pii(
    payload: PIIRevealRequest,
    request: Request,
    user: User = Depends(require_roles(OFFICIAL_ROLES)),
    db: Session = Depends(get_db),
):
    revealed = {}
    if payload.entity_type == "POSITION":
        pos = db.get(Position, payload.entity_id)
        if not pos:
            raise HTTPException(status_code=404, detail="Position not found")
        asg = db.query(PositionAssignment).filter(PositionAssignment.position_id == pos.id, PositionAssignment.end_date.is_(None)).first()
        person = db.get(Person, asg.person_id) if asg else None
        revealed = {
            "position": pos.title_en,
            "incumbent": person.full_name_en if person else "VACANT",
            "office_phone": pos.office_phone,
            "camp_office_phone": pos.camp_office_phone,
            "cug_mobile": person.cug_mobile if person else None,
            "official_email": person.official_email if person else pos.office_email,
        }
    else:
        raise HTTPException(status_code=400, detail="Unsupported entity_type for PII reveal.")

    db.add(
        AuditLog(
            id=f"AUD-{uuid.uuid4().hex[:8].upper()}",
            actor_user_id=user.id,
            actor_role=user.role,
            action="PII_REVEAL",
            entity_type=payload.entity_type,
            entity_id=payload.entity_id,
            after_json=json.dumps({"reason": payload.reason}),
            request_id=getattr(request.state, "request_id", None),
        )
    )
    db.commit()
    return {"audited": True, "revealed": revealed}
