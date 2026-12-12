from fastapi.testclient import TestClient

from app.main import app


def test_health_endpoint_reports_honest_phase1_status() -> None:
    client = TestClient(app)
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["service"] == "TruthLens API"
    assert data["engines_registered"] == 5
    assert data["engines_active"] == 0


def test_engines_manifest_lists_planned_capabilities() -> None:
    client = TestClient(app)
    resp = client.get("/api/v1/engines")
    assert resp.status_code == 200
    engines = resp.json()
    assert len(engines) == 5
    categories = {item["category"] for item in engines}
    assert categories == {"text", "url", "image", "video", "audio"}
    assert all(item["status"] == "planned" for item in engines)
