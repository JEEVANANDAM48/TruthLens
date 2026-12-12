from datetime import UTC, datetime, timedelta

import jwt
import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.main import app


def _test_settings() -> Settings:
    return Settings(
        TRUTHLENS_ENV="test",
        SUPABASE_URL="https://example.supabase.co",
        SUPABASE_PUBLISHABLE_KEY="sb_publishable_test_key",
        SUPABASE_JWT_SECRET="test-only-hs256-signing-secret-32chars!!",
    )


def _make_token(secret: str, user_id: str = "11111111-1111-1111-1111-111111111111") -> str:
    payload = {
        "sub": user_id,
        "email": "analyst@example.com",
        "role": "authenticated",
        "aud": "authenticated",
        "exp": datetime.now(UTC) + timedelta(minutes=15),
    }
    return jwt.encode(payload, secret, algorithm="HS256")


def test_protected_endpoints_require_authentication() -> None:
    client = TestClient(app)
    assert client.get("/api/v1/history").status_code == 401
    assert (
        client.post("/api/v1/analyze/text", json={"content": "Verify your account now!"})
        .status_code
        == 401
    )
    assert client.get("/api/v1/profile").status_code == 401


def test_analyze_text_returns_real_scam_report_and_guards_work(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    import io

    from PIL import Image

    from app.engines import image_deepfake_engine

    async def fake_img_infer(self, raw_bytes: bytes):
        _ = (self, raw_bytes)
        return 0.18, 0.82, None

    monkeypatch.setattr(image_deepfake_engine.ImageDeepfakeEngine, "_run_inference", fake_img_infer)

    settings = _test_settings()
    app.dependency_overrides[get_settings] = lambda: settings
    try:
        client = TestClient(app)
        token = _make_token(settings.supabase_jwt_secret)
        headers = {"Authorization": f"Bearer {token}"}

        # Real scam text analysis returns 200 TrustReport with separated risk & confidence
        text_resp = client.post(
            "/api/v1/analyze/text",
            headers=headers,
            json={
                "content": (
                    "URGENT: Your bank account will be suspended within 2 hours. "
                    "Verify your OTP and password immediately at http://bit.ly/verify-now"
                )
            },
        )
        assert text_resp.status_code == 200
        report = text_resp.json()
        assert report["category"] == "text"
        assert report["risk_level"] in {"high", "critical"}
        assert report["overall_risk_score"] >= 55
        assert 0.0 < report["model_confidence"] <= 0.9
        assert len(report["evidence_items"]) >= 3
        assert len(report["recommended_actions"]) >= 1

        # Private URL blocked with 400 by SSRF guard
        ssrf_resp = client.post(
            "/api/v1/analyze/url",
            headers=headers,
            json={"url": "http://127.0.0.1/secret"},
        )
        assert ssrf_resp.status_code == 400

        # Public IP URL returns real structural analysis report
        url_resp = client.post(
            "/api/v1/analyze/url",
            headers=headers,
            json={"url": "http://93.184.216.34/login"},
        )
        assert url_resp.status_code == 200
        url_report = url_resp.json()
        assert url_report["category"] == "url"
        assert url_report["overall_risk_score"] >= 30

        # Spoofed PNG rejected with 400 by magic-byte validator
        bad_img = client.post(
            "/api/v1/analyze/image",
            headers=headers,
            files={"file": ("evil.png", b"MZ\x90\x00not-a-png", "image/png")},
        )
        assert bad_img.status_code == 400

        # Valid PNG runs image pipeline and returns 200 TrustReport
        buf = io.BytesIO()
        Image.new("RGB", (64, 64), color=(10, 80, 160)).save(buf, format="PNG")
        good_img = client.post(
            "/api/v1/analyze/image",
            headers=headers,
            files={"file": ("sample.png", buf.getvalue(), "image/png")},
        )
        assert good_img.status_code == 200
        assert good_img.json()["analysis_type"] == "image"
        assert good_img.json()["classification"] == "low"
    finally:
        app.dependency_overrides.clear()
