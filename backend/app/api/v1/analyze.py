from typing import Annotated

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, get_current_user
from app.schemas.analyze import TextAnalyzeRequest, URLAnalyzeRequest
from app.schemas.report import TrustReportSchema
from app.services.scan_service import ScanService
from app.utils.file_validation import FileValidationError, Modality, validate_upload_bytes
from app.utils.ssrf import UnsafeURLError, validate_public_url

router = APIRouter(prefix="/analyze", tags=["Analysis"])


async def _validate_and_report_unavailable_media(
    *,
    file: UploadFile,
    modality: Modality,
    settings: Settings,
) -> None:
    max_map = {
        "image": settings.max_image_bytes,
        "audio": settings.max_audio_bytes,
        "video": settings.max_video_bytes,
    }
    raw = await file.read(max_map[modality] + 1)
    try:
        validated = validate_upload_bytes(
            filename=file.filename or "upload",
            content=raw,
            modality=modality,
            max_bytes=max_map[modality],
        )
    except FileValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail={
            "message": (
                f"{modality.capitalize()} file passed security validation "
                f"({validated.detected_mime}), but automated {modality} inference is "
                "unavailable in this MVP release."
            ),
            "validated": True,
            "detected_mime": validated.detected_mime,
            "size_bytes": validated.size_bytes,
            "sha256_hash": validated.sha256_hash,
        },
    )


@router.post("/text", response_model=TrustReportSchema)
async def analyze_text(
    payload: TextAnalyzeRequest,
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> TrustReportSchema:
    service = ScanService(settings)
    return await service.run_text_analysis(
        user=user,
        content=payload.content,
        sender_context=payload.sender_context,
        source_channel=payload.source_channel,
    )


@router.post("/url", response_model=TrustReportSchema)
async def analyze_url(
    payload: URLAnalyzeRequest,
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> TrustReportSchema:
    try:
        validated = validate_public_url(payload.url, resolve_dns=True)
    except UnsafeURLError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    service = ScanService(settings)
    return await service.run_url_analysis(
        user=user,
        normalized_url=validated.normalized_url,
        hostname=validated.hostname,
        source_channel=payload.source_channel,
    )


@router.post("/image", status_code=status.HTTP_501_NOT_IMPLEMENTED)
async def analyze_image(
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    settings: Annotated[Settings, Depends(get_settings)],
    file: Annotated[UploadFile, File(...)],
) -> None:
    _ = user
    await _validate_and_report_unavailable_media(
        file=file,
        modality="image",
        settings=settings,
    )


@router.post("/video", status_code=status.HTTP_501_NOT_IMPLEMENTED)
async def analyze_video(
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    settings: Annotated[Settings, Depends(get_settings)],
    file: Annotated[UploadFile, File(...)],
) -> None:
    _ = user
    await _validate_and_report_unavailable_media(
        file=file,
        modality="video",
        settings=settings,
    )


@router.post("/audio", status_code=status.HTTP_501_NOT_IMPLEMENTED)
async def analyze_audio(
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    settings: Annotated[Settings, Depends(get_settings)],
    file: Annotated[UploadFile, File(...)],
) -> None:
    _ = user
    await _validate_and_report_unavailable_media(
        file=file,
        modality="audio",
        settings=settings,
    )
