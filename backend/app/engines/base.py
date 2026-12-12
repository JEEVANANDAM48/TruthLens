from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any

from app.schemas.common import EngineStatus, ProvenanceStatus, ScanCategory, SeverityLevel


@dataclass(frozen=True)
class EvidenceSignal:
    """Single forensic evidence item emitted by a detection engine."""

    severity: SeverityLevel
    indicator_type: str
    title: str
    description: str
    region_or_timestamp: dict[str, Any] | None = None


@dataclass(frozen=True)
class EngineInput:
    """Normalized payload passed into a detection engine."""

    scan_id: str
    category: ScanCategory
    text_content: str | None = None
    url: str | None = None
    file_bytes: bytes | None = None
    mime_type: str | None = None
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass(frozen=True)
class EngineResult:
    """
    Standardized detection engine output.

    risk_score (0..100) represents estimated manipulation/threat risk.
    model_confidence (0..1) represents calibrated evidentiary certainty.
    These two metrics MUST remain separate.
    """

    engine_id: str
    engine_version: str
    model_name: str
    correlation_group: str
    reliability_weight: float
    status: EngineStatus
    risk_score: float | None
    model_confidence: float | None
    summary: str
    limitations: list[str] = field(default_factory=list)
    evidence: list[EvidenceSignal] = field(default_factory=list)
    provenance_status: ProvenanceStatus | None = None
    latency_ms: int = 0


class BaseDetectionEngine(ABC):
    """Common interface implemented by every TruthLens detection engine."""

    engine_id: str
    category: ScanCategory
    display_name: str
    model_name: str
    model_version: str
    correlation_group: str
    reliability_weight: float = 1.0
    phase: str = "phase2"
    active: bool = False
    intended_task: str = ""
    limitations: list[str] = []

    @abstractmethod
    async def analyze(self, payload: EngineInput) -> EngineResult:
        """Run detection on payload and return a structured EngineResult."""
