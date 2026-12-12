import ipaddress
import time
from urllib.parse import urljoin, urlparse

import httpx

from app.engines.base import BaseDetectionEngine, EngineInput, EngineResult, EvidenceSignal
from app.utils.ssrf import UnsafeURLError, validate_public_url

BRAND_KEYWORDS = {
    "paypal",
    "apple",
    "microsoft",
    "google",
    "amazon",
    "netflix",
    "chase",
    "wellsfargo",
    "bankofamerica",
    "citibank",
    "hdfc",
    "icici",
    "sbi",
    "binance",
    "coinbase",
}

OFFICIAL_EXACT_HOSTS = {
    "paypal.com",
    "apple.com",
    "microsoft.com",
    "google.com",
    "amazon.com",
    "netflix.com",
    "chase.com",
    "wellsfargo.com",
    "bankofamerica.com",
    "citibank.com",
    "hdfcbank.com",
    "icicibank.com",
    "sbi.co.in",
    "binance.com",
    "coinbase.com",
}

SHORTENER_HOSTS = {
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
SENSITIVE_PATH_KEYWORDS = ("login", "signin", "verify", "confirm", "password", "wallet", "kyc")


class UrlThreatEngine(BaseDetectionEngine):
    """
    SSRF-hardened URL structural, DNS, and safe transport inspector.

    Validates every initial URL and every redirect target against private/reserved IP
    ranges before making bounded outbound requests.
    """

    engine_id = "url-structural-inspector"
    category = "url"
    display_name = "URL Structural & SSRF-Safe Inspector"
    model_name = "truthlens:ssrf-guarded-url-inspector"
    model_version = "1.0.0"
    correlation_group = "network-structural"
    reliability_weight = 1.0
    phase = "MVP"
    active = True
    intended_task = (
        "Inspect URL structure, homoglyph/lookalike brand patterns, DNS public IP resolution, "
        "TLS posture, and bounded redirects behind SSRF guardrails."
    )
    limitations = [
        "External commercial threat-intelligence feeds are not configured in this environment.",
        "Newly created benign domains or custom shorteners can resemble suspicious patterns.",
        "Live HTTP probing uses strict timeouts and a 3-redirect cap.",
    ]

    def __init__(self, *, enable_live_probe: bool = True) -> None:
        self.enable_live_probe = enable_live_probe

    async def analyze(self, payload: EngineInput) -> EngineResult:
        started = time.perf_counter()
        raw_url = (payload.url or "").strip()

        try:
            validated = validate_public_url(raw_url, resolve_dns=True)
        except UnsafeURLError as exc:
            return EngineResult(
                engine_id=self.engine_id,
                engine_version=self.model_version,
                model_name=self.model_name,
                correlation_group=self.correlation_group,
                reliability_weight=self.reliability_weight,
                status="failed",
                risk_score=None,
                model_confidence=None,
                summary=f"Blocked by SSRF safety validator: {exc}",
                limitations=list(self.limitations),
                latency_ms=int((time.perf_counter() - started) * 1000),
            )

        parsed = urlparse(validated.normalized_url)
        host = validated.hostname
        path_lower = f"{parsed.path}?{parsed.query}".lower()
        evidence: list[EvidenceSignal] = []
        risk_points = 0
        limitations = list(self.limitations)

        # 1. Transport security
        if parsed.scheme == "http":
            risk_points += 18
            evidence.append(
                EvidenceSignal(
                    severity="moderate",
                    indicator_type="unencrypted_http",
                    title="Unencrypted HTTP scheme",
                    description="Destination uses HTTP instead of HTTPS.",
                    region_or_timestamp={"label": "Scheme", "coordinates": "http://"},
                )
            )

        # 2. IP literal hostname
        is_ip_literal = False
        try:
            ipaddress.ip_address(host)
            is_ip_literal = True
        except ValueError:
            is_ip_literal = False

        if is_ip_literal:
            risk_points += 32
            evidence.append(
                EvidenceSignal(
                    severity="high",
                    indicator_type="ip_literal_url",
                    title="Raw IP address used instead of domain name",
                    description=f"URL points directly to IP literal {host}.",
                    region_or_timestamp={"label": "Host", "coordinates": host},
                )
            )

        # 3. Punycode / IDN homograph
        if "xn--" in host:
            risk_points += 32
            evidence.append(
                EvidenceSignal(
                    severity="high",
                    indicator_type="punycode_homograph",
                    title="Punycode internationalized domain detected",
                    description="Hostname uses xn-- encoding, which can mask homoglyph spoofing.",
                    region_or_timestamp={"label": "Host", "coordinates": host},
                )
            )

        # 4. Brand lookalike check
        is_official = any(
            host == official or host.endswith(f".{official}") for official in OFFICIAL_EXACT_HOSTS
        )
        matched_brands = [b for b in BRAND_KEYWORDS if b in host]
        if matched_brands and not is_official:
            risk_points += 36
            evidence.append(
                EvidenceSignal(
                    severity="high",
                    indicator_type="brand_lookalike_domain",
                    title="Possible brand impersonation in domain",
                    description=(
                        f"Hostname references '{matched_brands[0]}' but is not an official "
                        "domain for that organization."
                    ),
                    region_or_timestamp={"label": "Host", "coordinates": host},
                )
            )

        # 5. URL shortener
        if host in SHORTENER_HOSTS:
            risk_points += 20
            evidence.append(
                EvidenceSignal(
                    severity="moderate",
                    indicator_type="url_shortener",
                    title="Shortened URL obscures destination",
                    description=f"Domain {host} redirects visitors to an external target.",
                    region_or_timestamp={"label": "Host", "coordinates": host},
                )
            )

        # 6. Structural anomalies (high-abuse TLD, multi-hyphen, deep subdomains, sensitive path)
        if host.endswith(HIGH_ABUSE_TLDS):
            risk_points += 20
            evidence.append(
                EvidenceSignal(
                    severity="moderate",
                    indicator_type="high_abuse_tld",
                    title="High-abuse top-level domain",
                    description=f"Hostname {host} uses a high-abuse TLD.",
                    region_or_timestamp={"label": "Host", "coordinates": host},
                )
            )

        if host.count("-") >= 2 or host.count(".") >= 3:
            risk_points += 15
            evidence.append(
                EvidenceSignal(
                    severity="moderate",
                    indicator_type="complex_subdomain_structure",
                    title="Multi-hyphen or deep subdomain structure",
                    description=f"Hostname {host} uses unusual hyphenation or deep nesting.",
                    region_or_timestamp={"label": "Host", "coordinates": host},
                )
            )

        if not is_official and any(kw in path_lower for kw in SENSITIVE_PATH_KEYWORDS):
            risk_points += 12
            evidence.append(
                EvidenceSignal(
                    severity="low",
                    indicator_type="sensitive_auth_path",
                    title="Credential or verification keyword in URL path",
                    description="URL path targets login, verification, or account confirmation.",
                    region_or_timestamp={"label": "Path", "coordinates": parsed.path[:120] or "/"},
                )
            )

        if "@" in raw_url or len(raw_url) > 180:
            risk_points += 14
            evidence.append(
                EvidenceSignal(
                    severity="moderate",
                    indicator_type="url_obfuscation",
                    title="Unusually long or obfuscated URL string",
                    description="Long query strings or '@' characters can obscure destination.",
                )
            )

        # 7. Safe bounded redirect & reachability probe
        probe_completed = False
        if self.enable_live_probe:
            probe_risk, probe_signals, probe_note, probe_completed = await self._safe_probe(
                validated.normalized_url,
                initial_host=host,
            )
            risk_points += probe_risk
            evidence.extend(probe_signals)
            if probe_note:
                limitations.append(probe_note)
        else:
            limitations.append("Live HTTP probe disabled; lexical/DNS checks only.")

        risk_score = float(min(96, risk_points))
        # Confidence reflects coverage of lexical + DNS + probe (capped since external feeds absent)
        confidence = 0.72 if probe_completed else 0.54
        if len(evidence) == 0 and not probe_completed:
            confidence = 0.45

        if risk_score >= 55:
            summary = "URL exhibits multiple structural or destination risk indicators."
        elif risk_score >= 30:
            summary = "URL carries moderate structural or transport cautionary signals."
        else:
            summary = (
                "No strong structural phishing indicators detected; DNS resolved to public IP(s)."
            )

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
            limitations=limitations,
            evidence=evidence,
            provenance_status="unavailable",
            latency_ms=int((time.perf_counter() - started) * 1000),
        )

    async def _safe_probe(
        self,
        start_url: str,
        *,
        initial_host: str,
    ) -> tuple[int, list[EvidenceSignal], str | None, bool]:
        """Follow up to 3 redirects while re-validating every hop against SSRF rules."""
        current_url = start_url
        signals: list[EvidenceSignal] = []
        extra_risk = 0
        max_redirects = 3

        try:
            async with httpx.AsyncClient(
                timeout=3.5,
                follow_redirects=False,
                headers={"User-Agent": "TruthLens-URL-Inspector/1.0"},
            ) as client:
                for hop in range(max_redirects + 1):
                    resp = await client.head(current_url)
                    if resp.status_code in {405, 501}:
                        resp = await client.get(current_url, headers={"Range": "bytes=0-1024"})

                    if resp.is_redirect and resp.headers.get("location"):
                        if hop == max_redirects:
                            extra_risk += 16
                            signals.append(
                                EvidenceSignal(
                                    severity="moderate",
                                    indicator_type="excessive_redirects",
                                    title="Redirect chain exceeded 3-hop safety cap",
                                    description="URL performs more than 3 consecutive redirects.",
                                )
                            )
                            return extra_risk, signals, "Redirect chain stopped at 3-hop cap.", True

                        next_url = urljoin(current_url, resp.headers["location"])
                        next_validated = validate_public_url(next_url, resolve_dns=True)
                        if next_validated.hostname != initial_host:
                            extra_risk += 10
                            signals.append(
                                EvidenceSignal(
                                    severity="low",
                                    indicator_type="cross_domain_redirect",
                                    title="Cross-domain redirect observed",
                                    description=(
                                        f"Initial host {initial_host} redirects to "
                                        f"{next_validated.hostname}."
                                    ),
                                    region_or_timestamp={
                                        "label": "Redirect target",
                                        "coordinates": next_validated.hostname,
                                    },
                                )
                            )
                        current_url = next_validated.normalized_url
                        continue

                    return extra_risk, signals, None, True
        except UnsafeURLError as exc:
            extra_risk += 35
            signals.append(
                EvidenceSignal(
                    severity="high",
                    indicator_type="unsafe_redirect_target",
                    title="Redirect pointed to blocked/private network target",
                    description=str(exc),
                )
            )
            return extra_risk, signals, "Redirect target blocked by SSRF guard.", True
        except httpx.HTTPError:
            return (
                extra_risk,
                signals,
                "Destination server did not respond within timeout; HTTP probe incomplete.",
                False,
            )

        return extra_risk, signals, None, True
