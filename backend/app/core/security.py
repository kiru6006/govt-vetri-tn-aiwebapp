import base64
import hashlib
import hmac
import json
import time
import uuid
from typing import Any

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db

OFFICIAL_ROLES = {
    "NODAL_OFFICER",
    "DEPT_ADMIN_DPMU",
    "CONTENT_ADMIN",
    "AI_MODERATOR",
    "DISTRICT_COLLECTOR",
    "EXECUTIVE_VIEWER",
    "LA_SECRETARIAT",
    "SUPER_ADMIN",
}

CITIZEN_WRITE_ROLES = {"CITIZEN_REGISTERED", "CITIZEN_VERIFIED"} | OFFICIAL_ROLES
VERIFIED_SIGN_ROLES = {"CITIZEN_VERIFIED", "SUPER_ADMIN", "NODAL_OFFICER", "DISTRICT_COLLECTOR", "EXECUTIVE_VIEWER"}


def hash_salted(value: str) -> str:
    return hashlib.sha256(f"{settings.kyc_salt}:{value.strip()}".encode("utf-8")).hexdigest()


def mask_mobile(mobile: str | None) -> str:
    if not mobile:
        return "XXXXXX0000"
    digits = "".join(c for c in mobile if c.isdigit())
    return f"XXXXXX{digits[-4:]}" if len(digits) >= 4 else "XXXXXX0000"


def mask_phone_by_role(phone: str | None, role: str) -> str | None:
    if not phone:
        return None
    if role in {"EXECUTIVE_VIEWER", "SUPER_ADMIN", "DISTRICT_COLLECTOR"}:
        return phone
    if role in OFFICIAL_ROLES:
        return f"{phone[:4]}****{phone[-2:]}" if len(phone) >= 6 else "****"
    return "044-2567-1100 (Public Desk)"


def create_access_token(payload: dict[str, Any]) -> str:
    body = {
        **payload,
        "iat": int(time.time()),
        "exp": int(time.time()) + settings.token_ttl_hours * 3600,
        "jti": str(uuid.uuid4()),
    }
    raw = base64.urlsafe_b64encode(json.dumps(body, separators=(",", ":")).encode("utf-8")).decode("utf-8")
    sig = hmac.new(settings.jwt_secret.encode("utf-8"), raw.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"{raw}.{sig}"


def decode_access_token(token: str) -> dict[str, Any]:
    try:
        raw, sig = token.split(".", 1)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token format") from exc
    expected = hmac.new(settings.jwt_secret.encode("utf-8"), raw.encode("utf-8"), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token signature")
    data = json.loads(base64.urlsafe_b64decode(raw.encode("utf-8")).decode("utf-8"))
    if data.get("exp", 0) < int(time.time()):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expired")
    return data


def get_optional_user(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    from app.models.entities import User

    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.removeprefix("Bearer ").strip()
    if not token:
        return None
    claims = decode_access_token(token)
    user = db.get(User, claims.get("sub"))
    return user


def require_user(user=Depends(get_optional_user)):
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "code": "AUTH_REQUIRED",
                "message_en": "Authentication required for this action (Anti-Anonymity Policy).",
                "message_ta": "இந்த செயலுக்கு உள்நுழைவு அவசியம் (அடையாள சரிபார்ப்பு கொள்கை).",
            },
        )
    return user


def require_roles(allowed: set[str]):
    def _checker(user=Depends(require_user)):
        if user.role not in allowed and user.role != "SUPER_ADMIN":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "code": "FORBIDDEN_ROLE",
                    "message_en": f"Role '{user.role}' is not authorized for this action.",
                    "message_ta": f"'{user.role}' பங்கிற்கு இந்த செயலுக்கு அனுமதி இல்லை.",
                },
            )
        return user

    return _checker
