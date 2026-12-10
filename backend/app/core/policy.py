"""Central role & capability policy loader + strict scope enforcement (Spec v3/v4)."""

import json
from pathlib import Path
from typing import Any
from fastapi import HTTPException, status

from app.core.config import settings

_POLICY_PATH = Path(__file__).resolve().parents[3] / "packages" / "policy" / "roles.json"
_POLICY_CACHE: dict[str, Any] | None = None


def load_policy() -> dict[str, Any]:
    global _POLICY_CACHE
    if _POLICY_CACHE is None:
        _POLICY_CACHE = json.loads(_POLICY_PATH.read_text(encoding="utf-8"))
    return _POLICY_CACHE


def get_role_spec(role: str) -> dict[str, Any]:
    roles = load_policy().get("roles", {})
    return roles.get(role, roles["ANONYMOUS"])


def has_capability(role: str, capability: str) -> bool:
    caps = get_role_spec(role).get("capabilities", [])
    return "*" in caps or capability in caps


def require_capability(user: Any, capability: str) -> None:
    role = user.role if user else "ANONYMOUS"
    if not has_capability(role, capability):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "CAPABILITY_DENIED",
                "message_en": f"Role '{role}' lacks required capability '{capability}'.",
                "message_ta": f"'{role}' பங்கிற்கு '{capability}' அனுமதி இல்லை.",
            },
        )


def enforce_district_scope(user: Any, requested_district_id: str | None) -> str | None:
    """Prevents DISTRICT_COLLECTOR from expanding scope via ?district_id= query param."""
    if user and user.role == "DISTRICT_COLLECTOR":
        if requested_district_id and user.district_id and requested_district_id != user.district_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "code": "SCOPE_VIOLATION_DISTRICT",
                    "message_en": f"Collector scope locked to district '{user.district_id}'; cross-district access denied.",
                },
            )
        return user.district_id
    return requested_district_id


def enforce_department_scope(user: Any, requested_department_id: str | None) -> str | None:
    """Prevents NODAL_OFFICER / DEPT_ADMIN_DPMU / CONTENT_ADMIN from expanding dept scope via query param."""
    if user and user.role in {"NODAL_OFFICER", "DEPT_ADMIN_DPMU", "CONTENT_ADMIN"}:
        if requested_department_id and user.department_id and requested_department_id != user.department_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "code": "SCOPE_VIOLATION_DEPARTMENT",
                    "message_en": f"Role '{user.role}' is scoped to department '{user.department_id}'; cross-department access denied.",
                },
            )
        return user.department_id
    return requested_department_id


def build_scope_envelope(user: Any, *, aggregate_only: bool = False, redacted_fields: list[str] | None = None) -> dict[str, Any]:
    role = user.role if user else "ANONYMOUS"
    spec = get_role_spec(role)
    return {
        "role": role,
        "scope_type": spec.get("scope_type", "PUBLIC"),
        "district_id": getattr(user, "district_id", None) if role == "DISTRICT_COLLECTOR" else None,
        "department_id": getattr(user, "department_id", None) if role in {"NODAL_OFFICER", "DEPT_ADMIN_DPMU", "CONTENT_ADMIN"} else None,
        "aggregate_only": aggregate_only or role == "EXECUTIVE_VIEWER",
        "redacted_fields": redacted_fields or (["citizen_mobile", "citizen_name"] if role == "EXECUTIVE_VIEWER" else []),
        "is_demo": settings.app_env != "production",
    }
