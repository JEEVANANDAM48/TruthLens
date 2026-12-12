from app.core.config import Settings
from app.engines.audio_deepfake_engine import AudioDeepfakeEngine
from app.engines.base import BaseDetectionEngine
from app.engines.image_deepfake_engine import ImageDeepfakeEngine
from app.engines.text_scam_engine import TextScamRuleEngine
from app.engines.url_threat_engine import UrlThreatEngine
from app.engines.video_deepfake_engine import VideoDeepfakeEngine
from app.schemas.common import ScanCategory
from app.schemas.health import EngineCapability


class EngineRegistry:
    """Central catalog of registered detection engines and their live readiness."""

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


def build_default_registry(
    *,
    settings: Settings | None = None,
    enable_live_url_probe: bool = True,
) -> EngineRegistry:
    """Build the TruthLens engine manifest with all 5 active detection engines."""
    registry = EngineRegistry()
    image_engine = ImageDeepfakeEngine(settings=settings)
    registry.register(TextScamRuleEngine())
    registry.register(UrlThreatEngine(enable_live_probe=enable_live_url_probe))
    registry.register(image_engine)
    registry.register(VideoDeepfakeEngine(settings=settings, image_engine=image_engine))
    registry.register(AudioDeepfakeEngine(settings=settings))
    return registry
