import asyncio
from collections.abc import Coroutine
from dataclasses import dataclass, field
from threading import Lock
from typing import Any
from uuid import uuid4

from app.core.config import Settings
from app.core.security import AuthenticatedUser
from app.engines.base import EngineInput
from app.schemas.common import ScanCategory, ScanStatus, SourceChannel
from app.schemas.report import JobStatusResponse, TrustReportSchema
from app.services.scan_service import ScanService
from app.utils.file_validation import ValidatedUpload


@dataclass
class BackgroundJobRecord:
    job_id: str
    user_id: str
    analysis_type: ScanCategory
    processing_status: ScanStatus
    progress_message: str
    error_message: str | None = None
    report: TrustReportSchema | None = None
    task: asyncio.Task[Any] | None = field(default=None, repr=False)


class BackgroundJobManager:
    """In-process async job tracker for longer video & audio analysis tasks."""

    def __init__(self) -> None:
        self._jobs: dict[str, BackgroundJobRecord] = {}
        self._lock = Lock()

    def submit(
        self,
        *,
        job_id: str,
        user_id: str,
        analysis_type: ScanCategory,
        progress_message: str,
        coro_factory: Any,
    ) -> BackgroundJobRecord:
        record = BackgroundJobRecord(
            job_id=job_id,
            user_id=user_id,
            analysis_type=analysis_type,
            processing_status="queued",
            progress_message=progress_message,
        )
        with self._lock:
            self._jobs[job_id] = record

        async def _runner() -> None:
            record.processing_status = "processing"
            record.progress_message = f"Running {analysis_type} detection pipeline..."
            try:
                coro: Coroutine[Any, Any, TrustReportSchema] = coro_factory()
                report = await coro
                record.report = report
                record.processing_status = report.status
                record.progress_message = "Analysis complete."
            except Exception as exc:
                record.processing_status = "failed"
                record.error_message = str(exc)
                record.progress_message = "Analysis failed."

        record.task = asyncio.create_task(_runner())
        return record

    def get_job(self, job_id: str, user_id: str) -> JobStatusResponse | None:
        with self._lock:
            rec = self._jobs.get(job_id)
        if not rec or rec.user_id != user_id:
            return None
        return JobStatusResponse(
            analysis_id=rec.job_id,
            job_id=rec.job_id,
            analysis_type=rec.analysis_type,
            processing_status=rec.processing_status,
            progress_message=rec.progress_message,
            error_message=rec.error_message,
            report=rec.report,
        )

    def get_completed_report(self, scan_id: str, user_id: str) -> TrustReportSchema | None:
        with self._lock:
            rec = self._jobs.get(scan_id)
        if not rec or rec.user_id != user_id:
            return None
        return rec.report


JOB_MANAGER = BackgroundJobManager()


class ImageAnalysisService:
    """Modular image analysis service connecting validation, ViT model, Fusion, and storage."""

    def __init__(self, settings: Settings, scan_service: ScanService | None = None) -> None:
        self.settings = settings
        self.scan_service = scan_service or ScanService(settings)

    async def analyze(
        self,
        *,
        user: AuthenticatedUser,
        raw_bytes: bytes,
        validated: ValidatedUpload,
        source_channel: SourceChannel = "web",
    ) -> TrustReportSchema:
        scan_id = str(uuid4())
        payload = EngineInput(
            scan_id=scan_id,
            category="image",
            file_bytes=raw_bytes,
            mime_type=validated.detected_mime,
            metadata={"filename": validated.filename, "extension": validated.extension},
        )
        return await self.scan_service.execute_and_store(
            scan_id=scan_id,
            user=user,
            category="image",
            title=f"Image check: {validated.filename}",
            input_summary=(
                f"{validated.filename} ({validated.detected_mime}, {validated.size_bytes} bytes)"
            ),
            target_url=None,
            source_channel=source_channel,
            payload=payload,
            uploaded_file=validated,
        )


class VideoAnalysisService:
    """Modular video analysis service extracting keyframes and aggregating visual results."""

    def __init__(self, settings: Settings, scan_service: ScanService | None = None) -> None:
        self.settings = settings
        self.scan_service = scan_service or ScanService(settings)

    async def analyze(
        self,
        *,
        user: AuthenticatedUser,
        raw_bytes: bytes,
        validated: ValidatedUpload,
        source_channel: SourceChannel = "web",
        scan_id: str | None = None,
    ) -> TrustReportSchema:
        sid = scan_id or str(uuid4())
        payload = EngineInput(
            scan_id=sid,
            category="video",
            file_bytes=raw_bytes,
            mime_type=validated.detected_mime,
            metadata={"filename": validated.filename, "extension": validated.extension},
        )
        return await self.scan_service.execute_and_store(
            scan_id=sid,
            user=user,
            category="video",
            title=f"Video check: {validated.filename}",
            input_summary=(
                f"{validated.filename} ({validated.detected_mime}, {validated.size_bytes} bytes)"
            ),
            target_url=None,
            source_channel=source_channel,
            payload=payload,
            uploaded_file=validated,
        )

    def submit_background_job(
        self,
        *,
        user: AuthenticatedUser,
        raw_bytes: bytes,
        validated: ValidatedUpload,
        source_channel: SourceChannel = "web",
    ) -> BackgroundJobRecord:
        scan_id = str(uuid4())
        return JOB_MANAGER.submit(
            job_id=scan_id,
            user_id=user.user_id,
            analysis_type="video",
            progress_message="Queued video keyframe extraction and analysis.",
            coro_factory=lambda: self.analyze(
                user=user,
                raw_bytes=raw_bytes,
                validated=validated,
                source_channel=source_channel,
                scan_id=scan_id,
            ),
        )


class AudioAnalysisService:
    """Modular audio analysis service running acoustic synthetic-speech detection."""

    def __init__(self, settings: Settings, scan_service: ScanService | None = None) -> None:
        self.settings = settings
        self.scan_service = scan_service or ScanService(settings)

    async def analyze(
        self,
        *,
        user: AuthenticatedUser,
        raw_bytes: bytes,
        validated: ValidatedUpload,
        source_channel: SourceChannel = "web",
        scan_id: str | None = None,
    ) -> TrustReportSchema:
        sid = scan_id or str(uuid4())
        payload = EngineInput(
            scan_id=sid,
            category="audio",
            file_bytes=raw_bytes,
            mime_type=validated.detected_mime,
            metadata={"filename": validated.filename, "extension": validated.extension},
        )
        return await self.scan_service.execute_and_store(
            scan_id=sid,
            user=user,
            category="audio",
            title=f"Audio check: {validated.filename}",
            input_summary=(
                f"{validated.filename} ({validated.detected_mime}, {validated.size_bytes} bytes)"
            ),
            target_url=None,
            source_channel=source_channel,
            payload=payload,
            uploaded_file=validated,
        )

    def submit_background_job(
        self,
        *,
        user: AuthenticatedUser,
        raw_bytes: bytes,
        validated: ValidatedUpload,
        source_channel: SourceChannel = "web",
    ) -> BackgroundJobRecord:
        scan_id = str(uuid4())
        return JOB_MANAGER.submit(
            job_id=scan_id,
            user_id=user.user_id,
            analysis_type="audio",
            progress_message="Queued audio preprocessing and synthetic-voice analysis.",
            coro_factory=lambda: self.analyze(
                user=user,
                raw_bytes=raw_bytes,
                validated=validated,
                source_channel=source_channel,
                scan_id=scan_id,
            ),
        )
