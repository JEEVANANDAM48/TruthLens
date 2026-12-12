from typing import Any

import httpx

from app.core.config import Settings


class SupabaseServiceClient:
    """Server-side Supabase PostgREST & Storage client using the service role key."""

    def __init__(self, settings: Settings) -> None:
        self._url = settings.supabase_url.rstrip("/")
        self._public_key = settings.supabase_public_key
        self._service_key = settings.supabase_service_role_key
        self._bucket = settings.supabase_storage_bucket

    @property
    def is_configured(self) -> bool:
        return bool(self._url and self._service_key)

    def _headers(self) -> dict[str, str]:
        return {
            "apikey": self._service_key,
            "Authorization": f"Bearer {self._service_key}",
            "Content-Type": "application/json",
        }

    async def check_connectivity(self) -> tuple[bool, str]:
        """Verify Supabase REST endpoint reachability without exposing credentials."""
        if not self._url:
            return False, "not_configured"
        api_key = self._service_key or self._public_key
        try:
            async with httpx.AsyncClient(timeout=4.0) as client:
                response = await client.get(
                    f"{self._url}/auth/v1/health",
                    headers={"apikey": api_key} if api_key else {},
                )
            if response.status_code < 500:
                return True, "reachable"
            return False, f"http_{response.status_code}"
        except httpx.HTTPError:
            return False, "unreachable"

    async def select_user_scans(self, user_id: str, limit: int = 50) -> list[dict[str, Any]]:
        if not self.is_configured:
            return []
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(
                f"{self._url}/rest/v1/scans",
                headers=self._headers(),
                params={
                    "user_id": f"eq.{user_id}",
                    "order": "created_at.desc",
                    "limit": str(limit),
                },
            )
            resp.raise_for_status()
            data = resp.json()
            return data if isinstance(data, list) else []

    async def get_scan_with_report(self, scan_id: str, user_id: str) -> dict[str, Any] | None:
        if not self.is_configured:
            return None
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(
                f"{self._url}/rest/v1/scans",
                headers=self._headers(),
                params={
                    "id": f"eq.{scan_id}",
                    "user_id": f"eq.{user_id}",
                    "select": "*,trust_reports(*),detection_results(*),evidence_items(*)",
                },
            )
            resp.raise_for_status()
            rows = resp.json()
            if isinstance(rows, list) and rows:
                return rows[0]
            return None
