from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import app


def test_root_status_endpoint() -> None:
    client = TestClient(app)
    resp = client.get("/")
    assert resp.status_code == 200
    assert resp.json()["health"] == "/api/v1/health"


def test_cors_origins_strips_trailing_slashes() -> None:
    s = Settings(TRUTHLENS_CORS_ORIGINS="https://truthlens.vercel.app/, http://localhost:5173/")
    assert s.cors_origins == ["https://truthlens.vercel.app", "http://localhost:5173"]


def test_health_endpoint_reports_all_five_active_engines() -> None:
    client = TestClient(app)
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["service"] == "TruthLens API"
    assert data["engines_registered"] == 5
    assert data["engines_active"] == 5


def test_engines_manifest_lists_all_five_active_capabilities() -> None:
    client = TestClient(app)
    resp = client.get("/api/v1/engines")
    assert resp.status_code == 200
    engines = resp.json()
    assert len(engines) == 5
    by_category = {item["category"]: item for item in engines}
    assert set(by_category.keys()) == {"text", "url", "image", "video", "audio"}
    assert all(item["status"] == "active" for item in engines)
