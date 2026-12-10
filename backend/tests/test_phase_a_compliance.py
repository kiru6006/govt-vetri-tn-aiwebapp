import pytest
from fastapi.testclient import TestClient

from app.core.audit import check_production_safety
from app.core.config import settings
from app.main import app


def _switch(client: TestClient, role: str) -> dict[str, str]:
    res = client.post("/api/v1/auth/demo-switch", json={"role": role})
    assert res.status_code == 200
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_production_startup_guard_blocks_unsafe_flags():
    orig_env = settings.app_env
    orig_demo = settings.allow_demo_role_switch
    try:
        settings.app_env = "production"
        settings.allow_demo_role_switch = True
        with pytest.raises(RuntimeError, match="ALLOW_DEMO_ROLE_SWITCH"):
            check_production_safety()
    finally:
        settings.app_env = orig_env
        settings.allow_demo_role_switch = orig_demo


def test_feature_flags_rbac_and_hash_chained_audit():
    with TestClient(app) as client:
        # Citizen cannot update feature flags
        cit = _switch(client, "CITIZEN_VERIFIED")
        r_forbid = client.put("/api/v1/admin/feature-flags/EMAIL_ENABLED", headers=cit, json={"value": True})
        assert r_forbid.status_code == 403

        # Super Admin can toggle flag & emits hash-chained audit log
        adm = _switch(client, "SUPER_ADMIN")
        r_ok = client.put("/api/v1/admin/feature-flags/EMAIL_ENABLED", headers=adm, json={"value": True})
        assert r_ok.status_code == 200
        assert r_ok.json()["value"] is True

        logs = client.get("/api/v1/admin/audit-logs?action=FEATURE_FLAG_UPDATED", headers=adm)
        assert logs.status_code == 200
        assert len(logs.json()) >= 1
        assert logs.json()[0]["entry_hash"] is not None


def test_secure_attachment_upload_and_malware_quarantine():
    with TestClient(app) as client:
        cit = _switch(client, "CITIZEN_VERIFIED")
        # Disallowed MIME rejected
        r_bad = client.post(
            "/api/v1/makkal/attachments",
            headers=cit,
            data={"owner_type": "DEMAND", "owner_id": "DEM-001"},
            files={"file": ("malware.exe", b"MZ...", "application/x-msdownload")},
        )
        assert r_bad.status_code == 400

        # Valid PDF accepted into QUARANTINED state
        r_ok = client.post(
            "/api/v1/makkal/attachments",
            headers=cit,
            data={"owner_type": "DEMAND", "owner_id": "DEM-001"},
            files={"file": ("proof.pdf", b"%PDF-1.4 sample evidence", "application/pdf")},
        )
        assert r_ok.status_code == 200
        assert r_ok.json()["scan_status"] == "QUARANTINED"


def test_dpdp_requests_cert_in_breach_and_non_aadhaar_verify():
    with TestClient(app) as client:
        reg = _switch(client, "CITIZEN_REGISTERED")
        # Non-Aadhaar verification upgrades citizen to CITIZEN_VERIFIED
        v = client.post(
            "/api/v1/auth/verify-non-aadhaar",
            headers=reg,
            json={"id_type": "VOTER_ID", "id_number_last4": "4512"},
        )
        assert v.status_code == 200
        assert v.json()["role"] == "CITIZEN_VERIFIED"

        # DPDP request
        dpdp = client.post(
            "/api/v1/privacy/requests",
            headers=reg,
            json={"request_type": "ACCESS", "description": "Please provide my stored personal data summary."},
        )
        assert dpdp.status_code == 200
        assert dpdp.json()["status"] == "OPEN"

        # CERT-In 6-hour breach register (admin)
        adm = _switch(client, "SUPER_ADMIN")
        br = client.post(
            "/api/v1/admin/breaches",
            headers=adm,
            json={"title": "Test Unauthorized Scraping Alert", "severity": "MEDIUM", "summary": "Rate limiter tripped on public search endpoint."},
        )
        assert br.status_code == 200
        assert br.json()["cert_in_due_at"] is not None


def test_invalid_submission_state_transition_blocked():
    with TestClient(app) as client:
        adm = _switch(client, "SUPER_ADMIN")
        # DEM-004 is ASSIGNED -> jumping directly to REOPENED is invalid (409)
        bad = client.patch(
            "/api/v1/workflow/demands/DEM-004/status",
            headers=adm,
            json={"to_status": "REOPENED", "remarks": "Invalid jump test"},
        )
        assert bad.status_code == 409
        assert bad.json()["detail"]["code"] == "INVALID_STATE_TRANSITION"
