import asyncio
import threading
import time
from typing import Any

import httpx

from app.core.config import Settings, get_settings
from app.engines.base import BaseDetectionEngine, EngineInput, EngineResult, EvidenceSignal
from app.utils.file_validation import FileValidationError, decode_audio_to_mono_16k

_AUDIO_LOCK = threading.Lock()
_CACHED_AUDIO_PIPELINES: dict[str, tuple[Any, Any]] = {}


def _load_local_audio_model(model_id: str) -> tuple[Any, Any]:
    with _AUDIO_LOCK:
        if model_id in _CACHED_AUDIO_PIPELINES:
            return _CACHED_AUDIO_PIPELINES[model_id]
        from transformers import AutoFeatureExtractor, AutoModelForAudioClassification

        extractor = AutoFeatureExtractor.from_pretrained(model_id)
        model = AutoModelForAudioClassification.from_pretrained(model_id)
        model.eval()
        _CACHED_AUDIO_PIPELINES[model_id] = (extractor, model)
        return extractor, model


class AudioDeepfakeEngine(BaseDetectionEngine):
    """
    Real pretrained Wav2Vec2 synthetic-speech / voice-cloning detector.

    Model: MelodyMachine/Deepfake-audio-detection-V2 (Apache-2.0, Wav2Vec2).
    Evaluates acoustic/vocoder features only — never treats transcript wording as AI voice proof.
    """

    engine_id = "audio-deepfake-wav2vec2"
    category = "audio"
    display_name = "Synthetic Speech & Voice-Cloning Detector"
    model_name = "MelodyMachine/Deepfake-audio-detection-V2"
    model_version = "2.0.0"
    correlation_group = "acoustic-wav2vec2"
    reliability_weight = 1.0
    phase = "MVP"
    active = True
    intended_task = (
        "Inspect acoustic and vocoder signatures in 16 kHz mono audio waveforms to assess "
        "likelihood of synthetic or cloned speech vs. natural voice."
    )
    limitations = [
        "Acoustic classifier evaluates waveform features only — not spoken words.",
        "Heavy background noise, music, or extreme telephony compression degrades accuracy.",
        "Very short clips (< 1.0s) or near-50/50 model scores are reported as Inconclusive.",
    ]

    def __init__(self, settings: Settings | None = None) -> None:
        self.settings = settings or get_settings()
        self.model_name = self.settings.audio_model_id

    async def analyze(self, payload: EngineInput) -> EngineResult:
        started = time.perf_counter()
        raw_bytes = payload.file_bytes or b""
        suffix = str(payload.metadata.get("extension") or ".wav")
        if not raw_bytes:
            return self._failed_result("No audio bytes provided.", started)

        try:
            samples, duration, sample_rate = await asyncio.to_thread(
                decode_audio_to_mono_16k,
                raw_bytes,
                suffix,
            )
        except FileValidationError as exc:
            return self._failed_result(str(exc), started)

        if duration < 1.0:
            return EngineResult(
                engine_id=self.engine_id,
                engine_version=self.model_version,
                model_name=self.model_name,
                correlation_group=self.correlation_group,
                reliability_weight=self.reliability_weight,
                status="completed",
                risk_score=None,
                model_confidence=0.22,
                summary=f"Inconclusive: audio clip ({duration:.2f}s) is shorter than 1.0s minimum.",
                limitations=list(self.limitations),
                evidence=[
                    EvidenceSignal(
                        severity="info",
                        indicator_type="short_audio_duration",
                        title="Audio clip too short for reliable vocoder analysis",
                        description=f"Decoded {duration:.2f}s at {sample_rate} Hz.",
                        region_or_timestamp={
                            "label": "Duration",
                            "timestamp_range": f"0.0s – {duration:.2f}s",
                        },
                    )
                ],
                provenance_status="unavailable",
                latency_ms=int((time.perf_counter() - started) * 1000),
            )

        try:
            fake_prob, real_prob, windows_tested, backend_note = await asyncio.wait_for(
                self._run_inference(samples, sample_rate, raw_bytes),
                timeout=self.settings.inference_timeout_seconds,
            )
        except TimeoutError:
            return self._failed_result(
                "Audio model inference timed out.",
                started,
                status="inconclusive",
            )
        except Exception as exc:
            return self._failed_result(f"Audio inference error: {exc}", started)

        risk_score = round(fake_prob * 100.0, 2)
        confidence = round(max(fake_prob, real_prob), 4)
        margin = abs(fake_prob - real_prob)

        span = {"label": "Analyzed span", "timestamp_range": f"0.0s – {min(duration, 30.0):.1f}s"}
        evidence: list[EvidenceSignal] = []

        if margin < 0.16:
            evidence.append(
                EvidenceSignal(
                    severity="info",
                    indicator_type="ambiguous_acoustic_score",
                    title="Ambiguous synthetic-voice prediction",
                    description=(
                        f"Wav2Vec2 scores are nearly split ({fake_prob:.1%} synthetic vs. "
                        f"{real_prob:.1%} natural across {windows_tested} window(s), "
                        f"{duration:.1f}s)."
                    ),
                    region_or_timestamp=span,
                )
            )
            return EngineResult(
                engine_id=self.engine_id,
                engine_version=self.model_version,
                model_name=self.model_name,
                correlation_group=self.correlation_group,
                reliability_weight=self.reliability_weight,
                status="completed",
                risk_score=risk_score,
                model_confidence=min(confidence, 0.32),
                summary=f"Inconclusive acoustic signal across {duration:.1f}s audio clip.",
                limitations=list(self.limitations) + ([backend_note] if backend_note else []),
                evidence=evidence,
                provenance_status="unavailable",
                latency_ms=int((time.perf_counter() - started) * 1000),
            )

        if fake_prob >= 0.58:
            severity = "high" if fake_prob >= 0.78 else "moderate"
            evidence.append(
                EvidenceSignal(
                    severity=severity,
                    indicator_type="synthetic_vocoder_pattern",
                    title="Acoustic classifier detected synthetic-speech cues",
                    description=(
                        f"Wav2Vec2 scored {fake_prob:.1%} synthetic vs. {real_prob:.1%} natural "
                        f"across {windows_tested} audio segment(s) ({duration:.1f}s total)."
                    ),
                    region_or_timestamp=span,
                )
            )
            summary = f"Acoustic cues suggest synthetic/cloned speech ({fake_prob:.1%} score)."
        else:
            evidence.append(
                EvidenceSignal(
                    severity="low",
                    indicator_type="natural_acoustic_pattern",
                    title="Acoustic features align closer to natural speech",
                    description=(
                        f"Wav2Vec2 scored {real_prob:.1%} natural vs. {fake_prob:.1%} synthetic "
                        f"across {windows_tested} audio segment(s) ({duration:.1f}s total)."
                    ),
                    region_or_timestamp=span,
                )
            )
            summary = (
                f"No strong synthetic-voice artifacts detected ({real_prob:.1%} natural score)."
            )

        return EngineResult(
            engine_id=self.engine_id,
            engine_version=self.model_version,
            model_name=self.model_name,
            correlation_group=self.correlation_group,
            reliability_weight=self.reliability_weight,
            status="completed",
            risk_score=risk_score,
            model_confidence=confidence,
            summary=summary,
            limitations=list(self.limitations) + ([backend_note] if backend_note else []),
            evidence=evidence,
            provenance_status="unavailable",
            latency_ms=int((time.perf_counter() - started) * 1000),
        )

    async def _run_inference(
        self,
        samples: object,
        sample_rate: int,
        raw_bytes: bytes,
    ) -> tuple[float, float, int, str | None]:
        mode = self.settings.inference_mode
        if mode == "huggingface_api" or (mode == "auto" and self.settings.hf_api_token):
            try:
                fake_p, real_p, note = await self._infer_via_hf_api(raw_bytes)
                return fake_p, real_p, 1, note
            except Exception:
                if mode == "huggingface_api":
                    raise
        return await asyncio.to_thread(self._infer_locally_sync, samples, sample_rate)

    def _infer_locally_sync(
        self,
        samples: Any,
        sample_rate: int,
    ) -> tuple[float, float, int, str | None]:
        import numpy as np
        import torch

        extractor, model = _load_local_audio_model(self.model_name)
        id2label = getattr(model.config, "id2label", {0: "fake", 1: "real"})
        fake_idx, real_idx = 0, 1
        for k, v in id2label.items():
            if "fake" in str(v).lower():
                fake_idx = int(k)
            elif "real" in str(v).lower():
                real_idx = int(k)

        # Sample up to 3 windows of 8 seconds each across the clip so long audio stays bounded
        window_len = sample_rate * 8
        total_len = len(samples)
        if total_len <= window_len:
            windows = [samples]
        else:
            starts = np.linspace(0, total_len - window_len, num=3, dtype=int)
            windows = [samples[s : s + window_len] for s in starts]

        fake_scores: list[float] = []
        real_scores: list[float] = []
        for win in windows:
            inputs = extractor(win, sampling_rate=sample_rate, return_tensors="pt", padding=True)
            with torch.no_grad():
                logits = model(**inputs).logits
                probs = torch.softmax(logits, dim=-1)[0].tolist()
            fake_scores.append(float(probs[fake_idx]))
            real_scores.append(float(probs[real_idx]))

        avg_fake = sum(fake_scores) / len(fake_scores)
        avg_real = sum(real_scores) / len(real_scores)
        return avg_fake, avg_real, len(windows), None

    async def _infer_via_hf_api(self, raw_bytes: bytes) -> tuple[float, float, str | None]:
        if not self.settings.hf_api_token:
            raise RuntimeError("HF_API_TOKEN is not configured.")
        url = f"https://router.huggingface.co/hf-inference/models/{self.model_name}"
        async with httpx.AsyncClient(timeout=self.settings.inference_timeout_seconds) as client:
            resp = await client.post(
                url,
                headers={"Authorization": f"Bearer {self.settings.hf_api_token}"},
                content=raw_bytes,
            )
            resp.raise_for_status()
            items = resp.json()

        if not isinstance(items, list):
            raise RuntimeError("Unexpected audio response from Hugging Face Inference API.")

        fake_p, real_p = 0.0, 0.0
        for item in items:
            lbl = str(item.get("label", "")).lower()
            sc = float(item.get("score", 0.0))
            if "fake" in lbl or "spoof" in lbl:
                fake_p = sc
            elif "real" in lbl:
                real_p = sc
        tot = fake_p + real_p
        if tot <= 0:
            raise RuntimeError("Could not map audio labels from Inference API.")
        return fake_p / tot, real_p / tot, "Executed via Hugging Face Inference API."

    def _failed_result(
        self,
        message: str,
        started: float,
        *,
        status: str = "failed",
    ) -> EngineResult:
        return EngineResult(
            engine_id=self.engine_id,
            engine_version=self.model_version,
            model_name=self.model_name,
            correlation_group=self.correlation_group,
            reliability_weight=self.reliability_weight,
            status=status,  # type: ignore[arg-type]
            risk_score=None,
            model_confidence=None,
            summary=message,
            limitations=list(self.limitations),
            latency_ms=int((time.perf_counter() - started) * 1000),
        )
