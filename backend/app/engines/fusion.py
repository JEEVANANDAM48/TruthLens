from collections import defaultdict
from dataclasses import dataclass

from app.engines.base import EngineResult, EvidenceSignal
from app.schemas.common import ProvenanceStatus, RiskLevel


@dataclass(frozen=True)
class TrustFusionReport:
    """Synthesized forensic verdict produced by TrustFusionEngine."""

    risk_level: RiskLevel
    overall_risk_score: float | None
    model_confidence: float | None
    provenance_status: ProvenanceStatus
    summary: str
    explanation: str
    recommended_actions: list[str]
    limitations: list[str]
    evidence_items: list[EvidenceSignal]
    fusion_version: str = "1.0.0"


class TrustFusionEngine:
    """
    Evidence-based Trust Fusion Engine.

    Combines heterogeneous engine outputs while:
    1. Strictly separating overall_risk_score (0..100) from model_confidence (0..1).
    2. Grouping correlated engines (correlation_group) to prevent double-counting.
    3. Accounting for missing/failed/skipped engines via coverage penalties.
    4. Returning 'inconclusive' whenever evidentiary support is insufficient.
    """

    FUSION_VERSION = "1.0.0"
    MIN_CONFIDENCE_FOR_VERDICT = 0.35

    def fuse(
        self,
        *,
        expected_engine_count: int,
        results: list[EngineResult],
    ) -> TrustFusionReport:
        usable = [
            r
            for r in results
            if r.status == "completed"
            and r.risk_score is not None
            and r.model_confidence is not None
        ]

        all_limitations: list[str] = []
        all_evidence: list[EvidenceSignal] = []
        provenance_status: ProvenanceStatus = "unavailable"

        for res in results:
            for lim in res.limitations:
                if lim not in all_limitations:
                    all_limitations.append(lim)
            all_evidence.extend(res.evidence)
            if res.provenance_status is not None:
                provenance_status = res.provenance_status

        if not usable:
            all_limitations.append(
                "No detection engines completed analysis; insufficient evidence to assess risk."
            )
            return TrustFusionReport(
                risk_level="inconclusive",
                overall_risk_score=None,
                model_confidence=0.0,
                provenance_status=provenance_status,
                summary="Analysis inconclusive: no active engines produced usable evidence.",
                explanation=(
                    "TruthLens could not reach a risk determination because none of the "
                    "expected detection engines returned completed evidence for this item."
                ),
                recommended_actions=[
                    "Do not treat this inconclusive result as verification of authenticity.",
                    "Verify the source through an independent, trusted communication channel.",
                ],
                limitations=all_limitations,
                evidence_items=all_evidence,
                fusion_version=self.FUSION_VERSION,
            )

        # Deduplicate correlated engines: within each correlation_group, compute a
        # reliability-weighted summary so two correlated detectors do not double-count.
        grouped: dict[str, list[EngineResult]] = defaultdict(list)
        for res in usable:
            grouped[res.correlation_group].append(res)

        group_risks: list[tuple[float, float]] = []
        group_confidences: list[float] = []

        for group_results in grouped.values():
            total_weight = sum(max(0.1, r.reliability_weight) for r in group_results)
            group_risk = (
                sum(
                    (r.risk_score or 0.0) * max(0.1, r.reliability_weight)
                    for r in group_results
                )
                / total_weight
            )
            # Confidence within a correlated group is capped by the strongest calibrated
            # member rather than multiplied across correlated signals.
            group_conf = max(r.model_confidence or 0.0 for r in group_results)
            group_weight = max(r.reliability_weight for r in group_results)
            group_risks.append((group_risk, group_weight))
            group_confidences.append(group_conf)

        total_group_weight = sum(max(0.1, w) for _, w in group_risks)
        overall_risk = round(
            sum(risk * max(0.1, weight) for risk, weight in group_risks) / total_group_weight,
            2,
        )

        # Coverage adjusts confidence downward if expected engines skipped or failed.
        expected = max(1, expected_engine_count, len(results))
        coverage_ratio = min(1.0, len(usable) / expected)
        mean_group_conf = sum(group_confidences) / len(group_confidences)
        calibrated_confidence = round(max(0.0, min(1.0, mean_group_conf * coverage_ratio)), 4)

        if coverage_ratio < 1.0:
            missing = expected - len(usable)
            all_limitations.append(
                f"{missing} expected detection engine(s) did not complete; confidence adjusted."
            )

        if calibrated_confidence < self.MIN_CONFIDENCE_FOR_VERDICT:
            return TrustFusionReport(
                risk_level="inconclusive",
                overall_risk_score=overall_risk,
                model_confidence=calibrated_confidence,
                provenance_status=provenance_status,
                summary=(
                    f"Inconclusive assessment (preliminary signal {overall_risk}/100 at "
                    f"{round(calibrated_confidence * 100)}% model confidence)."
                ),
                explanation=(
                    "Available signals were too weak or engine coverage was too limited to "
                    "cross TruthLens's minimum evidentiary confidence threshold."
                ),
                recommended_actions=[
                    "Treat unverified claims or unexpected links with caution.",
                    "Inspect original sender identity or source provenance independently.",
                ],
                limitations=all_limitations,
                evidence_items=all_evidence,
                fusion_version=self.FUSION_VERSION,
            )

        risk_level = self._classify_risk(overall_risk)
        return TrustFusionReport(
            risk_level=risk_level,
            overall_risk_score=overall_risk,
            model_confidence=calibrated_confidence,
            provenance_status=provenance_status,
            summary=self._build_summary(risk_level, overall_risk, calibrated_confidence),
            explanation=self._build_explanation(
                risk_level=risk_level,
                group_count=len(grouped),
                usable_count=len(usable),
                expected_count=expected,
            ),
            recommended_actions=self._build_recommendations(risk_level),
            limitations=all_limitations,
            evidence_items=all_evidence,
            fusion_version=self.FUSION_VERSION,
        )

    @staticmethod
    def _classify_risk(score: float) -> RiskLevel:
        if score >= 80.0:
            return "critical"
        if score >= 55.0:
            return "high"
        if score >= 30.0:
            return "moderate"
        return "low"

    @staticmethod
    def _build_summary(level: RiskLevel, risk_score: float, confidence: float) -> str:
        conf_pct = round(confidence * 100)
        return (
            f"{level.capitalize()} risk indicator ({risk_score}/100 risk score, "
            f"{conf_pct}% model confidence)."
        )

    @staticmethod
    def _build_explanation(
        *,
        risk_level: RiskLevel,
        group_count: int,
        usable_count: int,
        expected_count: int,
    ) -> str:
        return (
            f"Trust Fusion synthesized {usable_count} of {expected_count} expected engine(s) "
            f"across {group_count} independent signal group(s), assigning a '{risk_level}' risk "
            "classification while keeping risk severity separate from model certainty."
        )

    @staticmethod
    def _build_recommendations(risk_level: RiskLevel) -> list[str]:
        if risk_level in {"critical", "high"}:
            return [
                "Do not click embedded links, enter credentials, or transfer funds.",
                "Verify the claim directly through an official website or known phone number.",
                "Preserve the original message or file metadata if reporting to security teams.",
            ]
        if risk_level == "moderate":
            return [
                "Corroborate the content with an independent source before sharing or acting.",
                "Check sender domain spelling and content provenance where available.",
            ]
        return [
            "No strong threat indicators detected, though automated tools cannot guarantee safety.",
            "Continue applying standard verification for sensitive requests.",
        ]
