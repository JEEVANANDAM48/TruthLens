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

    def _headers(self, *, prefer: str | None = None) -> dict[str, str]:
        headers = {
            "apikey": self._service_key,
            "Authorization": f"Bearer {self._service_key}",
            "Content-Type": "application/json",
        }
        if prefer:
            headers["Prefer"] = prefer
        return headers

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

    async def ensure_profile(self, *, user_id: str, email: str | None) -> None:
        if not self.is_configured:
            return
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.post(
                f"{self._url}/rest/v1/profiles",
                headers=self._headers(prefer="resolution=ignore-duplicates"),
                json={"id": user_id, "email": email or ""},
            )
            resp.raise_for_status()

    async def persist_scan_bundle(
        self,
        *,
        scan_row: dict[str, Any],
        engine_rows: list[dict[str, Any]],
        evidence_rows: list[dict[str, Any]],
        report_row: dict[str, Any],
        user_email: str | None,
        uploaded_file_row: dict[str, Any] | None = None,
    ) -> None:
        """Persist scan, file metadata, detection results, evidence items, and trust report."""
        if not self.is_configured:
            raise RuntimeError("Supabase service role key is not configured.")

        await self.ensure_profile(user_id=str(scan_row["user_id"]), email=user_email)

        async with httpx.AsyncClient(timeout=10.0) as client:
            r_scan = await client.post(
                f"{self._url}/rest/v1/scans",
                headers=self._headers(prefer="return=minimal"),
                json=scan_row,
            )
            r_scan.raise_for_status()

            if uploaded_file_row is not None:
                r_file = await client.post(
                    f"{self._url}/rest/v1/uploaded_files",
                    headers=self._headers(prefer="return=minimal"),
                    json=uploaded_file_row,
                )
                r_file.raise_for_status()

            if engine_rows:
                r_det = await client.post(
                    f"{self._url}/rest/v1/detection_results",
                    headers=self._headers(prefer="return=minimal"),
                    json=engine_rows,
                )
                r_det.raise_for_status()

            if evidence_rows:
                r_ev = await client.post(
                    f"{self._url}/rest/v1/evidence_items",
                    headers=self._headers(prefer="return=minimal"),
                    json=evidence_rows,
                )
                r_ev.raise_for_status()

            r_rep = await client.post(
                f"{self._url}/rest/v1/trust_reports",
                headers=self._headers(prefer="return=minimal"),
                json=report_row,
            )
            r_rep.raise_for_status()

    async def select_user_scans(self, user_id: str, limit: int = 50) -> list[dict[str, Any]]:
        if not self.is_configured:
            return []
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(
                f"{self._url}/rest/v1/scans",
                headers=self._headers(),
                params={
                    "user_id": f"eq.{user_id}",
                    "select": (
                        "id,category,status,title,input_summary,source_channel,"
                        "created_at,completed_at,trust_reports(risk_level,overall_risk_score)"
                    ),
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

    async def delete_user_scan(self, scan_id: str, user_id: str) -> bool:
        if not self.is_configured:
            return False
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.delete(
                f"{self._url}/rest/v1/scans",
                headers=self._headers(prefer="return=representation"),
                params={"id": f"eq.{scan_id}", "user_id": f"eq.{user_id}"},
            )
            resp.raise_for_status()
            deleted = resp.json()
            return isinstance(deleted, list) and len(deleted) > 0

    async def create_feedback(
        self,
        *,
        scan_id: str,
        user_id: str,
        verdict_helpful: bool,
        reported_issue: str | None,
        notes: str | None,
    ) -> bool:
        if not self.is_configured:
            return False
        async with httpx.AsyncClient(timeout=8.0) as client:
            # Verify scan ownership first
            check = await client.get(
                f"{self._url}/rest/v1/scans",
                headers=self._headers(),
                params={"id": f"eq.{scan_id}", "user_id": f"eq.{user_id}", "select": "id"},
            )
            check.raise_for_status()
            if not check.json():
                return False

            resp = await client.post(
                f"{self._url}/rest/v1/feedback",
                headers=self._headers(prefer="return=minimal"),
                json={
                    "scan_id": scan_id,
                    "user_id": user_id,
                    "verdict_helpful": verdict_helpful,
                    "reported_issue": reported_issue,
                    "notes": notes,
                },
            )
            resp.raise_for_status()
            return True

    async def get_profile(self, user_id: str, email: str | None) -> dict[str, Any] | None:
        if not self.is_configured:
            return None
        await self.ensure_profile(user_id=user_id, email=email)
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(
                f"{self._url}/rest/v1/profiles",
                headers=self._headers(),
                params={"id": f"eq.{user_id}", "limit": "1"},
            )
            resp.raise_for_status()
            rows = resp.json()
            return rows[0] if isinstance(rows, list) and rows else None

    async def update_profile(
        self,
        *,
        user_id: str,
        email: str | None,
        retention_days: int,
        notify_high_risk: bool,
        notify_weekly_digest: bool,
    ) -> dict[str, Any] | None:
        if not self.is_configured:
            return None
        await self.ensure_profile(user_id=user_id, email=email)
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.patch(
                f"{self._url}/rest/v1/profiles",
                headers=self._headers(prefer="return=representation"),
                params={"id": f"eq.{user_id}"},
                json={
                    "retention_days": retention_days,
                    "notify_high_risk": notify_high_risk,
                    "notify_weekly_digest": notify_weekly_digest,
                },
            )
            resp.raise_for_status()
            rows = resp.json()
            return rows[0] if isinstance(rows, list) and rows else None
