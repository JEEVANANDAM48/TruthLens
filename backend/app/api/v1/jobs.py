from typing import Annotated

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
    scan = await service.get_report_detail(scan_id=job_id, user_id=user.user_id)
    if not scan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Job '{job_id}' was not found.",
        )
    return {
        "job_id": scan["id"],
        "status": scan["status"],
        "category": scan["category"],
        "created_at": scan["created_at"],
        "completed_at": scan.get("completed_at"),
    }
