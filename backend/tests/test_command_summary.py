from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def _token_for(role: str) -> str:
    res = client.post("/api/v1/auth/demo-switch", json={"role": role})
    assert res.status_code == 200
    return res.json()["access_token"]


def test_command_summary_reconciles_totals_and_marks_unavailable_categories():
    token = _token_for("EXECUTIVE_VIEWER")
    res = client.get("/api/v1/cockpit/command-summary", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    body = res.json()

    assert body["is_demo"] is True
    assert body["data_classification"] == "SYNTHETIC_DEMO"

    st = body["statewide_status"]
    assert st["total"] == st["critical"] + st["warning"] + st["on_track"] + st["completed"]
    assert st["total"] > 0

    avail = [c for c in body["categories"] if c["has_data"]]
    unavail = [c for c in body["categories"] if not c["has_data"]]
    assert len(avail) == st["categories_connected"]
    assert len(unavail) == st["categories_unavailable"]
    assert len(unavail) >= 6

    # Every connected category must reconcile internally and sum to statewide total
    for c in avail:
        assert c["total"] == c["critical"] + c["warning"] + c["on_track"] + c["completed"]
    assert sum(c["total"] for c in avail) == st["total"]

    # Unavailable categories must NEVER show 0 or NORMAL
    for c in unavail:
        assert c["status"] == "UNAVAILABLE"
        assert c["total"] is None
        assert c["unavailable_reason"]


def test_category_detail_drilldown_and_unavailable_explanation():
    token = _token_for("EXECUTIVE_VIEWER")

    res_pg = client.get("/api/v1/cockpit/category/public_grievances", headers={"Authorization": f"Bearer {token}"})
    assert res_pg.status_code == 200
    pg = res_pg.json()
    assert pg["category"]["total"] == len(pg["records"])

    res_unavail = client.get("/api/v1/cockpit/category/govt_litigation", headers={"Authorization": f"Bearer {token}"})
    assert res_unavail.status_code == 200
    lit = res_unavail.json()
    assert lit["category"]["has_data"] is False
    assert lit["category"]["status"] == "UNAVAILABLE"
    assert lit["records"] == []


def test_command_summary_enforces_rbac_and_scope_isolation():
    cit_token = _token_for("CITIZEN_VERIFIED")
    r_cit = client.get("/api/v1/cockpit/command-summary", headers={"Authorization": f"Bearer {cit_token}"})
    assert r_cit.status_code == 403

    # District Collector (Madurai) sees only Madurai records
    coll_token = _token_for("DISTRICT_COLLECTOR")
    r_coll = client.get("/api/v1/cockpit/category/public_grievances", headers={"Authorization": f"Bearer {coll_token}"})
    assert r_coll.status_code == 200
    for rec in r_coll.json()["records"]:
        assert rec["district"] == "Madurai"

    # Nodal Officer (DEPT-MAWS) cannot open DEPT-HWY category
    nodal_token = _token_for("NODAL_OFFICER")
    r_nodal_hwy = client.get("/api/v1/cockpit/category/highways_infra", headers={"Authorization": f"Bearer {nodal_token}"})
    assert r_nodal_hwy.status_code == 404
