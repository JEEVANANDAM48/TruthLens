from typing import Annotated

import httpx
from fastapi import APIRouter, Depends, HTTPException, status

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, get_current_user
from app.services.scan_service import ScanService

router = APIRouter(tags=["History"])


@router.get("/history")
async def get_history(
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> dict[str, object]:
    service = ScanService(settings)
    if not service.supabase.is_configured:
        return {
            "items": [],
            "count": 0,
            "supabase_admin_configured": False,
        }
    try:
        items = await service.get_user_history(user_id=user.user_id)
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database history query failed. Ensure schema migrations are applied.",
        ) from exc

    return {
        "items": items,
        "count": len(items),
        "supabase_admin_configured": True,
    }


@router.delete("/history/{scan_id}", status_code=status.HTTP_200_OK)
async def delete_history_item(
    scan_id: str,
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> dict[str, object]:
    service = ScanService(settings)
    if not service.supabase.is_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database persistence is not configured.",
        )
    deleted = await service.delete_scan(scan_id=scan_id, user_id=user.user_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Scan '{scan_id}' was not found.",
        )
    return {"deleted": True, "scan_id": scan_id}
