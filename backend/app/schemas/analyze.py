from pydantic import BaseModel, Field

from app.schemas.common import SourceChannel


class TextAnalyzeRequest(BaseModel):
    content: str = Field(..., min_length=10, max_length=20000)
    sender_context: str | None = Field(default=None, max_length=500)
    source_channel: SourceChannel = "web"


class URLAnalyzeRequest(BaseModel):
    url: str = Field(..., min_length=8, max_length=2048)
    source_channel: SourceChannel = "web"


class FeedbackRequest(BaseModel):
    scan_id: str = Field(..., min_length=1, max_length=128)
    verdict_helpful: bool
    reported_issue: str | None = Field(
        default=None,
        pattern="^(false_positive|false_negative|unclear_explanation|bug|other)$",
    )
    notes: str | None = Field(default=None, max_length=2000)


class AnalysisPendingResponse(BaseModel):
    status: str
    category: str
    message: str
    validated_input: dict[str, object]
    phase_target: str
