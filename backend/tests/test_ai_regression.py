from fastapi.testclient import TestClient

from app.ai.engine import (
    PROHIBITED_AUDIT_WORDS,
    detect_language,
    enforce_neutral_language,
    moderate_content,
)
from app.main import app


def _switch(client: TestClient, role: str) -> dict[str, str]:
    res = client.post("/api/v1/auth/demo-switch", json={"role": role})
    assert res.status_code == 200
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_bilingual_language_and_pii_masking():
    assert detect_language("மதுரை குடிநீர் திட்டம்") == "ta"
    assert detect_language("enga oorla thanni varala udane pannunga") == "tanglish"
    assert detect_language("Road widening delayed in Coimbatore") == "en"

    res = moderate_content("My Aadhaar 1234 5678 9012 water tap not working.")
    assert res["decision"] == "AUTO_APPROVED"
    assert res["pii_masked"] is True
    assert "[REDACTED-ID]" in res["cleaned_text"]
    assert "1234 5678 9012" not in res["cleaned_text"]


def test_art19_criticism_whitelist_vs_harm():
    # Harsh Tamil & English civic criticism MUST PASS
    for valid_text in [
        "This highway contractor is very slow and funds are wasted without quality.",
        "இந்த திட்டம் மிகவும் தாமதமாகிறது, உடனே கள ஆய்வு செய்யுங்கள்.",
        "enga oorla road romba mosama irukku, udane sari pannunga",
    ]:
        r = moderate_content(valid_text)
        assert r["decision"] == "AUTO_APPROVED", f"Falsely blocked civic speech: {valid_text}"

    # Explicit threats / Tamil obscenity MUST REJECT
    for harm_text in [
        "We will kill you tomorrow if not fixed",
        "கொலை செய்வேன்",
    ]:
        r = moderate_content(harm_text)
        assert r["decision"] == "AUTO_REJECTED"
        assert r["reason_code"] in {"VIOLENT_THREAT", "EXPLICIT_OBSCENITY", "HATE_SPEECH"}


def test_neutral_audit_language_enforced():
    raw = "This corrupt contractor ran a scam and fraud on the water project."
    cleaned = enforce_neutral_language(raw)
    for bad in PROHIBITED_AUDIT_WORDS:
        assert bad not in cleaned.lower()


def test_active_only_go_rag_and_voice_normalizer():
    with TestClient(app) as client:
        headers = _switch(client, "CITIZEN_VERIFIED")
        norm = client.post(
            "/api/v1/ai/normalize-voice",
            headers=headers,
            json={"transcript": "enga oorla kudineer thanni varala sellur tank open pannunga", "district_id": "TN-MDU"},
        )
        assert norm.status_code == 200
        assert norm.json()["suggested_category"] == "Drinking Water"
        assert norm.json()["suggested_project_id"] == "VTN-PRJ-2026-001"

        # Copilot RAG must ONLY cite ACTIVE G.O.s (never Superseded GO-19-2021)
        chat = client.post(
            "/api/v1/ai/copilot/chat",
            headers=headers,
            json={"message": "drinking water OHT norms", "language": "en", "current_route": "/"},
        )
        assert chat.status_code == 200
        assert chat.json()["provider_used"] in {"deterministic", "gemini"}
        cited_ids = [c["go_id"] for c in chat.json()["citations"]]
        assert "GO-19-2021" not in cited_ids

        # All 38 Tamil Nadu districts seeded
        dists = client.get("/api/v1/vetri/districts")
        assert dists.status_code == 200
        assert len(dists.json()) == 38


def test_dpmu_csv_bulk_upload_and_status_notification():
    with TestClient(app) as client:
        headers = _switch(client, "DEPT_ADMIN_DPMU")
        csv_bytes = (
            b"department_id,district_id,title_en,title_ta,sanctioned_amount_inr,status\n"
            b"DEPT-MAWS,TN-SLM,Salem Overhead Tank Phase 3,Salem OHT 3,120000000,ONGOING\n"
        )
        r = client.post(
            "/api/v1/cms/projects/bulk-csv",
            headers=headers,
            files={"file": ("projects.csv", csv_bytes, "text/csv")},
        )
        assert r.status_code == 200
        assert r.json()["created"] == 1

        # Updating project status notifies linked citizen authors
        upd = client.patch(
            "/api/v1/cms/projects/VTN-PRJ-2026-001/status",
            headers=headers,
            json={"status": "COMPLETED", "physical_progress_pct": 100.0},
        )
        assert upd.status_code == 200
        assert upd.json()["citizens_notified"] >= 1
