import hashlib
import json
import uuid
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.entities import AuditLog, FeatureFlag


def check_production_safety() -> None:
    """Fail fast on startup if production env has unsafe demo/dev toggles enabled."""
    if settings.app_env.lower() == "production":
        if settings.allow_demo_role_switch:
            raise RuntimeError("FATAL: ALLOW_DEMO_ROLE_SWITCH must be False in production.")
        if settings.allow_dev_fixed_otp:
            raise RuntimeError("FATAL: ALLOW_DEV_FIXED_OTP must be False in production.")
        if settings.jwt_secret == "vetri-tn-local-dev-secret-change-in-prod":
            raise RuntimeError("FATAL: Default JWT_SECRET cannot be used in production.")


def write_audit_log(
    db: Session,
    *,
    action: str,
    entity_type: str,
    entity_id: str,
    actor_user_id: str | None = None,
    actor_role: str | None = None,
    before: dict | None = None,
    after: dict | None = None,
    request_id: str | None = None,
) -> AuditLog:
    """Append-only hash-chained AuditLog entry."""
    last = db.query(AuditLog).order_by(AuditLog.created_at.desc()).first()
    prev_hash = last.entry_hash if last and last.entry_hash else "GENESIS"
    before_json = json.dumps(before, sort_keys=True) if before is not None else None
    after_json = json.dumps(after, sort_keys=True) if after is not None else None
    raw = f"{prev_hash}|{action}|{entity_type}|{entity_id}|{actor_user_id}|{after_json}"
    entry_hash = hashlib.sha256(raw.encode("utf-8")).hexdigest()
    row = AuditLog(
        id=f"AUD-{uuid.uuid4().hex[:8].upper()}",
        actor_user_id=actor_user_id,
        actor_role=actor_role,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        before_json=before_json,
        after_json=after_json,
        request_id=request_id,
        prev_hash=prev_hash,
        entry_hash=entry_hash,
    )
    db.add(row)
    return row


def is_flag_enabled(db: Session, key: str, default: bool = False) -> bool:
    flag = db.get(FeatureFlag, key)
    return bool(flag.value) if flag is not None else default
