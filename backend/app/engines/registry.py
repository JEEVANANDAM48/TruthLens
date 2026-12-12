from app.engines.base import BaseDetectionEngine, EngineInput, EngineResult
from app.engines.text_scam_engine import TextScamRuleEngine
from app.engines.url_threat_engine import UrlThreatEngine
from app.schemas.common import ScanCategory
from app.schemas.health import EngineCapability


class UnavailableEngineDescriptor(BaseDetectionEngine):
    """Honest descriptor for media modalities without an inference pipeline in this MVP."""

    def __init__(
        self,
        *,
        engine_id: str,
        category: ScanCategory,
        display_name: str,
        model_name: str,
        model_version: str,
        correlation_group: str,
        intended_task: str,
        limitations: list[str],
    ) -> None:
        self.engine_id = engine_id
        self.category = category
        self.display_name = display_name
        self.model_name = model_name
        self.model_version = model_version
        self.correlation_group = correlation_group
        self.phase = "Unavailable"
        self.active = False
        self.intended_task = intended_task
        self.limitations = limitations

    async def analyze(self, payload: EngineInput) -> EngineResult:
        _ = payload
        return EngineResult(
            engine_id=self.engine_id,
            engine_version=self.model_version,
            model_name=self.model_name,
            correlation_group=self.correlation_group,
            reliability_weight=0.0,
            status="unsupported",
            risk_score=None,
            model_confidence=None,
            summary=f"{self.display_name} is unavailable in this MVP release.",
            limitations=self.limitations,
        )


class EngineRegistry:
    """Central catalog of registered detection engines and their live MVP readiness."""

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
                status="active" if e.active else "unavailable",
                intended_task=e.intended_task,
                limitations=list(e.limitations),
            )
            for e in self._engines.values()
        ]

    def get_by_category(self, category: ScanCategory) -> list[BaseDetectionEngine]:
        return [e for e in self._engines.values() if e.category == category]

    def get_active_by_category(self, category: ScanCategory) -> list[BaseDetectionEngine]:
        return [e for e in self._engines.values() if e.category == category and e.active]

    @property
    def total_count(self) -> int:
        return len(self._engines)

    @property
    def active_count(self) -> int:
        return sum(1 for e in self._engines.values() if e.active)


def build_default_registry(*, enable_live_url_probe: bool = True) -> EngineRegistry:
    """Build the TruthLens MVP engine manifest with real active engines and honest gaps."""
    registry = EngineRegistry()
    registry.register(TextScamRuleEngine())
    registry.register(UrlThreatEngine(enable_live_probe=enable_live_url_probe))

    unavailable_specs = [
        UnavailableEngineDescriptor(
            engine_id="image-manipulation-detector",
            category="image",
            display_name="Image Authenticity & Manipulation Detector",
            model_name="unavailable:no-image-model-deployed",
            model_version="0.0.0",
            correlation_group="visual-spatial",
            intended_task=(
                "Image upload format, size, magic-byte, and SHA-256 validation is active; "
                "automated manipulation inference is unavailable in this MVP."
            ),
            limitations=[
                "Automated synthetic/deepfake image detection is unavailable in this MVP release.",
                "Uploaded images are validated for safety only and are never given fake scores.",
            ],
        ),
        UnavailableEngineDescriptor(
            engine_id="video-deepfake-detector",
            category="video",
            display_name="Video Deepfake Detector",
            model_name="unavailable:no-video-pipeline-deployed",
            model_version="0.0.0",
            correlation_group="video-temporal",
            intended_task="Video deepfake inference is unavailable in this MVP release.",
            limitations=[
                "Video frame/temporal deepfake analysis is unavailable in this MVP release.",
            ],
        ),
        UnavailableEngineDescriptor(
            engine_id="audio-synthetic-detector",
            category="audio",
            display_name="Synthetic Voice & Audio Detector",
            model_name="unavailable:no-audio-pipeline-deployed",
            model_version="0.0.0",
            correlation_group="acoustic-spectral",
            intended_task="Synthetic speech analysis is unavailable in this MVP release.",
            limitations=[
                "Audio spectral/vocoder detection is unavailable in this MVP release.",
            ],
        ),
    ]
    for spec in unavailable_specs:
        registry.register(spec)
    return registry
