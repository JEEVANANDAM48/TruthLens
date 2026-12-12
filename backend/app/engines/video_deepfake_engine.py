import asyncio
import io
import os
import tempfile
import time
from dataclasses import dataclass

from app.core.config import Settings, get_settings
from app.engines.base import BaseDetectionEngine, EngineInput, EngineResult, EvidenceSignal
from app.engines.image_deepfake_engine import ImageDeepfakeEngine
from app.utils.file_validation import FileValidationError, inspect_video_metadata


@dataclass(frozen=True)
class SampledFrame:
    timestamp_seconds: float
    png_bytes: bytes


def extract_representative_frames(
    content: bytes,
    suffix: str,
    *,
    max_frames: int = 6,
) -> tuple[list[SampledFrame], int, int, float, int]:
    """Safely extract evenly spaced keyframes from MP4/WebM/MOV via OpenCV."""
    import cv2
    from PIL import Image

    width, height, duration, total_frames = inspect_video_metadata(content, suffix)

    fd, tmp_path = tempfile.mkstemp(suffix=suffix)
    frames: list[SampledFrame] = []
    try:
        os.write(fd, content)
        os.close(fd)
        cap = cv2.VideoCapture(tmp_path)
        if not cap.isOpened():
            raise FileValidationError("Unable to open video for frame extraction.")
        try:
            fps = float(cap.get(cv2.CAP_PROP_FPS) or 24.0)
            target_count = min(max_frames, max(1, total_frames))
            if total_frames <= 1:
                indices = [0]
            else:
                step = (total_frames - 1) / max(1, target_count - 1)
                indices = sorted({int(round(i * step)) for i in range(target_count)})

            for idx in indices:
                cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
                ok, bgr = cap.read()
                if not ok or bgr is None:
                    continue
                rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
                buf = io.BytesIO()
                Image.fromarray(rgb).save(buf, format="PNG")
                ts = round(idx / fps, 2) if fps > 0 else 0.0
                frames.append(SampledFrame(timestamp_seconds=ts, png_bytes=buf.getvalue()))
        finally:
            cap.release()
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)

    if not frames:
        raise FileValidationError("Could not extract any decodable frames from video.")

    return frames, width, height, duration, total_frames


