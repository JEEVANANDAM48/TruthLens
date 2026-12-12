from app.engines.base import EngineResult, EvidenceSignal
from app.engines.fusion import TrustFusionEngine


def test_fusion_returns_inconclusive_when_no_engines_complete() -> None:
    fusion = TrustFusionEngine()
    skipped = EngineResult(
        engine_id="text-scam-transformer",
        engine_version="0.0.0",
        model_name="planned",
        correlation_group="nlp-semantic",
        reliability_weight=1.0,
        status="skipped",
        risk_score=None,
        model_confidence=None,
        summary="Skipped",
        limitations=["Engine inactive"],
    )
    report = fusion.fuse(expected_engine_count=1, results=[skipped])
    assert report.risk_level == "inconclusive"
    assert report.overall_risk_score is None
    assert report.model_confidence == 0.0


def test_fusion_deduplicates_correlated_engines_and_separates_confidence() -> None:
    fusion = TrustFusionEngine()
    # Two engines in the same correlation_group ("url-lexical") + one independent engine
    e1 = EngineResult(
        engine_id="lexical-1",
        engine_version="1.0",
        model_name="lexical-a",
        correlation_group="url-lexical",
        reliability_weight=1.0,
        status="completed",
        risk_score=90.0,
        model_confidence=0.80,
        summary="Lookalike domain",
        evidence=[
            EvidenceSignal(
                severity="high",
                indicator_type="homoglyph",
                title="Lookalike domain pattern",
                description="Domain mimics major financial institution.",
            )
        ],
    )
    e2 = EngineResult(
        engine_id="lexical-2",
        engine_version="1.0",
        model_name="lexical-b",
        correlation_group="url-lexical",
        reliability_weight=1.0,
        status="completed",
        risk_score=90.0,
        model_confidence=0.82,
        summary="Suspicious TLD",
    )
    e3 = EngineResult(
        engine_id="tls-check",
        engine_version="1.0",
        model_name="tls-inspector",
        correlation_group="transport-security",
        reliability_weight=1.0,
        status="completed",
        risk_score=20.0,
        model_confidence=0.90,
        summary="Valid short-lived cert",
    )

    report = fusion.fuse(expected_engine_count=3, results=[e1, e2, e3])
    # Because e1 and e2 share correlation_group "url-lexical", group averages: (90 + 20) / 2 = 55.0
    # rather than naive (90 + 90 + 20) / 3 = 66.67
    assert report.overall_risk_score == 55.0
    assert report.risk_level == "high"
    # Confidence is independent of risk score: mean of group maxes (0.82 and 0.90) = 0.86
    assert report.model_confidence == 0.86
    assert len(report.evidence_items) == 1


def test_fusion_penalizes_low_coverage_to_inconclusive() -> None:
    fusion = TrustFusionEngine()
    only_one = EngineResult(
        engine_id="partial",
        engine_version="1.0",
        model_name="partial-model",
        correlation_group="visual",
        reliability_weight=1.0,
        status="completed",
        risk_score=85.0,
        model_confidence=0.80,
        summary="Partial anomaly",
    )
    report = fusion.fuse(expected_engine_count=4, results=[only_one])
    # 0.80 * (1/4) = 0.20 < 0.35 threshold -> inconclusive
    assert report.risk_level == "inconclusive"
    assert report.model_confidence == 0.2
