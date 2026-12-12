from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field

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