class VideoDeepfakeEngine(BaseDetectionEngine):
    """
    Keyframe extraction + frame-level ViT visual deepfake aggregation.

    Never claims that sampled frame analysis alone proves whole-video authenticity.
    """

    engine_id = "video-frame-forensics"
    category = "video"
    display_name = "Video Keyframe Forensic Analyzer"
    model_name = "prithivMLmods/Deep-Fake-Detector-v2-Model (keyframe-sampled)"
    model_version = "1.0.0"
    correlation_group = "visual-temporal"
    reliability_weight = 1.0
    phase = "MVP"
    active = True
    intended_task = (
        "Extract representative video keyframes with OpenCV and analyze each frame using "
        "the Vision Transformer deepfake image detector."
    )
    limitations = [
        (
            "Analyzes evenly sampled keyframes only — does not run temporal lip-sync or "
            "audio-visual cross-checks."
        ),
        (
            "Frame-level spatial inspection alone cannot prove a video is completely "
            "authentic or manipulated."
        ),
        "Video re-encoding and compression can reduce per-frame artifact clarity.",
    ]

    def __init__(
        self,
        settings: Settings | None = None,
        image_engine: ImageDeepfakeEngine | None = None,
    ) -> None:
        self.settings = settings or get_settings()
        self.image_engine = image_engine or ImageDeepfakeEngine(self.settings)

    async def analyze(self, payload: EngineInput) -> EngineResult:
        started = time.perf_counter()
        raw_bytes = payload.file_bytes or b""
        suffix = str(payload.metadata.get("extension") or ".mp4")
        if not raw_bytes:
            return self._failed_result("No video bytes provided.", started)

        try:
            frames, width, height, duration, total_frames = await asyncio.to_thread(
                extract_representative_frames,
                raw_bytes,
                suffix,
                max_frames=6,
            )
        except FileValidationError as exc:
            return self._failed_result(str(exc), started)

        frame_risks: list[float] = []
        frame_confs: list[float] = []
        flagged_timestamps: list[str] = []

        for idx, frame in enumerate(frames):
            sub_res = await self.image_engine.analyze(
                EngineInput(
                    scan_id=f"{payload.scan_id}-f{idx}",
                    category="image",
                    file_bytes=frame.png_bytes,
                    mime_type="image/png",
                )
            )
            if sub_res.status == "completed" and sub_res.risk_score is not None:
                frame_risks.append(sub_res.risk_score)
                frame_confs.append(sub_res.model_confidence or 0.0)
                if sub_res.risk_score >= 58.0:
                    ts_label = f"{frame.timestamp_seconds:.1f}s ({sub_res.risk_score:.0f}%)"
                    flagged_timestamps.append(ts_label)

        if not frame_risks:
            return self._failed_result(
                "Frame-level visual model failed across all extracted keyframes.",
                started,
            )

        mean_risk = sum(frame_risks) / len(frame_risks)
        peak_risk = max(frame_risks)
        # Careful aggregation: blend mean + peak cautiously without overstating isolated noise
        aggregated_risk = round(0.65 * mean_risk + 0.35 * peak_risk, 2)
        mean_conf = sum(frame_confs) / len(frame_confs)
        # Apply modest coverage factor because keyframe sampling inspects a subset of frames
        calibrated_conf = round(min(0.82, mean_conf * 0.88), 4)

        evidence: list[EvidenceSignal] = [
            EvidenceSignal(
                severity="info",
                indicator_type="video_frame_sampling",
                title=f"Analyzed {len(frames)} representative keyframe(s)",
                description=(
                    f"Video resolution {width}x{height}, duration {duration:.1f}s "
                    f"({total_frames} total frames). Mean frame risk {mean_risk:.1f}/100; "
                    f"peak frame risk {peak_risk:.1f}/100."
                ),
                region_or_timestamp={
                    "label": "Video metadata",
                    "timestamp_range": f"0.0s – {duration:.1f}s ({len(frames)} frames)",
                },
            )
        ]

        if flagged_timestamps:
            evidence.append(
                EvidenceSignal(
                    severity="high" if aggregated_risk >= 65 else "moderate",
                    indicator_type="keyframe_synthetic_cues",
                    title="Synthetic visual cues observed in sampled keyframe(s)",
                    description=(
                        f"Flagged frames at timestamps: {', '.join(flagged_timestamps[:4])}."
                    ),
                    region_or_timestamp={
                        "label": "Flagged timestamps",
                        "timestamp_range": ", ".join(flagged_timestamps[:4]),
                    },
                )
            )
            summary = (
                f"Keyframe analysis observed synthetic visual cues in {len(flagged_timestamps)} "
                f"of {len(frames)} sampled frame(s)."
            )
        else:
            summary = (
                f"No strong synthetic visual anomalies detected across {len(frames)} sampled "
                "keyframe(s); frame inspection alone does not guarantee authenticity."
            )

        return EngineResult(
            engine_id=self.engine_id,
            engine_version=self.model_version,
            model_name=self.model_name,
            correlation_group=self.correlation_group,
            reliability_weight=self.reliability_weight,
            status="completed",
            risk_score=aggregated_risk,
            model_confidence=calibrated_conf,
            summary=summary,
            limitations=list(self.limitations),
            evidence=evidence,
            provenance_status="unavailable",
            latency_ms=int((time.perf_counter() - started) * 1000),
        )

    def _failed_result(self, message: str, started: float) -> EngineResult:
        return EngineResult(
            engine_id=self.engine_id,
            engine_version=self.model_version,
            model_name=self.model_name,
            correlation_group=self.correlation_group,
            reliability_weight=self.reliability_weight,
            status="failed",
            risk_score=None,
            model_confidence=None,
            summary=message,
            limitations=list(self.limitations),
            latency_ms=int((time.perf_counter() - started) * 1000),
        )
