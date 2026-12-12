from typing import Annotated

import httpx
from fastapi import APIRouter, Depends, HTTPException, status

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, get_current_user
from app.schemas.report import JobStatusResponse
from app.services.analysis_services import JOB_MANAGER
from app.services.scan_service import ScanService

router = APIRouter(tags=["Jobs & Investigations"])


@router.get("/jobs/{job_id}", response_model=JobStatusResponse)
async def get_job_status(
    job_id: str,
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> JobStatusResponse:
    in_mem = JOB_MANAGER.get_job(job_id, user.user_id)
    if in_mem is not None:
        return in_mem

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
    return JobStatusResponse(
        analysis_id=report.scan_id,
        job_id=report.scan_id,
        analysis_type=report.category,
        processing_status=report.status,
        progress_message="Analysis complete.",
        report=report,
    )
