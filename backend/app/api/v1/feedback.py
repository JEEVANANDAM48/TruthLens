from typing import Annotated

import httpx
from fastapi import APIRouter, Depends, HTTPException, status

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, get_current_user
from app.database.supabase_client import SupabaseServiceClient
from app.schemas.analyze import FeedbackRequest

router = APIRouter(tags=["Feedback"])


@router.post("/feedback", status_code=status.HTTP_201_CREATED)
async def submit_feedback(
    payload: FeedbackRequest,
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> dict[str, object]:
    client = SupabaseServiceClient(settings)
    if not client.is_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase service role key is not configured; feedback cannot be saved.",
        )
    try:
        saved = await client.create_feedback(
            scan_id=payload.scan_id,
            user_id=user.user_id,
            verdict_helpful=payload.verdict_helpful,
            reported_issue=payload.reported_issue,
            notes=payload.notes,
        )
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database error while saving feedback.",
        ) from exc

    if not saved:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Scan '{payload.scan_id}' was not found for this account.",
        )
    return {"accepted": True, "scan_id": payload.scan_id}
