from app.engines.base import BaseDetectionEngine, EngineInput, EngineResult
from app.schemas.common import ScanCategory
from app.schemas.health import EngineCapability


class PlannedEngineStub(BaseDetectionEngine):
    """Honest Phase 1 registry descriptor for upcoming Phase 2/3 detection engines."""

    def __init__(
        self,
        *,
        engine_id: str,
        category: ScanCategory,
        display_name: str,
        model_name: str,
        model_version: str,
        correlation_group: str,
        phase: str,
        intended_task: str,
        limitations: list[str],
    ) -> None:
        self.engine_id = engine_id
        self.category = category
        self.display_name = display_name
        self.model_name = model_name
        self.model_version = model_version
        self.correlation_group = correlation_group
        self.phase = phase
        self.active = False
        self.intended_task = intended_task
        self.limitations = limitations

    async def analyze(self, payload: EngineInput) -> EngineResult:
        return EngineResult(
            engine_id=self.engine_id,
            engine_version=self.model_version,
            model_name=self.model_name,
            correlation_group=self.correlation_group,
            reliability_weight=0.0,
            status="skipped",
            risk_score=None,
            model_confidence=None,
            summary=f"{self.display_name} is scheduled for {self.phase} and is not yet active.",
            limitations=self.limitations,
        )


class EngineRegistry:
    """Central catalog of registered detection engines and their honest runtime readiness."""

    def __init__(self) -> None:
        self._engines: dict[str, BaseDetectionEngine] = {}

    def register(self, engine: BaseDetectionEngine) -> None:
        self._engines[engine.engine_id] = engine

    def list_capabilities(self) -> list[EngineCapability]:
        return [
            EngineCapability(
                engine_id=e.engine_id,
                category=e.category,
                display_name=e.display_name,
                model_name=e.model_name,
                model_version=e.model_version,
                phase=e.phase,
                status="active" if e.active else "planned",
                intended_task=e.intended_task,
                limitations=list(e.limitations),
            )
            for e in self._engines.values()
        ]

    def get_by_category(self, category: ScanCategory) -> list[BaseDetectionEngine]:
        return [e for e in self._engines.values() if e.category == category]

    @property
    def total_count(self) -> int:
        return len(self._engines)

    @property
    def active_count(self) -> int:
        return sum(1 for e in self._engines.values() if e.active)


def build_default_registry() -> EngineRegistry:
    """Build the Phase 1 engine manifest with honest planned statuses for Phase 2/3 models."""
    registry = EngineRegistry()
    planned_specs = [
        PlannedEngineStub(
            engine_id="text-scam-transformer",
            category="text",
            display_name="Text Scam & Impersonation Classifier",
            model_name="planned:roberta-phishing-scam-classifier",
            model_version="0.0.0-phase2",
            correlation_group="nlp-semantic",
            phase="Phase 2",
            intended_task=(
                "Detect urgency manipulation, credential harvesting, and brand impersonation."
            ),
            limitations=[
                "Not yet enabled in Phase 1 foundation build.",
                "Short texts (< 20 characters) carry elevated ambiguity.",
            ],
        ),
        PlannedEngineStub(
            engine_id="url-threat-intel",
            category="url",
            display_name="URL & Domain Threat Intelligence",
            model_name="planned:whois-tls-lexical-ensemble",
            model_version="0.0.0-phase2",
            correlation_group="network-reputation",
            phase="Phase 2",
            intended_task=(
                "Evaluate domain age, lookalike homoglyphs, TLS certs, and reputation."
            ),
            limitations=[
                "Not yet enabled in Phase 1 foundation build.",
                "Newly registered domains may appear anomalous without historical data.",
            ],
        ),
        PlannedEngineStub(
            engine_id="image-manipulation-vit",
            category="image",
            display_name="Synthetic & Manipulated Image Detector",
            model_name="planned:vit-deepfake-artifact-detector",
            model_version="0.0.0-phase2",
            correlation_group="visual-spatial",
            phase="Phase 2",
            intended_task=(
                "Detect diffusion artifacts, GAN frequency anomalies, and tampering cues."
            ),
            limitations=[
                "Not yet enabled in Phase 1 foundation build.",
                "Heavy social-media recompression degrades frequency-domain forensic signals.",
            ],
        ),
        PlannedEngineStub(
            engine_id="video-deepfake-temporal",
            category="video",
            display_name="Video Deepfake & Temporal Consistency Engine",
            model_name="planned:frame-temporal-lip-sync-analyzer",
            model_version="0.0.0-phase3",
            correlation_group="video-temporal",
            phase="Phase 3",
            intended_task=(
                "Inspect facial landmark stability, blending seams, and lip-sync across frames."
            ),
            limitations=[
                "Scheduled for Phase 3 async Celery/Redis media pipeline.",
                "Low-resolution or heavily transcoded video reduces facial landmark fidelity.",
            ],
        ),
        PlannedEngineStub(
            engine_id="audio-synthetic-speech",
            category="audio",
            display_name="Synthetic Voice & Audio Spoofing Detector",
            model_name="planned:wav2vec2-antispoof-spectral",
            model_version="0.0.0-phase3",
            correlation_group="acoustic-spectral",
            phase="Phase 3",
            intended_task=(
                "Detect neural vocoder signatures, spectral gaps, and voice-cloning cues."
            ),
            limitations=[
                "Scheduled for Phase 3 async audio pipeline with Librosa.",
                "Background noise or telephony compression can mask vocoder artifacts.",
            ],
        ),
    ]
    for spec in planned_specs:
        registry.register(spec)
    return registry
