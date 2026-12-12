import asyncio
import io
import threading
import time
from typing import Any

import httpx

from app.core.config import Settings, get_settings
from app.engines.base import BaseDetectionEngine, EngineInput, EngineResult, EvidenceSignal
from app.utils.file_validation import FileValidationError, inspect_image_integrity

_MODEL_LOCK = threading.Lock()
_CACHED_IMAGE_PIPELINES: dict[str, tuple[Any, Any]] = {}


def _load_local_image_model(model_id: str) -> tuple[Any, Any]:
    with _MODEL_LOCK:
        if model_id in _CACHED_IMAGE_PIPELINES:
            return _CACHED_IMAGE_PIPELINES[model_id]
        from transformers import AutoImageProcessor, AutoModelForImageClassification

        processor = AutoImageProcessor.from_pretrained(model_id)
        model = AutoModelForImageClassification.from_pretrained(model_id)
        model.eval()
        _CACHED_IMAGE_PIPELINES[model_id] = (processor, model)
        return processor, model


def _extract_image_metadata_signals(image_bytes: bytes) -> tuple[list[EvidenceSignal], str]:
    """Inspect non-destructive container/EXIF metadata without claiming provenance."""
    from PIL import Image

    signals: list[EvidenceSignal] = []
    provenance_status = "absent"
    try:
        with Image.open(io.BytesIO(image_bytes)) as img:
            fmt = img.format or "UNKNOWN"
            w, h = img.size
            info = img.info or {}
            exif = img.getexif()

            software = str(info.get("Software") or info.get("software") or "").strip()
            if exif:
                # Tag 305 = Software, 271 = Make
                software = software or str(exif.get(305, "")).strip()
                make = str(exif.get(271, "")).strip()
            else:
                make = ""

            ai_markers = ("stable diffusion", "midjourney", "dall-e", "comfyui", "automatic1111")
            meta_blob = " ".join(f"{k}={v}" for k, v in info.items()).lower()
            matched_marker = next((m for m in ai_markers if m in meta_blob), None)
            if matched_marker:
                signals.append(
                    EvidenceSignal(
                        severity="high",
                        indicator_type="ai_generator_metadata",
                        title="AI generation software tag found in metadata",
                        description=(
                            f"Image header contains '{matched_marker}' generator metadata."
                        ),
                        region_or_timestamp={"label": "Metadata", "coordinates": matched_marker},
                    )
                )
            elif make:
                signals.append(
                    EvidenceSignal(
                        severity="info",
                        indicator_type="camera_exif_present",
                        title="Camera EXIF metadata present",
                        description=(
                            f"File ({fmt}, {w}x{h}) carries camera metadata ({make}), "
                            "though EXIF alone does not prove authenticity."
                        ),
                    )
                )
            else:
                signals.append(
                    EvidenceSignal(
                        severity="info",
                        indicator_type="metadata_absent",
                        title="No camera EXIF or C2PA provenance found",
                        description=(
                            f"Image ({fmt}, {w}x{h}) lacks camera EXIF or C2PA provenance; "
                            "social platforms often strip metadata."
                        ),
                    )
                )
    except Exception:
        provenance_status = "unavailable"
    return signals, provenance_status


