# TruthLens Security & Privacy Specification

## 1. SSRF Protection (`backend/app/utils/ssrf.py`)

Before any URL inspection or outbound HTTP fetch occurs:
- Only `http` and `https` schemes are permitted.
- Embedded username/password credentials (`http://user:pass@host`) and non-standard ports outside `80`/`443` (unless explicitly configured) are rejected.
- Hostnames are resolved via `socket.getaddrinfo`, and **every** resolved IPv4/IPv6 address is validated against:
  - Loopback (`127.0.0.0/8`, `::1`)
  - Private RFC1918 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) & IPv6 ULA (`fc00::/7`)
  - Link-local / Cloud Metadata (`169.254.0.0/16`, `fe80::/10`)
  - Multicast, unspecified (`0.0.0.0`, `::`), CGNAT (`100.64.0.0/10`), and reserved ranges
- Outbound clients enforce strict timeouts and redirect caps (`max_redirects=3`) with re-validation on each hop.

## 2. Upload Security (`backend/app/utils/file_validation.py`)

- Extension allowlists and per-modality size limits (e.g., 15 MB images, 25 MB audio, 100 MB video).
- Magic-byte header verification inspects actual binary signatures (PNG, JPEG, WebP, MP4/MOV, WAV, MP3, OGG, FLAC) instead of trusting filename extensions or client `Content-Type` headers.
- Uploaded files are stored in private Supabase Storage (`truthlens-uploads`) under user-scoped prefixes and are **never executed**.

## 3. Secrets & Authentication

- `SUPABASE_SERVICE_ROLE_KEY` must never appear in `frontend/` or `extension/`.
- Backend verifies Supabase JWTs via configured `SUPABASE_JWT_SECRET` or Supabase JWKS endpoint.
- CORS is restricted to explicit `TRUTHLENS_CORS_ORIGINS`.
- Error handlers suppress stack traces and internal paths in API responses.

## 4. Browser Extension Privacy

- Manifest V3 permissions are minimized to `activeTab`, `contextMenus`, and `storage`.
- No `tabs`, `history`, `webRequest`, or persistent content-script surveillance is permitted.
- URLs and selected text are transmitted only when the user explicitly clicks an action or context-menu item.
