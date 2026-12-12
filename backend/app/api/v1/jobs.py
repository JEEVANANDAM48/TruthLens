from typing import Annotated

import httpx
from fastapi import APIRouter, Depends, HTTPException, status

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, get_current_user
from app.services.scan_service import ScanService

router = APIRouter(tags=["Jobs & Investigations"])


@router.get("/jobs/{job_id}")
async def get_job_status(
    job_id: str,
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> dict[str, object]:
    service = ScanService(settings)
    if not service.supabase.is_configured:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Job '{job_id}' was not found.",
        )
    try:
        report = await service.get_report_detail(scan_id=job_id, user_id=user.user_id)
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Failed to query job status from Supabase.",
        ) from exc
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Job '{job_id}' was not found.",
        )
    return {
        "job_id": report.scan_id,
        "status": report.status,
        "category": report.category,
        "generated_at": report.generated_at,
    }
