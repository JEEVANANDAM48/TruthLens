import pytest

from app.engines import url_threat_engine as url_mod
from app.engines.base import EngineInput
from app.engines.text_scam_engine import TextScamRuleEngine
from app.engines.url_threat_engine import UrlThreatEngine
from app.utils.ssrf import ValidatedURL


@pytest.mark.anyio
async def test_text_scam_engine_flags_scam_and_separates_confidence() -> None:
    engine = TextScamRuleEngine()
    res = await engine.analyze(
        EngineInput(
            scan_id="test-1",
            category="text",
            text_content=(
                "Final warning from Bank Security: your account will be blocked today. "
                "Send your OTP and transfer funds via gift card or visit http://198.51.100.12/login"
            ),
        )
    )
    assert res.status == "completed"
    assert res.risk_score is not None and res.risk_score >= 70
    assert res.model_confidence is not None and res.model_confidence <= 0.88
    types = {e.indicator_type for e in res.evidence}
    assert "coercive_urgency" in types
    assert "credential_harvesting" in types
    assert "payment_manipulation" in types


@pytest.mark.anyio
async def test_text_scam_engine_marks_benign_message_low_risk() -> None:
    engine = TextScamRuleEngine()
    res = await engine.analyze(
        EngineInput(
            scan_id="test-2",
            category="text",
            text_content=(
                "Hey team, reminder that our weekly design review is moved to Thursday at 3pm."
            ),
        )
    )
    assert res.status == "completed"
    assert res.risk_score == 0.0
    assert res.model_confidence is not None and res.model_confidence >= 0.5


@pytest.mark.anyio
async def test_text_scam_engine_short_ambiguous_snippet_low_confidence() -> None:
    engine = TextScamRuleEngine()
    res = await engine.analyze(
        EngineInput(
            scan_id="test-3",
            category="text",
            text_content="Please verify soon",
        )
    )
    assert res.model_confidence is not None and res.model_confidence < 0.35


@pytest.mark.anyio
async def test_url_engine_detects_lookalike_domain_offline(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(
        url_mod,
        "validate_public_url",
        lambda raw, resolve_dns=True: ValidatedURL(
            normalized_url=raw,
            hostname="paypal-secure-verify.xyz",
            port=443,
            resolved_ips=("93.184.216.34",),
        ),
    )
    engine = UrlThreatEngine(enable_live_probe=False)
    res = await engine.analyze(
        EngineInput(
            scan_id="test-4",
            category="url",
            url="https://paypal-secure-verify.xyz/login",
        )
    )
    assert res.status == "completed"
    assert res.risk_score is not None and res.risk_score >= 60
    types = {e.indicator_type for e in res.evidence}
    assert "brand_lookalike_domain" in types
    assert "high_abuse_tld" in types


@pytest.mark.anyio
async def test_url_engine_flags_public_ip_http_login() -> None:
    engine = UrlThreatEngine(enable_live_probe=False)
    res = await engine.analyze(
        EngineInput(
            scan_id="test-5",
            category="url",
            url="http://93.184.216.34/verify-login",
        )
    )
    assert res.status == "completed"
    assert res.risk_score is not None and res.risk_score >= 50
    types = {e.indicator_type for e in res.evidence}
    assert "unencrypted_http" in types
    assert "ip_literal_url" in types
