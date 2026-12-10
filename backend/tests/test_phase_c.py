from fastapi.testclient import TestClient
from app.main import app


def _switch(client: TestClient, role: str) -> dict[str, str]:
    res = client.post("/api/v1/auth/demo-switch", json={"role": role})
    assert res.status_code == 200
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_cross_dept_blocker_evidence_gated_closure():
    with TestClient(app) as client:
        adm = _switch(client, "EXECUTIVE_VIEWER")
        # Closing XDC-001 without closure_evidence_id returns 409
        bad = client.patch("/api/v1/workflow/cross-dept-cases/XDC-001/close", headers=adm, json={"closure_evidence_id": None})
        assert bad.status_code == 409
        assert bad.json()["detail"]["code"] == "EVIDENCE_REQUIRED"

        # Closing with verified evidence succeeds
        ok = client.patch("/api/v1/workflow/cross-dept-cases/XDC-001/close", headers=adm, json={"closure_evidence_id": "EVD-001"})
        assert ok.status_code == 200
        assert ok.json()["status"] == "CLOSED"


def test_decision_register_data_sources_field_verification_and_health():
    with TestClient(app) as client:
        adm = _switch(client, "EXECUTIVE_VIEWER")
        dec = client.post(
            "/api/v1/workflow/decisions",
            headers=adm,
            json={"meeting_ref": "CM-REVIEW-2026-12", "issue": "Avinashi drain clearance", "decision": "Complete TANGEDCO pole shift in 15 days"},
        )
        assert dec.status_code == 200

        ds = client.get("/api/v1/admin/data-sources", headers=adm)
        assert ds.status_code == 200
        assert len(ds.json()["sources"]) >= 3

        fv = client.post(
            "/api/v1/workflow/field-verifications",
            headers=adm,
            json={"entity_type": "PROJECT", "entity_id": "VTN-PRJ-2026-001", "geo_lat": 9.95, "geo_lng": 78.13, "notes": "Valve installed, pump test pending.", "recommendation": "MODIFY"},
        )
        assert fv.status_code == 200
        assert fv.json()["supervisor_status"] == "PENDING_REVIEW"

        health = client.get("/api/v1/vetri/projects/VTN-PRJ-2026-001/health-dimensions")
        assert health.status_code == 200
        assert len(health.json()["dimensions"]) == 8

        brief = client.get("/api/v1/analytics/executive-brief", headers=adm)
        assert brief.status_code == 200
        assert "decision-support" in brief.json()["disclaimer"]
