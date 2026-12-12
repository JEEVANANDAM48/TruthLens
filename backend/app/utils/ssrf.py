import ipaddress
import socket
from dataclasses import dataclass
from urllib.parse import urlparse


class UnsafeURLError(ValueError):
    """Raised when a URL fails SSRF or structural safety validation."""


ALLOWED_SCHEMES = {"http", "https"}
ALLOWED_PORTS = {80, 443}
BLOCKED_HOSTNAMES = {
    "localhost",
    "localhost.localdomain",
    "metadata.google.internal",
    "metadata.aws.internal",
}


@dataclass(frozen=True)
class ValidatedURL:
    """Validated public URL with resolved non-private IP addresses."""

    normalized_url: str
    hostname: str
    port: int
    resolved_ips: tuple[str, ...]


def is_public_ip(ip_str: str) -> bool:
    """Return True only if ip_str is a globally routable public IP address."""
    try:
        ip_obj = ipaddress.ip_address(ip_str)
    except ValueError:
        return False

    if (
        ip_obj.is_private
        or ip_obj.is_loopback
        or ip_obj.is_link_local
        or ip_obj.is_multicast
        or ip_obj.is_reserved
        or ip_obj.is_unspecified
    ):
        return False

    # Carrier-grade NAT (100.64.0.0/10) is not flagged by ip_obj.is_private in older contexts
    if isinstance(ip_obj, ipaddress.IPv4Address) and ip_obj in ipaddress.IPv4Network(
        "100.64.0.0/10"
    ):
        return False

    return bool(ip_obj.is_global)


def validate_public_url(raw_url: str, *, resolve_dns: bool = True) -> ValidatedURL:
    """
    Validate a user-supplied URL against SSRF vectors.

    Blocks non-HTTP(S) schemes, embedded credentials, non-standard ports,
    internal hostnames, and private/loopback/link-local/reserved IP addresses.
    """
    candidate = raw_url.strip()
    if not candidate or len(candidate) > 2048:
        raise UnsafeURLError("URL must be between 1 and 2048 characters.")

    parsed = urlparse(candidate)
    scheme = parsed.scheme.lower()
    if scheme not in ALLOWED_SCHEMES:
        raise UnsafeURLError("Only http and https URLs are permitted.")

    if parsed.username or parsed.password:
        raise UnsafeURLError("URLs with embedded credentials are not permitted.")

    hostname = (parsed.hostname or "").strip().lower().rstrip(".")
    if not hostname:
        raise UnsafeURLError("URL must include a valid hostname.")

    if (
        hostname in BLOCKED_HOSTNAMES
        or hostname.endswith(".local")
        or hostname.endswith(".internal")
    ):
        raise UnsafeURLError("Internal or local hostnames are blocked.")

    try:
        port = parsed.port or (443 if scheme == "https" else 80)
    except ValueError as exc:
        raise UnsafeURLError("URL contains an invalid port.") from exc

    if port not in ALLOWED_PORTS:
        raise UnsafeURLError("Only standard HTTP/HTTPS ports (80, 443) are permitted.")

    resolved_ips: list[str] = []
    # Check literal IP first
    is_literal_ip = False
    try:
        ipaddress.ip_address(hostname)
        is_literal_ip = True
    except ValueError:
        is_literal_ip = False

    if is_literal_ip:
        if not is_public_ip(hostname):
            raise UnsafeURLError("Target IP address is private, loopback, or reserved.")
        resolved_ips.append(hostname)
    elif resolve_dns:
        try:
            addr_info = socket.getaddrinfo(hostname, port, type=socket.SOCK_STREAM)
        except socket.gaierror as exc:
            raise UnsafeURLError("Hostname could not be resolved via DNS.") from exc

        for item in addr_info:
            ip_addr = str(item[4][0])
            if not is_public_ip(ip_addr):
                raise UnsafeURLError(
                    "Hostname resolved to a private, loopback, or reserved IP address."
                )
            if ip_addr not in resolved_ips:
                resolved_ips.append(ip_addr)

        if not resolved_ips:
            raise UnsafeURLError("Hostname resolved to no usable public IP addresses.")

    return ValidatedURL(
        normalized_url=parsed.geturl(),
        hostname=hostname,
        port=port,
        resolved_ips=tuple(resolved_ips),
    )
