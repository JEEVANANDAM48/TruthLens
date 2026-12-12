import hashlib
import io
import os
import subprocess
import tempfile
from dataclasses import dataclass
from pathlib import Path
from typing import Literal

Modality = Literal["image", "video", "audio"]


class FileValidationError(ValueError):
    """Raised when an uploaded file fails extension, size, signature, or integrity checks."""


ALLOWED_EXTENSIONS: dict[Modality, set[str]] = {
    "image": {".jpg", ".jpeg", ".png", ".webp"},
    "audio": {".wav", ".mp3", ".m4a", ".webm", ".ogg", ".flac"},
    "video": {".mp4", ".webm", ".mov"},
}

MAX_SIZE_BYTES: dict[Modality, int] = {
    "image": 15 * 1024 * 1024,
    "audio": 25 * 1024 * 1024,
    "video": 100 * 1024 * 1024,
}

MAX_IMAGE_PIXELS = 25_000_000
MAX_MEDIA_DURATION_SECONDS = 300.0


@dataclass(frozen=True)
class ValidatedUpload:
    """Verified file metadata computed without ever executing the payload."""

    filename: str
    extension: str
    detected_mime: str
    size_bytes: int
    sha256_hash: str
    width: int | None = None
    height: int | None = None
    duration_seconds: float | None = None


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


def _is_compatible_mime(*, detected_mime: str, modality: Modality, ext: str) -> bool:
    if modality == "image":
        return detected_mime.startswith("image/")
    if modality == "video":
        return detected_mime.startswith("video/")
    if modality == "audio":
        if detected_mime.startswith("audio/"):
            return True
        # WebM container shares EBML magic bytes (\x1a\x45\xdf\xa3) for audio/webm & video/webm
        if detected_mime == "video/webm" and ext == ".webm":
            return True
        # Some .m4a files carry generic ISO base media 'mp42'/'isom' ftyp brands
        if detected_mime == "video/mp4" and ext == ".m4a":
            return True
    return False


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

    if not _is_compatible_mime(detected_mime=detected_mime, modality=modality, ext=ext):
        raise FileValidationError(
            f"File binary signature '{detected_mime}' does not match {modality} modality."
        )

    effective_mime = (
        "audio/webm"
        if modality == "audio" and detected_mime == "video/webm"
        else ("audio/mp4" if modality == "audio" and ext == ".m4a" else detected_mime)
    )

    digest = hashlib.sha256(content).hexdigest()
    return ValidatedUpload(
        filename=safe_name,
        extension=ext,
        detected_mime=effective_mime,
        size_bytes=size_bytes,
        sha256_hash=digest,
    )


def inspect_image_integrity(content: bytes) -> tuple[int, int]:
    """Decode image safely using Pillow to reject corrupted files and oversized dimensions."""
    from PIL import Image, UnidentifiedImageError

    Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS
    try:
        with Image.open(io.BytesIO(content)) as img:
            img.verify()
        with Image.open(io.BytesIO(content)) as img:
            img.load()
            width, height = img.size
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, ValueError) as exc:
        raise FileValidationError(f"Corrupted or unreadable image file: {exc}") from exc

    if width < 16 or height < 16:
        raise FileValidationError(
            f"Image dimensions ({width}x{height}) are too small (minimum 16x16)."
        )
    if width > 10000 or height > 10000:
        raise FileValidationError(
            f"Image dimensions ({width}x{height}) exceed 10000px safety limit."
        )
    return width, height


def inspect_video_metadata(content: bytes, suffix: str) -> tuple[int, int, float, int]:
    """Inspect video stream via OpenCV to validate dimensions, frame count, and duration."""
    import cv2

    fd, tmp_path = tempfile.mkstemp(suffix=suffix)
    try:
        os.write(fd, content)
        os.close(fd)
        cap = cv2.VideoCapture(tmp_path)
        if not cap.isOpened():
            raise FileValidationError("Corrupted or unreadable video container.")
        try:
            width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH) or 0)
            height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT) or 0)
            fps = float(cap.get(cv2.CAP_PROP_FPS) or 0.0)
            frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
            ok, _ = cap.read()
            if not ok:
                raise FileValidationError("Video contains no decodable frames.")
        finally:
            cap.release()
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)

    if width < 32 or height < 32 or width > 4096 or height > 4096:
        raise FileValidationError(f"Unsupported video dimensions ({width}x{height}).")

    duration = (frame_count / fps) if (fps > 0 and frame_count > 0) else 0.0
    if duration > MAX_MEDIA_DURATION_SECONDS:
        raise FileValidationError(
            f"Video duration ({duration:.1f}s) exceeds {int(MAX_MEDIA_DURATION_SECONDS)}s limit."
        )
    return width, height, round(duration, 2), max(1, frame_count)


def decode_audio_to_mono_16k(content: bytes, suffix: str) -> tuple[object, float, int]:
    """
    Safely decode WAV/MP3/M4A/WebM/OGG/FLAC audio to 16 kHz mono float32 waveform.

    Uses soundfile directly when supported and falls back to bundled imageio-ffmpeg
    (without shell=True) for compressed containers like MP3/M4A/WebM.
    """
    import numpy as np
    import soundfile as sf
    from scipy.signal import resample_poly

    target_sr = 16000
    samples = None
    sample_rate = 0

    try:
        data, sr = sf.read(io.BytesIO(content), dtype="float32", always_2d=True)
        samples = data.mean(axis=1)
        sample_rate = int(sr)
    except Exception:
        # Fallback to bundled ffmpeg binary -> 16kHz mono PCM WAV
        import imageio_ffmpeg

        ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
        fd_in, in_path = tempfile.mkstemp(suffix=suffix)
        fd_out, out_path = tempfile.mkstemp(suffix=".wav")
        os.close(fd_out)
        try:
            os.write(fd_in, content)
            os.close(fd_in)
            proc = subprocess.run(  # noqa: S603
                [
                    ffmpeg_exe,
                    "-y",
                    "-i",
                    in_path,
                    "-vn",
                    "-ac",
                    "1",
                    "-ar",
                    str(target_sr),
                    "-f",
                    "wav",
                    out_path,
                ],
                capture_output=True,
                timeout=20,
                check=False,
            )
            if proc.returncode != 0:
                raise FileValidationError("Corrupted or unsupported audio stream.")
            data, sr = sf.read(out_path, dtype="float32", always_2d=True)
            samples = data.mean(axis=1)
            sample_rate = int(sr)
        except subprocess.TimeoutExpired as exc:
            raise FileValidationError("Audio decoding timed out.") from exc
        except FileValidationError:
            raise
        except Exception as exc:
            raise FileValidationError(f"Unable to decode audio file: {exc}") from exc
        finally:
            for p in (in_path, out_path):
                if os.path.exists(p):
                    os.remove(p)

    if samples is None or len(samples) == 0 or sample_rate <= 0:
        raise FileValidationError("Audio file contains no playable samples.")

    duration = len(samples) / float(sample_rate)
    if duration < 0.2:
        raise FileValidationError("Audio clip is too short (< 0.2 seconds).")
    if duration > MAX_MEDIA_DURATION_SECONDS:
        raise FileValidationError(
            f"Audio duration ({duration:.1f}s) exceeds {int(MAX_MEDIA_DURATION_SECONDS)}s limit."
        )

    if sample_rate != target_sr:
        from math import gcd

        factor = gcd(sample_rate, target_sr)
        samples = resample_poly(samples, target_sr // factor, sample_rate // factor).astype(
            np.float32
        )
        sample_rate = target_sr

    return samples, round(duration, 2), sample_rate
