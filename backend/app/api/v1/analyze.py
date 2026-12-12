from typing import Annotated

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import JSONResponse

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, get_current_user
from app.schemas.analyze import TextAnalyzeRequest, URLAnalyzeRequest
from app.schemas.report import AsyncJobSubmissionResponse, TrustReportSchema
from app.services.analysis_services import (
    AudioAnalysisService,
    ImageAnalysisService,
    VideoAnalysisService,
)
from app.services.scan_service import ScanService
from app.utils.file_validation import (
    FileValidationError,
    Modality,
    ValidatedUpload,
    inspect_image_integrity,
    inspect_video_metadata,
    validate_upload_bytes,
)
from app.utils.ssrf import UnsafeURLError, validate_public_url

router = APIRouter(prefix="/analyze", tags=["Analysis"])

ASYNC_SIZE_THRESHOLD_BYTES = 1_500_000


async def _read_and_validate_upload(
    *,
    file: UploadFile,
    modality: Modality,
    settings: Settings,
) -> tuple[bytes, ValidatedUpload]:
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
        if modality == "image":
            inspect_image_integrity(raw)
        elif modality == "video":
            inspect_video_metadata(raw, validated.extension)
    except FileValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    return raw, validated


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


@router.post("/image", response_model=TrustReportSchema)
async def analyze_image(
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    settings: Annotated[Settings, Depends(get_settings)],
    file: Annotated[UploadFile, File(...)],
) -> TrustReportSchema:
    raw, validated = await _read_and_validate_upload(
        file=file,
        modality="image",
        settings=settings,
    )
    service = ImageAnalysisService(settings)
    return await service.analyze(user=user, raw_bytes=raw, validated=validated)


@router.post("/video", response_model=TrustReportSchema | AsyncJobSubmissionResponse)
async def analyze_video(
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    settings: Annotated[Settings, Depends(get_settings)],
    file: Annotated[UploadFile, File(...)],
    async_job: Annotated[bool | None, Query()] = None,
) -> TrustReportSchema | JSONResponse:
    raw, validated = await _read_and_validate_upload(
        file=file,
        modality="video",
        settings=settings,
    )
    service = VideoAnalysisService(settings)
    run_async = async_job if async_job is not None else (len(raw) >= ASYNC_SIZE_THRESHOLD_BYTES)
    if run_async:
        job = service.submit_background_job(user=user, raw_bytes=raw, validated=validated)
        payload = AsyncJobSubmissionResponse(
            analysis_id=job.job_id,
            job_id=job.job_id,
            analysis_type="video",
            processing_status=job.processing_status,
            message=job.progress_message,
        )
        return JSONResponse(status_code=status.HTTP_202_ACCEPTED, content=payload.model_dump())

    return await service.analyze(user=user, raw_bytes=raw, validated=validated)


@router.post("/audio", response_model=TrustReportSchema | AsyncJobSubmissionResponse)
async def analyze_audio(
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    settings: Annotated[Settings, Depends(get_settings)],
    file: Annotated[UploadFile, File(...)],
    async_job: Annotated[bool | None, Query()] = None,
) -> TrustReportSchema | JSONResponse:
    raw, validated = await _read_and_validate_upload(
        file=file,
        modality="audio",
        settings=settings,
    )
    service = AudioAnalysisService(settings)
    run_async = async_job if async_job is not None else (len(raw) >= ASYNC_SIZE_THRESHOLD_BYTES)
    if run_async:
        job = service.submit_background_job(user=user, raw_bytes=raw, validated=validated)
        payload = AsyncJobSubmissionResponse(
            analysis_id=job.job_id,
            job_id=job.job_id,
            analysis_type="audio",
            processing_status=job.processing_status,
            message=job.progress_message,
        )
        return JSONResponse(status_code=status.HTTP_202_ACCEPTED, content=payload.model_dump())

    return await service.analyze(user=user, raw_bytes=raw, validated=validated)
