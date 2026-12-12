from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field, computed_field

from app.schemas.common import (
    EngineStatus,
    ProvenanceStatus,
    RiskLevel,
    ScanCategory,
    ScanStatus,
    SeverityLevel,
)


class EvidenceItemSchema(BaseModel):
    id: str
    severity: SeverityLevel
    indicator_type: str
    title: str
    description: str
    region_or_timestamp: dict[str, Any] | None = None


class EngineResultSchema(BaseModel):
    engine_id: str
    engine_version: str
    model_name: str
    status: EngineStatus
    risk_score: float | None = Field(default=None, ge=0.0, le=100.0)
    model_confidence: float | None = Field(default=None, ge=0.0, le=1.0)
    summary: str
    limitations: str | None = None
    latency_ms: int | None = Field(default=None, ge=0)
    evidence: list[EvidenceItemSchema] = Field(default_factory=list)


class TrustReportSchema(BaseModel):
    scan_id: str
    title: str
    category: ScanCategory
    status: ScanStatus
    risk_level: RiskLevel
    overall_risk_score: float | None = Field(default=None, ge=0.0, le=100.0)
    model_confidence: float | None = Field(default=None, ge=0.0, le=1.0)
    provenance_status: ProvenanceStatus
    summary: str
    explanation: str
    recommended_actions: list[str]
    limitations: list[str]
    engine_results: list[EngineResultSchema]
    evidence_items: list[EvidenceItemSchema]
    fusion_version: str
    generated_at: datetime
    persisted: bool = False
    persistence_note: str | None = None

    # Shared unified analysis response aliases
    @computed_field  # type: ignore[prop-decorator]
    @property
    def analysis_id(self) -> str:
        return self.scan_id

    @computed_field  # type: ignore[prop-decorator]
    @property
    def analysis_type(self) -> ScanCategory:
        return self.category

    @computed_field  # type: ignore[prop-decorator]
    @property
    def classification(self) -> RiskLevel:
        return self.risk_level

    @computed_field  # type: ignore[prop-decorator]
    @property
    def risk_score(self) -> float | None:
        return self.overall_risk_score

    @computed_field  # type: ignore[prop-decorator]
    @property
    def model_name(self) -> str:
        if self.engine_results:
            return self.engine_results[0].model_name
        return "truthlens:fusion"

    @computed_field  # type: ignore[prop-decorator]
    @property
    def evidence(self) -> list[EvidenceItemSchema]:
        return self.evidence_items

    @computed_field  # type: ignore[prop-decorator]
    @property
    def recommendations(self) -> list[str]:
        return self.recommended_actions

    @computed_field  # type: ignore[prop-decorator]
    @property
    def processing_status(self) -> ScanStatus:
        return self.status


class AsyncJobSubmissionResponse(BaseModel):
    analysis_id: str
    job_id: str
    analysis_type: ScanCategory
    processing_status: ScanStatus
    message: str


class JobStatusResponse(BaseModel):
    analysis_id: str
    job_id: str
    analysis_type: ScanCategory
    processing_status: ScanStatus
    progress_message: str
    error_message: str | None = None
    report: TrustReportSchema | None = None
