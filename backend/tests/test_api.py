from fastapi.testclient import TestClient
from app.main import app


def _switch(client: TestClient, role: str) -> dict[str, str]:
    res = client.post("/api/v1/auth/demo-switch", json={"role": role})
    assert res.status_code == 200
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"} if token else {}


def test_health_and_home():
    with TestClient(app) as client:
        r = client.get("/health")
        assert r.status_code == 200
        home = client.get("/api/v1/vetri/home")
        assert home.status_code == 200
        assert home.json()["counts"]["projects"] >= 5


def test_auto_archive_readonly_guard():
    with TestClient(app) as client:
        headers = _switch(client, "CITIZEN_VERIFIED")
        r = client.post(
            "/api/v1/vetri/projects/VTN-PRJ-2024-099/feedback",
            headers=headers,
            json={"stance": "SUPPORT", "rating_overall": 4, "body": "Good road completed in 2024."},
        )
        assert r.status_code == 409
        assert r.json()["detail"]["code"] == "ARCHIVED_READ_ONLY"


def test_art19_moderation_guardrail():
    with TestClient(app) as client:
        headers = _switch(client, "CITIZEN_VERIFIED")
        # Harsh policy criticism must PASS
        r_ok = client.post(
            "/api/v1/makkal/demands",
            headers=headers,
            json={
                "title": "Road widening project severely delayed by 2 years",
                "body": "Poor planning and slow execution have hurt daily commuters. Publish real schedule.",
                "desired_outcome": "Publish weekly milestone tracker and finish drain work.",
                "district_id": "TN-MDU",
                "linked_project_id": "VTN-PRJ-2026-001",
                "consent_granted": True,
            },
        )
        assert r_ok.status_code == 200
        body = r_ok.json()
        assert body["moderation"]["decision"] == "AUTO_APPROVED"
        # Inherited department from linked project VTN-PRJ-2026-001 (DEPT-MAWS)
        assert body["demand"]["department_id"] == "DEPT-MAWS"

        # Violent threat must be AUTO_REJECTED
        r_bad = client.post(
            "/api/v1/makkal/demands",
            headers=headers,
            json={
                "title": "Threat test",
                "body": "We will bomb the office tomorrow if this is not done.",
                "desired_outcome": "Immediate action",
                "district_id": "TN-MDU",
                "consent_granted": True,
            },
        )
        assert r_bad.status_code == 200
        assert r_bad.json()["moderation"]["decision"] == "AUTO_REJECTED"
        assert r_bad.json()["moderation"]["reason_code"] == "VIOLENT_THREAT"


def test_signature_10k_and_5l_escalation_and_dedup():
    with TestClient(app) as client:
        headers = _switch(client, "CITIZEN_VERIFIED")
        # DEM-001 starts at 9,999 -> crosses 10,000 Tier-1!
        r1 = client.post("/api/v1/makkal/demands/DEM-001/sign", headers=headers)
        assert r1.status_code == 200
        assert r1.json()["signature_count"] >= 10000
        assert r1.json()["escalation_tier"] == "TIER_1_10K_GOVT"

        # Duplicate sign blocked by UNIQUE(demand_id, user_id)
        r_dup = client.post("/api/v1/makkal/demands/DEM-001/sign", headers=headers)
        assert r_dup.status_code == 409

        # DEM-003 starts at 499,999 -> crosses 5,00,000 Tier-2 Assembly!
        r2 = client.post("/api/v1/makkal/demands/DEM-003/sign", headers=headers)
        assert r2.status_code == 200
        assert r2.json()["escalation_tier"] == "TIER_2_5L_ASSEMBLY"


def test_cockpit_gap_highlighter_dossier_and_atr():
    with TestClient(app) as client:
        headers = _switch(client, "EXECUTIVE_VIEWER")
        q = client.get("/api/v1/cockpit/attention-queue?preset=all_critical", headers=headers)
        assert q.status_code == 200
        items = q.json()["items"]
        assert len(items) >= 3
        assert all(i["priority_score"] >= 65 for i in items)

        dossier = client.get("/api/v1/cockpit/dossier/PROJECT/VTN-PRJ-2026-001", headers=headers)
        assert dossier.status_code == 200
        d_json = dossier.json()
        assert d_json["q4_accountability"]["primary_contact"] is not None
        assert len(d_json["q5_ai_solutions"]["active_go_citations"]) >= 1

        # AI ATR draft + publish
        draft = client.post("/api/v1/ai/draft-atr/DEM-002", headers=headers)
        assert draft.status_code == 200
        assert draft.json()["ai_generated"] is True

        # Cannot close DEM-004 without ATR
        bad_close = client.patch(
            "/api/v1/workflow/demands/DEM-004/status",
            headers=headers,
            json={"to_status": "CLOSED"},
        )
        assert bad_close.status_code == 400
