import re
import time
from urllib.parse import urlparse

from app.engines.base import BaseDetectionEngine, EngineInput, EngineResult, EvidenceSignal
from app.schemas.common import SeverityLevel

URL_PATTERN = re.compile(r"(https?://[^\s<>'\"]+|www\.[^\s<>'\"]+)", re.IGNORECASE)

URGENCY_PATTERNS = [
    re.compile(r"\b(urgent|urgently|immediate(ly)?|act now|right away)\b", re.I),
    re.compile(
        r"\b(within \d+\s*(min|mins|minutes|hr|hrs|hours)|expires? today|final (notice|warning))\b",
        re.I,
    ),
    re.compile(
        r"\b(account (will be |is )?(suspended|locked|blocked|closed|restricted|terminated))\b",
        re.I,
    ),
]

CREDENTIAL_PATTERNS = [
    re.compile(
        r"\b(otp|one[- ]time (password|code)|pin|cvv|passcode|password|"
        r"seed phrase|recovery phrase)\b",
        re.I,
    ),
    re.compile(
        r"\b(verify|confirm|update|validate)\s+(your\s+)?(account|identity|login|kyc|card|bank|details)\b",
        re.I,
    ),
    re.compile(r"\b(ssn|social security|routing number|bank account number)\b", re.I),
]

PAYMENT_PATTERNS = [
    re.compile(
        r"\b(gift card|google play card|apple card|itunes card|steam card)\b",
        re.I,
    ),
    re.compile(
        r"\b(wire transfer|crypto|usdt|bitcoin|btc|ethereum|wallet address)\b",
        re.I,
    ),
    re.compile(
        r"\b(processing fee|customs fee|advance fee|"
        r"claim (your )?(prize|reward|refund|lottery)|won \$?\d+)\b",
        re.I,
    ),
    re.compile(r"\b(send money|transfer funds|pay (now|immediately)|zelle|cashapp|upi)\b", re.I),
]

IMPERSONATION_PATTERNS = [
    re.compile(
        r"\b(irs|tax department|police|cyber cell|customs|federal|court summons|arrest warrant)\b",
        re.I,
    ),
    re.compile(
        r"\b(paypal|amazon|apple|microsoft|netflix|fedex|dhl|usps|"
        r"whatsapp support|bank security)\b",
        re.I,
    ),
]

SHORTENER_DOMAINS = {
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "rb.gy",
    "cutt.ly",
    "ow.ly",
    "is.gd",
    "shorturl.at",
}

HIGH_ABUSE_TLDS = (".tk", ".ml", ".ga", ".cf", ".gq", ".xyz", ".top", ".click", ".zip")


