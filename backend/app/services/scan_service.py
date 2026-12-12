from app.core.config import Settings
from app.database.supabase_client import SupabaseServiceClient
from app.engines.registry import EngineRegistry, build_default_registry


class ScanService:
    """Coordinates scan validation, engine capability checks, and Supabase persistence."""

    def __init__(self, settings: Settings, registry: EngineRegistry | None = None) -> None:
        self.settings = settings
        self.registry = registry or build_default_registry()
        self.supabase = SupabaseServiceClient(settings)

    async def get_user_history(self, user_id: str) -> list[dict]:
        return await self.supabase.select_user_scans(user_id=user_id)

    async def get_report_detail(self, scan_id: str, user_id: str) -> dict | None:
        return await self.supabase.get_scan_with_report(scan_id=scan_id, user_id=user_id)
