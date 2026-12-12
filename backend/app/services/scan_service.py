from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

import httpx

from app.core.config import Settings
from app.core.security import AuthenticatedUser
from app.database.supabase_client import SupabaseServiceClient
from app.engines.base import EngineInput
from app.engines.fusion import TrustFusionEngine
from app.engines.registry import EngineRegistry, build_default_registry
from app.schemas.common import ScanCategory, ScanStatus, SourceChannel
from app.schemas.report import EngineResultSchema, EvidenceItemSchema, TrustReportSchema
from app.utils.file_validation import ValidatedUpload


class ScanService:
    """Coordinates real engine execution, Trust Fusion synthesis, and Supabase persistence."""

    def __init__(self, settings: Settings, registry: EngineRegistry | None = None) -> None:
        self.settings = settings
        self.registry = registry or build_default_registry(settings=settings)
        self.fusion = TrustFusionEngine()
        self.supabase = SupabaseServiceClient(settings)

    async def run_text_analysis(
        self,
        *,
        user: AuthenticatedUser,
        content: str,
        sender_context: str | None,
        source_channel: SourceChannel,
    ) -> TrustReportSchema:
        scan_id = str(uuid4())
        snippet = content.strip().replace("\n", " ")[:72]
        title = f"Message check: {snippet}{'...' if len(content.strip()) > 72 else ''}"
        payload = EngineInput(
            scan_id=scan_id,
            category="text",
            text_content=content,
            metadata={"sender_context": sender_context or ""},
        )
        return await self.execute_and_store(
            scan_id=scan_id,
            user=user,
            category="text",
            title=title,
            input_summary=content[:240],
            target_url=None,
            source_channel=source_channel,
            payload=payload,
        )

    async def run_url_analysis(
        self,
        *,
        user: AuthenticatedUser,
        normalized_url: str,
        hostname: str,
        source_channel: SourceChannel,
    ) -> TrustReportSchema:
        scan_id = str(uuid4())
        title = f"URL check: {hostname}"
        payload = EngineInput(
            scan_id=scan_id,
            category="url",
            url=normalized_url,
        )
        return await self.execute_and_store(
            scan_id=scan_id,
            user=user,
            category="url",
            title=title,
            input_summary=normalized_url[:240],
            target_url=normalized_url,
            source_channel=source_channel,
            payload=payload,
        )

    async def execute_and_store(
        self,
        *,
        scan_id: str,
        user: AuthenticatedUser,
        category: ScanCategory,
        title: str,
        input_summary: str,
        target_url: str | None,
        source_channel: SourceChannel,
        payload: EngineInput,
        uploaded_file: ValidatedUpload | None = None,
    ) -> TrustReportSchema:
        engines = self.registry.get_active_by_category(category)
        results = [await engine.analyze(payload) for engine in engines]
        fused = self.fusion.fuse(expected_engine_count=max(1, len(engines)), results=results)

        now = datetime.now(UTC)
        if any(r.status == "failed" for r in results) and not any(
            r.status == "completed" for r in results
        ):
            scan_status: ScanStatus = "failed"
        elif fused.risk_level == "inconclusive":
            scan_status = "inconclusive"
        else:
            scan_status = "completed"

        engine_schemas: list[EngineResultSchema] = []
        engine_rows: list[dict[str, Any]] = []
        evidence_schemas: list[EvidenceItemSchema] = []
        evidence_rows: list[dict[str, Any]] = []

        for res in results:
            det_id = str(uuid4())
            per_engine_ev: list[EvidenceItemSchema] = []
            for sig in res.evidence:
                ev_id = str(uuid4())
                ev_schema = EvidenceItemSchema(
                    id=ev_id,
                    severity=sig.severity,
                    indicator_type=sig.indicator_type,
                    title=sig.title,
                    description=sig.description,
                    region_or_timestamp=sig.region_or_timestamp,
                )
                per_engine_ev.append(ev_schema)
                evidence_schemas.append(ev_schema)
                evidence_rows.append(
                    {
                        "id": ev_id,
                        "scan_id": scan_id,
                        "detection_result_id": det_id,
                        "severity": sig.severity,
                        "indicator_type": sig.indicator_type,
                        "title": sig.title,
                        "description": sig.description,
                        "region_or_timestamp": sig.region_or_timestamp,
                    }
                )

            engine_schemas.append(
                EngineResultSchema(
                    engine_id=res.engine_id,
                    engine_version=res.engine_version,
                    model_name=res.model_name,
                    status=res.status,
                    risk_score=res.risk_score,
                    model_confidence=res.model_confidence,
                    summary=res.summary,
                    limitations="; ".join(res.limitations) if res.limitations else None,
                    latency_ms=res.latency_ms,
                    evidence=per_engine_ev,
                )
            )
            engine_rows.append(
                {
                    "id": det_id,
                    "scan_id": scan_id,
                    "engine_id": res.engine_id,
                    "engine_version": res.engine_version,
                    "model_name": res.model_name,
                    "status": res.status,
                    "risk_score": res.risk_score,
                    "model_confidence": res.model_confidence,
                    "summary": res.summary,
                    "limitations": "; ".join(res.limitations) if res.limitations else None,
                    "latency_ms": res.latency_ms,
                }
            )

        file_row: dict[str, Any] | None = None
        if uploaded_file is not None:
            file_row = {
                "id": str(uuid4()),
                "scan_id": scan_id,
                "user_id": user.user_id,
                "storage_bucket": self.settings.supabase_storage_bucket,
                "storage_path": f"{user.user_id}/{scan_id}/{uploaded_file.filename}",
                "original_filename": uploaded_file.filename,
                "declared_mime": uploaded_file.detected_mime,
                "detected_mime": uploaded_file.detected_mime,
                "size_bytes": uploaded_file.size_bytes,
                "sha256_hash": uploaded_file.sha256_hash,
            }

        persisted = False
        persistence_note: str | None = None
        if self.supabase.is_configured:
            try:
                await self.supabase.persist_scan_bundle(
                    scan_row={
                        "id": scan_id,
                        "user_id": user.user_id,
                        "category": category,
                        "status": scan_status,
                        "title": title[:240],
                        "input_summary": input_summary,
                        "target_url": target_url,
                        "source_channel": source_channel,
                        "completed_at": now.isoformat(),
                    },
                    engine_rows=engine_rows,
                    evidence_rows=evidence_rows,
                    report_row={
                        "scan_id": scan_id,
                        "user_id": user.user_id,
                        "risk_level": fused.risk_level,
                        "overall_risk_score": fused.overall_risk_score,
                        "model_confidence": fused.model_confidence,
                        "provenance_status": fused.provenance_status,
                        "summary": fused.summary,
                        "explanation": fused.explanation,
                        "recommended_actions": fused.recommended_actions,
                        "limitations": fused.limitations,
                        "fusion_version": fused.fusion_version,
                        "generated_at": now.isoformat(),
                    },
                    user_email=user.email,
                    uploaded_file_row=file_row,
                )
                persisted = True
            except httpx.HTTPError:
                persistence_note = (
                    "Report generated, but Supabase database write failed "
                    "(verify initial SQL schema migration has been applied)."
                )
        else:
            persistence_note = (
                "Report generated live. Configure SUPABASE_SERVICE_ROLE_KEY on the backend "
                "and apply the SQL migration to save investigations to History."
            )

        return TrustReportSchema(
            scan_id=scan_id,
            title=title[:240],
            category=category,
            status=scan_status,
            risk_level=fused.risk_level,
            overall_risk_score=fused.overall_risk_score,
            model_confidence=fused.model_confidence,
            provenance_status=fused.provenance_status,
            summary=fused.summary,
            explanation=fused.explanation,
            recommended_actions=fused.recommended_actions,
            limitations=fused.limitations,
            engine_results=engine_schemas,
            evidence_items=evidence_schemas,
            fusion_version=fused.fusion_version,
            generated_at=now,
            persisted=persisted,
            persistence_note=persistence_note,
        )

    async def get_user_history(self, user_id: str) -> list[dict[str, Any]]:
        rows = await self.supabase.select_user_scans(user_id=user_id)
        normalized: list[dict[str, Any]] = []
        for row in rows:
            rep = row.get("trust_reports")
            rep_obj = (
                rep[0]
                if isinstance(rep, list) and rep
                else (rep if isinstance(rep, dict) else {})
            )
            normalized.append(
                {
                    "id": row["id"],
                    "category": row["category"],
                    "status": row["status"],
                    "title": row["title"],
                    "input_summary": row.get("input_summary"),
                    "source_channel": row.get("source_channel", "web"),
                    "created_at": row["created_at"],
                    "completed_at": row.get("completed_at"),
                    "risk_level": rep_obj.get("risk_level"),
                    "overall_risk_score": rep_obj.get("overall_risk_score"),
                }
            )
        return normalized

    async def get_report_detail(self, scan_id: str, user_id: str) -> TrustReportSchema | None:
        row = await self.supabase.get_scan_with_report(scan_id=scan_id, user_id=user_id)
        if not row:
            return None
        rep_raw = row.get("trust_reports")
        rep = (
            rep_raw[0]
            if isinstance(rep_raw, list) and rep_raw
            else (rep_raw if isinstance(rep_raw, dict) else None)
        )
        if not rep:
            return None

        ev_rows = row.get("evidence_items") or []
        det_rows = row.get("detection_results") or []
        evidence_schemas = [
            EvidenceItemSchema(
                id=str(ev["id"]),
                severity=ev["severity"],
                indicator_type=ev["indicator_type"],
                title=ev["title"],
                description=ev["description"],
                region_or_timestamp=ev.get("region_or_timestamp"),
            )
            for ev in ev_rows
        ]
        engine_schemas = [
            EngineResultSchema(
                engine_id=det["engine_id"],
                engine_version=det["engine_version"],
                model_name=det["model_name"],
                status=det["status"],
                risk_score=det.get("risk_score"),
                model_confidence=det.get("model_confidence"),
                summary=det["summary"],
                limitations=det.get("limitations"),
                latency_ms=det.get("latency_ms"),
                evidence=[],
            )
            for det in det_rows
        ]
        return TrustReportSchema(
            scan_id=str(row["id"]),
            title=row["title"],
            category=row["category"],
            status=row["status"],
            risk_level=rep["risk_level"],
            overall_risk_score=rep.get("overall_risk_score"),
            model_confidence=rep.get("model_confidence"),
            provenance_status=rep.get("provenance_status", "unavailable"),
            summary=rep["summary"],
            explanation=rep["explanation"],
            recommended_actions=rep.get("recommended_actions") or [],
            limitations=rep.get("limitations") or [],
            engine_results=engine_schemas,
            evidence_items=evidence_schemas,
            fusion_version=rep.get("fusion_version", "1.0.0"),
            generated_at=rep["generated_at"],
            persisted=True,
        )

    async def delete_scan(self, scan_id: str, user_id: str) -> bool:
        return await self.supabase.delete_user_scan(scan_id=scan_id, user_id=user_id)
