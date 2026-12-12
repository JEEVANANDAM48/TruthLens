import hashlib
from dataclasses import dataclass
from pathlib import Path
from typing import Literal

Modality = Literal["image", "video", "audio"]


class FileValidationError(ValueError):
    """Raised when an uploaded file fails extension, size, or magic-byte verification."""


ALLOWED_EXTENSIONS: dict[Modality, set[str]] = {
    "image": {".jpg", ".jpeg", ".png", ".webp"},
    "audio": {".wav", ".mp3", ".ogg", ".flac", ".m4a"},
    "video": {".mp4", ".mov", ".webm"},
}

MAX_SIZE_BYTES: dict[Modality, int] = {
    "image": 15 * 1024 * 1024,
    "audio": 25 * 1024 * 1024,
    "video": 100 * 1024 * 1024,
}


@dataclass(frozen=True)
class ValidatedUpload:
    """Verified file metadata computed without ever executing the payload."""

    filename: str
    extension: str
    detected_mime: str
    size_bytes: int
    sha256_hash: str


def detect_mime_from_magic(header: bytes) -> str | None:
    """Identify safe media MIME type solely from binary header signatures."""
    if header.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if header.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if len(header) >= 12 and header[:4] == b"RIFF" and header[8:12] == b"WEBP":
        return "image/webp"
    if len(header) >= 12 and header[:4] == b"RIFF" and header[8:12] == b"WAVE":
        return "audio/wav"
    if header.startswith(b"ID3") or (
        len(header) >= 2 and header[0] == 0xFF and (header[1] & 0xE0) == 0xE0
    ):
        return "audio/mpeg"
    if header.startswith(b"OggS"):
        return "audio/ogg"
    if header.startswith(b"fLaC"):
        return "audio/flac"
    if header.startswith(b"\x1a\x45\xdf\xa3"):
        return "video/webm"
    if len(header) >= 12 and header[4:8] == b"ftyp":
        brand = header[8:12]
        if brand in {b"M4A ", b"M4B "}:
            return "audio/mp4"
        if brand == b"qt  ":
            return "video/quicktime"
        return "video/mp4"
    return None


def validate_upload_bytes(
    *,
    filename: str,
    content: bytes,
    modality: Modality,
    max_bytes: int | None = None,
) -> ValidatedUpload:
    """Validate uploaded file extension, non-empty size limit, and magic-byte header."""
    safe_name = Path(filename or "").name
    if not safe_name:
        raise FileValidationError("Uploaded file must include a valid filename.")

    ext = Path(safe_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS[modality]:
        allowed = ", ".join(sorted(ALLOWED_EXTENSIONS[modality]))
        raise FileValidationError(
            f"Unsupported file extension '{ext or 'none'}' for {modality}. Allowed: {allowed}."
        )

    size_bytes = len(content)
    limit = max_bytes if max_bytes is not None else MAX_SIZE_BYTES[modality]
    if size_bytes == 0:
        raise FileValidationError("Uploaded file is empty.")
    if size_bytes > limit:
        raise FileValidationError(
            f"File exceeds maximum allowed size of {limit // (1024 * 1024)} MB for {modality}."
        )

    detected_mime = detect_mime_from_magic(content[:64])
    if not detected_mime:
        raise FileValidationError(
            "File signature could not be verified as a supported media format."
        )

    expected_prefix = f"{modality}/"
    if not detected_mime.startswith(expected_prefix):
        raise FileValidationError(
            f"File binary signature '{detected_mime}' does not match {modality} modality."
        )

    digest = hashlib.sha256(content).hexdigest()
    return ValidatedUpload(
        filename=safe_name,
        extension=ext,
        detected_mime=detected_mime,
        size_bytes=size_bytes,
        sha256_hash=digest,
    )
