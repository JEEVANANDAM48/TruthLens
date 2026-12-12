import pytest

from app.utils.file_validation import FileValidationError, validate_upload_bytes
from app.utils.ssrf import UnsafeURLError, validate_public_url


@pytest.mark.parametrize(
    "bad_url",
    [
        "file:///etc/passwd",
        "ftp://example.com/resource",
        "http://user:pass@example.com",
        "http://localhost/admin",
        "http://127.0.0.1/status",
        "http://169.254.169.254/latest/meta-data/",
        "http://10.0.0.5/internal",
        "http://192.168.1.10/router",
        "http://[::1]/",
        "https://example.com:8443/custom-port",
        "https://service.internal/api",
    ],
)
def test_ssrf_blocks_unsafe_urls(bad_url: str) -> None:
    with pytest.raises(UnsafeURLError):
        validate_public_url(bad_url, resolve_dns=False)


def test_ssrf_allows_public_ip_https() -> None:
    validated = validate_public_url("https://93.184.216.34/report", resolve_dns=False)
    assert validated.hostname == "93.184.216.34"
    assert validated.port == 443


def test_file_validation_accepts_valid_png_signature() -> None:
    png_bytes = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32
    validated = validate_upload_bytes(
        filename="evidence.png",
        content=png_bytes,
        modality="image",
    )
    assert validated.detected_mime == "image/png"
    assert len(validated.sha256_hash) == 64


def test_file_validation_rejects_spoofed_extension_or_executable() -> None:
    elf_bytes = b"\x7fELF" + b"\x00" * 32
    with pytest.raises(FileValidationError):
        validate_upload_bytes(
            filename="spoofed.png",
            content=elf_bytes,
            modality="image",
        )


def test_file_validation_rejects_modality_mismatch() -> None:
    wav_bytes = b"RIFF\x24\x00\x00\x00WAVEfmt " + b"\x00" * 20
    with pytest.raises(FileValidationError):
        validate_upload_bytes(
            filename="clip.png",
            content=wav_bytes,
            modality="image",
        )


def test_file_validation_rejects_empty_file() -> None:
    with pytest.raises(FileValidationError):
        validate_upload_bytes(
            filename="empty.png",
            content=b"",
            modality="image",
        )
