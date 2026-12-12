from typing import Annotated

from fastapi import APIRouter, Depends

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
    items = await service.get_user_history(user_id=user.user_id)
    return {
        "items": items,
        "count": len(items),
        "supabase_configured": service.supabase.is_configured,
    }
