from typing import Annotated

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, get_current_user
from app.database.supabase_client import SupabaseServiceClient

router = APIRouter(tags=["Profile"])


class ProfileUpdateRequest(BaseModel):
    retention_days: int = Field(..., ge=7, le=365)
    notify_high_risk: bool = True
    notify_weekly_digest: bool = False


@router.get("/profile")
async def get_profile(
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> dict[str, object]:
    client = SupabaseServiceClient(settings)
    if not client.is_configured:
        return {
            "id": user.user_id,
            "email": user.email,
            "retention_days": 90,
            "notify_high_risk": True,
            "notify_weekly_digest": False,
            "persisted": False,
        }
    try:
        profile = await client.get_profile(user_id=user.user_id, email=user.email)
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not load profile from Supabase.",
        ) from exc
    return {**(profile or {}), "persisted": True}


@router.patch("/profile")
async def update_profile(
    payload: ProfileUpdateRequest,
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> dict[str, object]:
    if payload.retention_days not in {7, 30, 90, 365}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="retention_days must be one of 7, 30, 90, or 365.",
        )
    client = SupabaseServiceClient(settings)
    if not client.is_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase service role key is not configured.",
        )
    try:
        updated = await client.update_profile(
            user_id=user.user_id,
            email=user.email,
            retention_days=payload.retention_days,
            notify_high_risk=payload.notify_high_risk,
            notify_weekly_digest=payload.notify_weekly_digest,
        )
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not update profile in Supabase.",
        ) from exc
    return {**(updated or {}), "persisted": True}
