from datetime import UTC, datetime, timedelta

import jwt
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.main import app


def _test_settings() -> Settings:
    return Settings(
        TRUTHLENS_ENV="test",
        SUPABASE_URL="https://example.supabase.co",
        SUPABASE_ANON_KEY="anon-test-key",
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


def test_analyze_text_and_ssrf_and_image_validation_with_auth() -> None:
    settings = _test_settings()
    app.dependency_overrides[get_settings] = lambda: settings
    try:
        client = TestClient(app)
        token = _make_token(settings.supabase_jwt_secret)
        headers = {"Authorization": f"Bearer {token}"}

        # Valid text passes validation and returns honest Phase 2 501
        text_resp = client.post(
            "/api/v1/analyze/text",
            headers=headers,
            json={"content": "Urgent: confirm your banking PIN at http://example.com"},
        )
        assert text_resp.status_code == 501
        assert text_resp.json()["detail"]["validated"] is True

        # Private URL blocked with 400 by SSRF guard
        ssrf_resp = client.post(
            "/api/v1/analyze/url",
            headers=headers,
            json={"url": "http://127.0.0.1/secret"},
        )
        assert ssrf_resp.status_code == 400

        # Spoofed PNG rejected with 400 by magic-byte validator
        bad_img = client.post(
            "/api/v1/analyze/image",
            headers=headers,
            files={"file": ("evil.png", b"MZ\x90\x00not-a-png", "image/png")},
        )
        assert bad_img.status_code == 400

        # Valid PNG passes validation and returns honest Phase 2 501
        good_img = client.post(
            "/api/v1/analyze/image",
            headers=headers,
            files={"file": ("sample.png", b"\x89PNG\r\n\x1a\n" + b"\x00" * 32, "image/png")},
        )
        assert good_img.status_code == 501
        assert good_img.json()["detail"]["detected_mime"] == "image/png"
    finally:
        app.dependency_overrides.clear()
