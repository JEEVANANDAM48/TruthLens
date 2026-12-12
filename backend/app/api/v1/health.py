from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.database.supabase_client import SupabaseServiceClient
from app.engines.registry import EngineRegistry, build_default_registry
from app.schemas.health import EngineCapability, HealthResponse

router = APIRouter(tags=["System & Health"])


def get_engine_registry(
    settings: Annotated[Settings, Depends(get_settings)],
) -> EngineRegistry:
    return build_default_registry(settings=settings)


@router.get("/health", response_model=HealthResponse)
async def health_check(
    settings: Annotated[Settings, Depends(get_settings)],
    registry: Annotated[EngineRegistry, Depends(get_engine_registry)],
) -> HealthResponse:
    supabase = SupabaseServiceClient(settings)
    _, supabase_status = await supabase.check_connectivity()
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.app_version,
        environment=settings.env,
        timestamp=datetime.now(UTC),
        supabase_configured=settings.supabase_configured,
        supabase_status=supabase_status,
        engines_registered=registry.total_count,
        engines_active=registry.active_count,
    )


@router.get("/engines", response_model=list[EngineCapability])
async def list_engines(
    registry: Annotated[EngineRegistry, Depends(get_engine_registry)],
) -> list[EngineCapability]:
    """Return all registered detection engines and their live readiness."""
    return registry.list_capabilities()
