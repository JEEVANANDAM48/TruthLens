from fastapi.testclient import TestClient

from app.main import app


def test_health_endpoint_reports_active_mvp_engines() -> None:
    client = TestClient(app)
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["service"] == "TruthLens API"
    assert data["engines_registered"] == 5
    assert data["engines_active"] == 2


def test_engines_manifest_lists_active_and_unavailable_capabilities() -> None:
    client = TestClient(app)
    resp = client.get("/api/v1/engines")
    assert resp.status_code == 200
    engines = resp.json()
    assert len(engines) == 5
    by_category = {item["category"]: item for item in engines}
    assert by_category["text"]["status"] == "active"
    assert by_category["url"]["status"] == "active"
    assert by_category["image"]["status"] == "unavailable"
    assert by_category["video"]["status"] == "unavailable"
    assert by_category["audio"]["status"] == "unavailable"
