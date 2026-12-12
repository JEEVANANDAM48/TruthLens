from typing import Literal

ScanCategory = Literal["image", "video", "audio", "text", "url"]
ScanStatus = Literal["queued", "processing", "completed", "failed", "inconclusive"]
EngineStatus = Literal["completed", "skipped", "unsupported", "failed", "inconclusive"]
RiskLevel = Literal["low", "moderate", "high", "critical", "inconclusive"]
SeverityLevel = Literal["info", "low", "moderate", "high", "critical"]
ProvenanceStatus = Literal["verified", "absent", "tampered", "unavailable"]
SourceChannel = Literal["web", "extension", "api"]
