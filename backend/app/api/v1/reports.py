from typing import Annotated

import httpx
from fastapi import APIRouter, Depends, HTTPException, status

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, get_current_user
from app.schemas.report import TrustReportSchema
from app.services.scan_service import ScanService

router = APIRouter(tags=["Reports"])


@router.get("/reports/{report_id}", response_model=TrustReportSchema)
async def get_report(
    report_id: str,
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> TrustReportSchema:
    service = ScanService(settings)
    if not service.supabase.is_configured:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Investigation report '{report_id}' was not found.",
        )
    try:
        record = await service.get_report_detail(scan_id=report_id, user_id=user.user_id)
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Failed to query investigation report from Supabase.",
        ) from exc

    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Investigation report '{report_id}' was not found.",
        )
    return record