class TextScamRuleEngine(BaseDetectionEngine):
    """
    Transparent rule-based baseline for SMS, WhatsApp, and email scam detection.

    NOTE: This is a deterministic linguistic and structural heuristic engine,
    not a trained neural NLP classifier.
    """

    engine_id = "text-scam-rule-baseline"
    category = "text"
    display_name = "Message Scam & Impersonation Baseline"
    model_name = "truthlens:rule-based-scam-baseline"
    model_version = "1.0.0"
    correlation_group = "nlp-heuristic"
    reliability_weight = 1.0
    phase = "MVP"
    active = True
    intended_task = (
        "Detect urgency coercion, credential theft requests, payment lures, "
        "impersonation cues, and suspicious links in SMS, WhatsApp, and email text."
    )
    limitations = [
        "Deterministic rule-based heuristic baseline (not a trained ML language model).",
        "Novel social engineering without recognizable urgency or payment cues may score low.",
        "Very short messages (< 25 characters) often lack context and return inconclusive.",
    ]

    async def analyze(self, payload: EngineInput) -> EngineResult:
        started = time.perf_counter()
        text = (payload.text_content or "").strip()
        sender_context = str(payload.metadata.get("sender_context") or "").strip()
        combined = f"{sender_context}\n{text}".strip()

        if len(text) < 10:
            return EngineResult(
                engine_id=self.engine_id,
                engine_version=self.model_version,
                model_name=self.model_name,
                correlation_group=self.correlation_group,
                reliability_weight=self.reliability_weight,
                status="inconclusive",
                risk_score=None,
                model_confidence=0.15,
                summary="Message is too short for reliable scam-pattern analysis.",
                limitations=list(self.limitations),
                latency_ms=int((time.perf_counter() - started) * 1000),
            )

        evidence: list[EvidenceSignal] = []
        category_scores: dict[str, int] = {}

        # 1. Urgency & coercion
        urgency_matches = self._find_matches(URGENCY_PATTERNS, combined)
        if urgency_matches:
            category_scores["urgency"] = min(28, 16 + 6 * (len(urgency_matches) - 1))
            evidence.append(
                self._build_signal(
                    severity="moderate",
                    indicator_type="coercive_urgency",
                    title="Urgency or account-threat pressure detected",
                    description=(
                        f"Message uses high-pressure framing ({', '.join(urgency_matches[:3])}) "
                        "commonly used to rush victims before verifying."
                    ),
                    matched=urgency_matches[0],
                    full_text=text,
                )
            )

        # 2. Credential theft / OTP harvesting
        cred_matches = self._find_matches(CREDENTIAL_PATTERNS, combined)
        if cred_matches:
            category_scores["credentials"] = min(38, 24 + 7 * (len(cred_matches) - 1))
            evidence.append(
                self._build_signal(
                    severity="high",
                    indicator_type="credential_harvesting",
                    title="Credential or verification-code request detected",
                    description=(
                        f"Message references sensitive credentials or verification actions "
                        f"({', '.join(cred_matches[:3])})."
                    ),
                    matched=cred_matches[0],
                    full_text=text,
                )
            )

        # 3. Payment / financial manipulation
        pay_matches = self._find_matches(PAYMENT_PATTERNS, combined)
        if pay_matches:
            category_scores["payment"] = min(38, 24 + 7 * (len(pay_matches) - 1))
            evidence.append(
                self._build_signal(
                    severity="high",
                    indicator_type="payment_manipulation",
                    title="Payment, gift-card, or crypto transfer lure detected",
                    description=(
                        f"Message contains payment triggers ({', '.join(pay_matches[:3])})."
                    ),
                    matched=pay_matches[0],
                    full_text=text,
                )
            )

        # 4. Brand / authority impersonation
        imp_matches = self._find_matches(IMPERSONATION_PATTERNS, combined)
        if imp_matches:
            # Impersonation alone is weak; paired with urgency/credentials/links it is high risk
            has_lure = bool(urgency_matches or cred_matches or pay_matches)
            category_scores["impersonation"] = 20 if has_lure else 8
            evidence.append(
                self._build_signal(
                    severity="moderate" if has_lure else "low",
                    indicator_type="brand_or_authority_impersonation",
                    title="Brand or authority entity referenced",
                    description=(
                        f"Message claims or references '{imp_matches[0]}'. "
                        + (
                            "Combined with urgent/sensitive requests, this suggests impersonation."
                            if has_lure
                            else "Verify directly via official channels if unexpected."
                        )
                    ),
                    matched=imp_matches[0],
                    full_text=text,
                )
            )

        # 5. Embedded links inspection
        urls = URL_PATTERN.findall(text)
        if urls:
            url_risk, url_notes = self._inspect_embedded_urls(urls)
            if url_risk > 0:
                category_scores["links"] = url_risk
                evidence.append(
                    EvidenceSignal(
                        severity="high" if url_risk >= 22 else "moderate",
                        indicator_type="suspicious_embedded_link",
                        title="Suspicious embedded link pattern",
                        description="; ".join(url_notes),
                        region_or_timestamp={
                            "label": "Embedded URL",
                            "coordinates": urls[0][:120],
                        },
                    )
                )

        raw_risk = sum(category_scores.values())
        risk_score = float(min(96, raw_risk))

        # Calibrated confidence for a rule-based baseline (kept separate from risk_score)
        distinct_signals = len(category_scores)
        if len(text) < 25 and distinct_signals <= 1:
            # Insufficient evidence for short/ambiguous snippets
            confidence = 0.28
        elif distinct_signals == 0:
            # Clean message with sufficient length: moderate certainty that no scam rules fired
            confidence = 0.62 if len(text) >= 40 else 0.40
        else:
            # Rule-based baseline caps confidence below 0.88 to avoid overclaiming certainty
            confidence = round(min(0.88, 0.44 + 0.14 * distinct_signals), 2)

        if risk_score >= 70:
            summary = (
                f"Detected {distinct_signals} corroborating scam indicator categories "
                "(rule-based baseline)."
            )
        elif risk_score >= 30:
            summary = (
                f"Detected {distinct_signals} moderate scam/social-engineering indicator(s) "
                "(rule-based baseline)."
            )
        elif distinct_signals > 0:
            summary = "Minor cautionary cue(s) detected; verify sender independently."
        else:
            summary = "No rule-based scam, credential-theft, or payment-lure indicators matched."

        return EngineResult(
            engine_id=self.engine_id,
            engine_version=self.model_version,
            model_name=self.model_name,
            correlation_group=self.correlation_group,
            reliability_weight=self.reliability_weight,
            status="completed",
            risk_score=risk_score,
            model_confidence=confidence,
            summary=summary,
            limitations=list(self.limitations),
            evidence=evidence,
            provenance_status="unavailable",
            latency_ms=int((time.perf_counter() - started) * 1000),
        )

    @staticmethod
    def _find_matches(patterns: list[re.Pattern[str]], text: str) -> list[str]:
        found: list[str] = []
        for pattern in patterns:
            for match in pattern.finditer(text):
                token = match.group(0).strip()
                if token.lower() not in {f.lower() for f in found}:
                    found.append(token)
        return found

    @staticmethod
    def _build_signal(
        *,
        severity: SeverityLevel,
        indicator_type: str,
        title: str,
        description: str,
        matched: str,
        full_text: str,
    ) -> EvidenceSignal:
        idx = full_text.lower().find(matched.lower())
        region = (
            {
                "label": "Matched text span",
                "coordinates": f"Chars {idx}–{idx + len(matched)} ('{matched}')",
            }
            if idx >= 0
            else None
        )
        return EvidenceSignal(
            severity=severity,
            indicator_type=indicator_type,
            title=title,
            description=description,
            region_or_timestamp=region,
        )

    @staticmethod
    def _inspect_embedded_urls(urls: list[str]) -> tuple[int, list[str]]:
        risk = 0
        notes: list[str] = []
        for raw in urls[:3]:
            normalized = raw if raw.lower().startswith(("http://", "https://")) else f"https://{raw}"
            parsed = urlparse(normalized)
            host = (parsed.hostname or "").lower()
            if not host:
                continue
            if parsed.scheme == "http":
                risk = max(risk, 12)
                notes.append(f"Unencrypted HTTP link ({host})")
            if host in SHORTENER_DOMAINS:
                risk = max(risk, 20)
                notes.append(f"URL shortener hides true destination ({host})")
            if "xn--" in host:
                risk = max(risk, 26)
                notes.append(f"Punycode/IDN domain detected ({host})")
            if host.endswith(HIGH_ABUSE_TLDS):
                risk = max(risk, 22)
                notes.append(f"High-abuse top-level domain ({host})")
            if host.count("-") >= 2 or host.count(".") >= 3:
                risk = max(risk, 18)
                notes.append(f"Multi-hyphen or deep subdomain pattern ({host})")
            if re.fullmatch(r"\d{1,3}(\.\d{1,3}){3}", host):
                risk = max(risk, 28)
                notes.append(f"Raw IP address used instead of domain name ({host})")
        if not notes and urls:
            # Benign-looking HTTPS link still noted only if other scam cues exist, zero risk added
            return 0, []
        return min(30, risk), notes