class ImageDeepfakeEngine(BaseDetectionEngine):
    """
    Real pretrained ViT image manipulation / AI-generated content detector.

    Model: prithivMLmods/Deep-Fake-Detector-v2-Model (Apache-2.0, ViT-base-patch16-224).
    Supports local CPU inference or Hugging Face Inference API when configured.
    """

    engine_id = "image-deepfake-vit"
    category = "image"
    display_name = "AI & Manipulated Image Detector (ViT)"
    model_name = "prithivMLmods/Deep-Fake-Detector-v2-Model"
    model_version = "2.0.0"
    correlation_group = "visual-vit"
    reliability_weight = 1.0
    phase = "MVP"
    active = True
    intended_task = (
        "Detect AI-generated or deepfake imagery using a pretrained Vision Transformer "
        "binary classifier (Realism vs. Deepfake) paired with image metadata inspection."
    )
    limitations = [
        (
            "Binary ViT classifier reflects training distribution and can misclassify heavy "
            "social-media recompression, screenshots, or illustrations."
        ),
        (
            "Probability outputs indicate statistical similarity to synthetic vs. real samples, "
            "not absolute proof."
        ),
        "Ambiguous predictions near 50/50 split are marked Inconclusive.",
    ]

    def __init__(self, settings: Settings | None = None) -> None:
        self.settings = settings or get_settings()
        self.model_name = self.settings.image_model_id

    async def analyze(self, payload: EngineInput) -> EngineResult:
        started = time.perf_counter()
        raw_bytes = payload.file_bytes or b""
        if not raw_bytes:
            return self._failed_result("No image bytes provided.", started)

        try:
            width, height = inspect_image_integrity(raw_bytes)
        except FileValidationError as exc:
            return self._failed_result(str(exc), started)

        meta_signals, provenance_status = _extract_image_metadata_signals(raw_bytes)

        try:
            deepfake_prob, real_prob, backend_note = await asyncio.wait_for(
                self._run_inference(raw_bytes),
                timeout=self.settings.inference_timeout_seconds,
            )
        except TimeoutError:
            return self._failed_result(
                "Image model inference timed out before completing.",
                started,
                status="inconclusive",
            )
        except Exception as exc:
            return self._failed_result(
                f"Image inference unavailable: {exc}",
                started,
                status="failed",
            )

        risk_score = round(deepfake_prob * 100.0, 2)
        confidence = round(max(deepfake_prob, real_prob), 4)
        margin = abs(deepfake_prob - real_prob)

        evidence: list[EvidenceSignal] = []
        if margin < 0.16:
            evidence.append(
                EvidenceSignal(
                    severity="info",
                    indicator_type="ambiguous_vit_logits",
                    title="Ambiguous model prediction",
                    description=(
                        f"Model scores are nearly split (Deepfake {deepfake_prob:.1%}, "
                        f"Realism {real_prob:.1%}); insufficient separation for a firm verdict."
                    ),
                    region_or_timestamp={"label": "Dimensions", "coordinates": f"{width}x{height}"},
                )
            )
            evidence.extend(meta_signals)
            return EngineResult(
                engine_id=self.engine_id,
                engine_version=self.model_version,
                model_name=self.model_name,
                correlation_group=self.correlation_group,
                reliability_weight=self.reliability_weight,
                status="completed",
                risk_score=risk_score,
                model_confidence=min(confidence, 0.32),
                summary=(
                    f"Inconclusive visual signal (Deepfake {deepfake_prob:.1%} vs. "
                    f"Realism {real_prob:.1%})."
                ),
                limitations=list(self.limitations) + ([backend_note] if backend_note else []),
                evidence=evidence,
                provenance_status=provenance_status,
                latency_ms=int((time.perf_counter() - started) * 1000),
            )

        if deepfake_prob >= 0.58:
            severity = "high" if deepfake_prob >= 0.78 else "moderate"
            evidence.append(
                EvidenceSignal(
                    severity=severity,
                    indicator_type="vit_synthetic_pattern",
                    title="Vision Transformer flagged synthetic/deepfake visual cues",
                    description=(
                        f"Pretrained ViT model scored {deepfake_prob:.1%} Deepfake vs. "
                        f"{real_prob:.1%} Realism across {width}x{height} image."
                    ),
                    region_or_timestamp={"label": "Dimensions", "coordinates": f"{width}x{height}"},
                )
            )
            summary = (
                f"Model detected synthetic/manipulation cues ({deepfake_prob:.1%} Deepfake score)."
            )
        else:
            evidence.append(
                EvidenceSignal(
                    severity="low",
                    indicator_type="vit_realism_dominant",
                    title="No strong synthetic manipulation detected by ViT",
                    description=(
                        f"Pretrained ViT model scored {real_prob:.1%} Realism vs. "
                        f"{deepfake_prob:.1%} Deepfake across {width}x{height} image."
                    ),
                    region_or_timestamp={"label": "Dimensions", "coordinates": f"{width}x{height}"},
                )
            )
            summary = (
                f"Visual patterns align closer to authentic photography ({real_prob:.1%} Realism)."
            )

        evidence.extend(meta_signals)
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
            provenance_status=provenance_status,
            latency_ms=int((time.perf_counter() - started) * 1000),
        )

    async def _run_inference(self, raw_bytes: bytes) -> tuple[float, float, str | None]:
        mode = self.settings.inference_mode
        if mode == "huggingface_api" or (mode == "auto" and self.settings.hf_api_token):
            try:
                return await self._infer_via_hf_api(raw_bytes)
            except Exception:
                if mode == "huggingface_api":
                    raise
        return await asyncio.to_thread(self._infer_locally_sync, raw_bytes)

    def _infer_locally_sync(self, raw_bytes: bytes) -> tuple[float, float, str | None]:
        import torch
        from PIL import Image

        processor, model = _load_local_image_model(self.model_name)
        with Image.open(io.BytesIO(raw_bytes)) as img:
            rgb = img.convert("RGB")
            inputs = processor(images=rgb, return_tensors="pt")

        with torch.no_grad():
            outputs = model(**inputs)
            probs = torch.softmax(outputs.logits, dim=-1)[0].tolist()

        id2label = getattr(model.config, "id2label", {0: "Realism", 1: "Deepfake"})
        deepfake_prob, real_prob = _map_binary_probs(probs, id2label)
        return deepfake_prob, real_prob, None

    async def _infer_via_hf_api(self, raw_bytes: bytes) -> tuple[float, float, str | None]:
        if not self.settings.hf_api_token:
            raise RuntimeError("HF_API_TOKEN is not configured for Hugging Face Inference API.")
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
            raise RuntimeError("Unexpected response from Hugging Face Inference API.")

        deepfake_prob = 0.0
        real_prob = 0.0
        for item in items:
            label = str(item.get("label", "")).lower()
            score = float(item.get("score", 0.0))
            if any(k in label for k in ("fake", "deepfake", "ai", "artificial")):
                deepfake_prob = score
            elif any(k in label for k in ("real", "realism", "human")):
                real_prob = score

        total = deepfake_prob + real_prob
        if total <= 0:
            raise RuntimeError("Could not map classification labels from Inference API.")
        return deepfake_prob / total, real_prob / total, "Executed via Hugging Face Inference API."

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


def _map_binary_probs(probs: list[float], id2label: dict[Any, str]) -> tuple[float, float]:
    deepfake_idx = None
    real_idx = None
    for idx, label in id2label.items():
        low = str(label).lower()
        i = int(idx)
        if any(k in low for k in ("fake", "deepfake", "ai", "artificial")):
            deepfake_idx = i
        elif any(k in low for k in ("real", "realism", "human")):
            real_idx = i
    if deepfake_idx is None or real_idx is None:
        real_idx, deepfake_idx = 0, 1
    return float(probs[deepfake_idx]), float(probs[real_idx])
