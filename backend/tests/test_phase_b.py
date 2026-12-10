from fastapi.testclient import TestClient
from app.main import app


def _switch(client: TestClient, role: str) -> dict[str, str]:
    res = client.post("/api/v1/auth/demo-switch", json={"role": role})
    assert res.status_code == 200
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_executive_analytics_scoping_and_audited_csv_export():
    with TestClient(app) as client:
        coll = _switch(client, "DISTRICT_COLLECTOR")
        r = client.get("/api/v1/analytics/executive", headers=coll)
        assert r.status_code == 200
        body = r.json()
        assert body["scope_district_id"] == "TN-MDU"
        assert body["sla_confirmed"] is False
        assert "Q-003" in body["sla_note"]

        # Export CSV writes EXPORT_EXECUTED audit log
        exp = client.get("/api/v1/analytics/export?scope=demands", headers=coll)
        assert exp.status_code == 200
        assert "tracking_id" in exp.text

        adm = _switch(client, "SUPER_ADMIN")
        logs = client.get("/api/v1/admin/audit-logs?action=EXPORT_EXECUTED", headers=adm)
        assert logs.status_code == 200
        assert len(logs.json()) >= 1


def test_cms_bilingual_publish_gate_and_rollback():
    with TestClient(app) as client:
        dpmu = _switch(client, "DEPT_ADMIN_DPMU")
        # Publish without Tamil blocked (422)
        bad = client.post(
            "/api/v1/cms/pages",
            headers=dpmu,
            json={"slug": "test-charter", "title_en": "Charter", "title_ta": "", "body_en": "English text only.", "body_ta": "", "workflow_status": "PUBLISHED"},
        )
        assert bad.status_code == 422
        assert bad.json()["detail"]["code"] == "BILINGUAL_REQUIRED"

        # Publish with both EN & TA succeeds + rollback works
        ok = client.post(
            "/api/v1/cms/pages",
            headers=dpmu,
            json={"slug": "test-charter", "title_en": "Charter", "title_ta": "சாசனம்", "body_en": "English v1", "body_ta": "தமிழ் v1", "workflow_status": "PUBLISHED"},
        )
        assert ok.status_code == 200
        pid = ok.json()["id"]
        rb = client.post(f"/api/v1/cms/pages/{pid}/rollback/1", headers=dpmu)
        assert rb.status_code == 200
        assert rb.json()["restored_from_version"] == 1


def test_citizen_dashboard_services_sla_honesty_and_assembly_flag_gate():
    with TestClient(app) as client:
        cit = _switch(client, "CITIZEN_VERIFIED")
        dash = client.get("/api/v1/makkal/me/dashboard", headers=cit)
        assert dash.status_code == 200
        assert dash.json()["is_kyc_verified"] is True

        srvs = client.get("/api/v1/vetri/services")
        assert srvs.status_code == 200
        assert all("Q-003" in s["sla_label"] for s in srvs.json())

        # Assembly export blocked when feature flag is OFF
        la = _switch(client, "LA_SECRETARIAT")
        exp_blocked = client.get("/api/v1/workflow/assembly/DEM-003/export", headers=la)
        assert exp_blocked.status_code == 403
        assert exp_blocked.json()["detail"]["code"] == "FEATURE_FLAG_DISABLED"
