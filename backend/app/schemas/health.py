from datetime import datetime

from pydantic import BaseModel


class EngineCapability(BaseModel):
    engine_id: str
    category: str
    display_name: str
    model_name: str
    model_version: str
    phase: str
    status: str
    intended_task: str
    limitations: list[str]


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    environment: str
    timestamp: datetime
    supabase_configured: bool
    supabase_status: str
    engines_registered: int
    engines_active: int
