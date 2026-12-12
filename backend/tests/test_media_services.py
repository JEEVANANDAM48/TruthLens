import io
from datetime import UTC, datetime, timedelta

import jwt
import numpy as np
import pytest
import soundfile as sf
from fastapi.testclient import TestClient
from PIL import Image

from app.core.config import Settings, get_settings
from app.engines import audio_deepfake_engine, image_deepfake_engine
from app.main import app


def _test_settings(*, service_key: str = "") -> Settings:
    return Settings(
        TRUTHLENS_ENV="test",
        SUPABASE_URL="https://example.supabase.co",
        SUPABASE_PUBLISHABLE_KEY="sb_publishable_test_key",
        SUPABASE_SERVICE_ROLE_KEY=service_key,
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


def _make_png_bytes(width: int = 64, height: int = 64) -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (width, height), color=(40, 120, 200)).save(buf, format="PNG")
    return buf.getvalue()


def _make_wav_bytes(duration_sec: float = 1.5, sr: int = 16000) -> bytes:
    t = np.linspace(0, duration_sec, int(sr * duration_sec), endpoint=False, dtype=np.float32)
    wave = (0.2 * np.sin(2 * np.pi * 440.0 * t)).astype(np.float32)
    buf = io.BytesIO()
    sf.write(buf, wave, sr, format="WAV")
    return buf.getvalue()


def _make_avi_or_mp4_bytes(monkeypatch: pytest.MonkeyPatch) -> bytes:
    # Minimal valid ftyp MP4 header bytes; frame extraction mocked for deterministic tests
    _ = monkeypatch
    return b"\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00mp42isom" + b"\x00" * 64


def test_image_endpoint_valid_corrupted_oversized_empty(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    settings = _test_settings()
    app.dependency_overrides[get_settings] = lambda: settings

    async def fake_infer(self, raw_bytes: bytes):
        _ = (self, raw_bytes)
        return 0.81, 0.19, None

    monkeypatch.setattr(image_deepfake_engine.ImageDeepfakeEngine, "_run_inference", fake_infer)

    try:
        client = TestClient(app)
        headers = {"Authorization": f"Bearer {_make_token(settings.supabase_jwt_secret)}"}

        # Valid image
        png = _make_png_bytes()
        ok_resp = client.post(
            "/api/v1/analyze/image",
            headers=headers,
            files={"file": ("photo.png", png, "image/png")},
        )
        assert ok_resp.status_code == 200
        body = ok_resp.json()
        assert body["analysis_type"] == "image"
        assert body["risk_score"] == 81.0
        assert body["model_confidence"] == 0.81
        assert body["classification"] == "critical"
        assert body["processing_status"] == "completed"
        assert body["model_name"] == settings.image_model_id

        # Empty file
        empty_resp = client.post(
            "/api/v1/analyze/image",
            headers=headers,
            files={"file": ("empty.png", b"", "image/png")},
        )
        assert empty_resp.status_code == 400

        # Corrupted PNG (valid PNG magic header but invalid body)
        corrupt_resp = client.post(
            "/api/v1/analyze/image",
            headers=headers,
            files={"file": ("corrupt.png", b"\x89PNG\r\n\x1a\n" + b"\xff" * 40, "image/png")},
        )
        assert corrupt_resp.status_code == 400

        # Oversized image
        oversized_settings = Settings(
            TRUTHLENS_ENV="test",
            SUPABASE_URL="https://example.supabase.co",
            SUPABASE_PUBLISHABLE_KEY="sb_publishable_test_key",
            SUPABASE_JWT_SECRET="test-only-hs256-signing-secret-32chars!!",
            max_image_bytes=100,
        )
        app.dependency_overrides[get_settings] = lambda: oversized_settings
        oversized_resp = client.post(
            "/api/v1/analyze/image",
            headers=headers,
            files={"file": ("big.png", png, "image/png")},
        )
        assert oversized_resp.status_code == 400
    finally:
        app.dependency_overrides.clear()


def test_image_timeout_and_inference_error_return_honest_status(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    settings = _test_settings()
    app.dependency_overrides[get_settings] = lambda: settings

    async def timeout_infer(self, raw_bytes: bytes):
        _ = (self, raw_bytes)
        raise TimeoutError()

    monkeypatch.setattr(image_deepfake_engine.ImageDeepfakeEngine, "_run_inference", timeout_infer)
    try:
        client = TestClient(app)
        headers = {"Authorization": f"Bearer {_make_token(settings.supabase_jwt_secret)}"}
        png = _make_png_bytes()

        resp = client.post(
            "/api/v1/analyze/image",
            headers=headers,
            files={"file": ("photo.png", png, "image/png")},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["classification"] == "inconclusive"
        assert data["risk_score"] is None

        async def boom_infer(self, raw_bytes: bytes):
            _ = (self, raw_bytes)
            raise RuntimeError("weights unavailable")

        monkeypatch.setattr(image_deepfake_engine.ImageDeepfakeEngine, "_run_inference", boom_infer)
        err_resp = client.post(
            "/api/v1/analyze/image",
            headers=headers,
            files={"file": ("photo.png", png, "image/png")},
        )
        assert err_resp.status_code == 200
        err_data = err_resp.json()
        assert err_data["processing_status"] == "failed"
        assert err_data["classification"] == "inconclusive"
    finally:
        app.dependency_overrides.clear()


def test_audio_endpoint_valid_unsupported_corrupted_and_async_job(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    settings = _test_settings()
    app.dependency_overrides[get_settings] = lambda: settings

    async def fake_audio_infer(self, samples, sr, raw_bytes):
        _ = (self, samples, sr, raw_bytes)
        return 0.74, 0.26, 1, None

    monkeypatch.setattr(
        audio_deepfake_engine.AudioDeepfakeEngine, "_run_inference", fake_audio_infer
    )

    try:
        client = TestClient(app)
        headers = {"Authorization": f"Bearer {_make_token(settings.supabase_jwt_secret)}"}

        # Valid WAV (sync)
        wav = _make_wav_bytes()
        ok = client.post(
            "/api/v1/analyze/audio?async_job=false",
            headers=headers,
            files={"file": ("voice.wav", wav, "audio/wav")},
        )
        assert ok.status_code == 200
        body = ok.json()
        assert body["analysis_type"] == "audio"
        assert body["risk_score"] == 74.0
        assert body["model_confidence"] == 0.74

        # Unsupported audio extension
        bad_ext = client.post(
            "/api/v1/analyze/audio",
            headers=headers,
            files={"file": ("clip.txt", b"not audio", "text/plain")},
        )
        assert bad_ext.status_code == 400

        # Corrupted WAV (valid RIFF/WAVE header, garbage samples)
        corrupt_wav = client.post(
            "/api/v1/analyze/audio?async_job=false",
            headers=headers,
            files={"file": ("bad.wav", b"RIFF\x24\x00\x00\x00WAVE" + b"\xff" * 40, "audio/wav")},
        )
        assert corrupt_wav.status_code == 200
        assert corrupt_wav.json()["processing_status"] == "failed"

        # Background async job mode
        async_resp = client.post(
            "/api/v1/analyze/audio?async_job=true",
            headers=headers,
            files={"file": ("voice.wav", wav, "audio/wav")},
        )
        assert async_resp.status_code == 202
        job_id = async_resp.json()["job_id"]

        job_poll = client.get(f"/api/v1/jobs/{job_id}", headers=headers)
        assert job_poll.status_code == 200
        assert job_poll.json()["job_id"] == job_id

        # Different user cannot inspect this job
        other_token = _make_token(
            settings.supabase_jwt_secret,
            "22222222-2222-2222-2222-222222222222",
        )
        other_headers = {"Authorization": f"Bearer {other_token}"}
        assert client.get(f"/api/v1/jobs/{job_id}", headers=other_headers).status_code == 404
    finally:
        app.dependency_overrides.clear()


def test_video_endpoint_valid_invalid_and_persistence_mock(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from app.database.supabase_client import SupabaseServiceClient
    from app.engines import video_deepfake_engine
    from app.utils import file_validation

    settings = _test_settings(service_key="test-service-role-key")
    app.dependency_overrides[get_settings] = lambda: settings

    png = _make_png_bytes()
    monkeypatch.setattr(file_validation, "inspect_video_metadata", lambda b, s: (64, 64, 2.0, 48))
    monkeypatch.setattr(
        "app.api.v1.analyze.inspect_video_metadata",
        lambda b, s: (64, 64, 2.0, 48),
    )
    monkeypatch.setattr(
        video_deepfake_engine,
        "extract_representative_frames",
        lambda b, s, max_frames=6: (
            [
                video_deepfake_engine.SampledFrame(0.0, png),
                video_deepfake_engine.SampledFrame(1.0, png),
            ],
            64,
            64,
            2.0,
            48,
        ),
    )

    async def fake_img_infer(self, raw_bytes: bytes):
        _ = (self, raw_bytes)
        return 0.25, 0.75, None

    persisted_bundles: list[dict] = []

    async def fake_persist(self, **kwargs):
        _ = self
        persisted_bundles.append(kwargs)

    monkeypatch.setattr(image_deepfake_engine.ImageDeepfakeEngine, "_run_inference", fake_img_infer)
    monkeypatch.setattr(SupabaseServiceClient, "persist_scan_bundle", fake_persist)

    try:
        client = TestClient(app)
        headers = {"Authorization": f"Bearer {_make_token(settings.supabase_jwt_secret)}"}

        mp4 = _make_avi_or_mp4_bytes(monkeypatch)
        resp = client.post(
            "/api/v1/analyze/video?async_job=false",
            headers=headers,
            files={"file": ("clip.mp4", mp4, "video/mp4")},
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["analysis_type"] == "video"
        assert body["classification"] == "low"
        assert body["persisted"] is True
        assert len(persisted_bundles) == 1
        assert persisted_bundles[0]["uploaded_file_row"]["detected_mime"] == "video/mp4"

        # Invalid video file signature
        bad_vid = client.post(
            "/api/v1/analyze/video",
            headers=headers,
            files={"file": ("fake.mp4", b"NOTAVIDEO" * 8, "video/mp4")},
        )
        assert bad_vid.status_code == 400
    finally:
        app.dependency_overrides.clear()
