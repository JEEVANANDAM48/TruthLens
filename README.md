<div align="center">

<img src="docs/assets/truthlens-banner.jpg" alt="TruthLens — Digital Trust & Verification" width="100%" />

# TruthLens

### **Know What You Can Trust.**
*See Beyond What You See. Verify Before You Trust.*

[![React](https://img.shields.io/badge/React-18.3-2563EB?style=flat-square&labelColor=172033&logo=react&logoColor=white)](frontend/package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-2563EB?style=flat-square&labelColor=172033&logo=typescript&logoColor=white)](frontend/tsconfig.json)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.141-0EA5A4?style=flat-square&labelColor=172033&logo=fastapi&logoColor=white)](backend/requirements.txt)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-16A34A?style=flat-square&labelColor=172033&logo=supabase&logoColor=white)](supabase/migrations/20261212000001_initial_schema.sql)
[![License: MIT](https://img.shields.io/badge/License-MIT-64748B?style=flat-square&labelColor=172033)](LICENSE)

</div>

---

## Introduction

**TruthLens** is a digital trust and threat-verification web application designed to help everyday users and investigators evaluate suspicious messages, links, and media before acting on them.

---

## Problem Statement

Online scams, SMS/WhatsApp phishing lures, and lookalike domains increasingly combine urgency pressure, brand impersonation, and obfuscated URLs. Existing tools often either expose raw network scanners that confuse non-technical users or return opaque black-box verdicts without explaining evidence or uncertainty.

## Proposed Solution

TruthLens provides a clean, light-first verification workspace backed by a FastAPI gateway and Supabase platform that:
1. Inspects **Messages** (SMS, WhatsApp, Email) and **Website / URLs** through deterministic, SSRF-hardened analysis engines.
2. Separates **Risk Score (`0–100`)** from **Model Confidence (`0–100%`)** and returns **Inconclusive** when evidence is insufficient.
3. Presents plain-language explanations and recommended actions upfront, while placing technical engine metadata inside expandable sections.

---

## Implemented Features

- **Image Deepfake & Manipulation Detection (Active):** Runs the pretrained Vision Transformer [`prithivMLmods/Deep-Fake-Detector-v2-Model`](https://huggingface.co/prithivMLmods/Deep-Fake-Detector-v2-Model) (Apache-2.0) alongside Pillow dimension/integrity checks and EXIF/AI-generator metadata inspection.
- **Video Keyframe Analysis (Active):** Validates MP4/WebM/MOV duration and dimensions, safely extracts evenly spaced keyframes via OpenCV, aggregates frame-level ViT findings with timestamps, and runs longer files as async background jobs (`/api/v1/jobs/{id}`).
- **Synthetic Voice & Audio Detection (Active):** Decodes WAV/MP3/M4A/WebM/OGG/FLAC safely via `soundfile` and bundled `ffmpeg` (`imageio-ffmpeg`), then runs [`MelodyMachine/Deepfake-audio-detection-V2`](https://huggingface.co/MelodyMachine/Deepfake-audio-detection-V2) (Apache-2.0, Wav2Vec2) on 16 kHz mono waveforms without conflating spoken words with synthetic voice.
- **Message Scam Detection (Active):** Deterministic rule-based baseline (`text-scam-rule-baseline`) inspecting urgency coercion, credential/OTP harvesting, payment lures, brand/authority impersonation, and embedded links.
- **URL Structural & SSRF-Safe Analysis (Active):** Validates public URLs (`url-structural-inspector`), resolves DNS to block loopback/RFC1918/link-local/metadata IPs, detects punycode (`xn--`), IP literals, lookalike brand domains, and safely probes bounded redirects (`max_redirects=3`).
- **Modular Analysis Services & Shared Schema:** `ImageAnalysisService`, `VideoAnalysisService`, and `AudioAnalysisService` share a unified contract (`analysis_id`, `analysis_type`, `classification`, `risk_score`, `model_confidence`, `model_name`, `evidence`, `recommendations`, `limitations`, `processing_status`).
- **Trust Fusion Engine:** Synthesizes engine outputs, prevents double-counting correlated detectors, separates Risk Score (`0–100`) from Model Confidence (`0–100%`), and outputs `inconclusive` when evidence is ambiguous or insufficient.
- **Authentication, History & Export:** Supabase Auth (`Sign in`, `Sign up`, `Password reset`), drag-and-drop upload with live progress bars, History search/filter/sort/delete, Report Viewer with JSON export & feedback, Threat Intelligence reference guide, and Settings.
- **Chrome Extension Scaffold (`extension/`):** WXT + React Manifest V3 extension using minimal permissions (`activeTab`, `contextMenus`, `storage`).

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript 5.7, Vite 6, Tailwind CSS 3.4, React Router 7, TanStack Query 5, React Hook Form, Zod, Lucide React |
| **Backend** | Python 3.13, FastAPI, Pydantic v2, Uvicorn, HTTPX, PyJWT (`[crypto]`), `torch` (CPU), `transformers`, `opencv-python-headless`, `imageio-ffmpeg`, `soundfile`, `scipy`, `pillow` |
| **Database & Auth** | Supabase PostgreSQL (7 tables + RLS), Supabase Auth (JWKS `ES256`), Private Supabase Storage |
| **Extension** | WXT 0.19, React 18, TypeScript, Chrome Manifest V3 |
| **Testing & Lint** | Pytest, Ruff, Vitest, React Testing Library, `tsc` |

---

## Architecture

```mermaid
flowchart TB
    Web["Web App (React + Vite + Tailwind)"] -->|HTTPS + Supabase JWT| API["FastAPI Gateway (/api/v1)"]
    Ext["Chrome Extension (WXT MV3)"] -->|Explicit User Action| Web

    subgraph Backend["FastAPI Backend & Engines"]
        Auth["JWKS / JWT Verification"]
        Guards["SSRF Guard & Magic-Byte Validator"]
        TextEng["Message Scam Rule Baseline"]
        UrlEng["URL Structural & Safe Probe Inspector"]
        Fusion["Trust Fusion Engine"]
        API --> Auth --> Guards
        Guards --> TextEng --> Fusion
        Guards --> UrlEng --> Fusion
    end

    subgraph Data["Supabase Platform"]
        SupaAuth["Supabase Auth"]
        DB[("PostgreSQL + RLS (7 Tables)")]
        Storage["Private Bucket (truthlens-uploads)"]
    end

    Web --> SupaAuth
    API -->|Service Role Server-Only| DB
    API -->|User-Scoped Prefix| Storage
```

---

## Application Screenshots

> Captured from the running application (`127.0.0.1:5173` & `127.0.0.1:8000`).

### Landing Page
![TruthLens Landing Page](docs/screenshots/landing-desktop.png)

### Dashboard Overview
![TruthLens Dashboard](docs/screenshots/dashboard-desktop.png)

### New Analysis Workspace
![TruthLens New Analysis](docs/screenshots/intelligence-center-desktop.png)

### Investigation Report (with Expandable Technical Details)
![TruthLens Investigation Report](docs/screenshots/investigation-report-desktop.png)

### Responsive Mobile View (390×844)
<img src="docs/screenshots/landing-mobile.png" alt="TruthLens Mobile View" width="340" />

---

## Actual Analysis Workflow

1. User opens TruthLens and signs in via Supabase Auth (`/auth`).
2. User navigates to **New Analysis** (`/app/analyze`), selects **Message** or **Website / URL**, and submits content.
3. FastAPI verifies the user's Supabase JWT via JWKS (`ES256`), validates inputs (length bounds or SSRF DNS/IP rules), executes the corresponding engine, and synthesizes the report through `TrustFusionEngine`.
4. When `SUPABASE_SERVICE_ROLE_KEY` is configured and SQL migrations are applied, the backend saves the scan, detection results, evidence items, and trust report to Supabase PostgreSQL.
5. The user inspects the Investigation Report (`/app/reports/:id`), reviews evidence and recommended actions, optionally expands technical details, submits feedback, and revisits or deletes saved reports in **History** (`/app/history`).

---

## Installation & Setup

### Prerequisites
- Node.js `22.x` & npm `11.x`
- Python `3.12+` (verified on Python `3.13.7`)
- Supabase project (for Auth and PostgreSQL persistence)

### 1. Clone & Checkout Branch

```powershell
git clone https://github.com/JEEVANANDAM48/TruthLens.git
cd TruthLens
git checkout feature/truthlens-phase1
```

### 2. Supabase Configuration

1. Apply [`supabase/migrations/20261212000001_initial_schema.sql`](supabase/migrations/20261212000001_initial_schema.sql) in the Supabase SQL Editor.
2. Copy environment templates and populate local `.env` files (never commit `.env` files):

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

### 3. Environment Variables

| File | Variables | Notes |
| :--- | :--- | :--- |
| `frontend/.env` | `VITE_API_BASE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable client variables only |
| `backend/.env` | `TRUTHLENS_ENV`, `TRUTHLENS_CORS_ORIGINS`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET` | Keep `SUPABASE_SERVICE_ROLE_KEY` strictly server-side |

### 4. Backend Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8000
```

- Health: `http://127.0.0.1:8000/api/v1/health`
- Docs: `http://127.0.0.1:8000/docs`

### 5. Frontend Setup

```powershell
cd frontend
npm install
npm run dev
```

- App: `http://127.0.0.1:5173`

---

## API Endpoints

| Method | Path | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Service status, Supabase connectivity, active engine count |
| `GET` | `/api/v1/engines` | Public | Registered engines, model identifiers, and limitations |
| `POST` | `/api/v1/analyze/text` | Bearer JWT | Runs message scam baseline + Trust Fusion |
| `POST` | `/api/v1/analyze/url` | Bearer JWT | Runs SSRF-safe URL structural/transport inspection + Trust Fusion |
| `POST` | `/api/v1/analyze/image` | Bearer JWT | Validates magic bytes/dimensions and runs ViT deepfake detection |
| `POST` | `/api/v1/analyze/video` | Bearer JWT | Validates video, extracts keyframes, runs ViT aggregation (sync or `202` async job) |
| `POST` | `/api/v1/analyze/audio` | Bearer JWT | Decodes WAV/MP3/M4A/WebM and runs Wav2Vec2 detection (sync or `202` async job) |
| `GET` | `/api/v1/jobs/{id}` | Bearer JWT | Polls background video/audio analysis job status and finished report |
| `GET` | `/api/v1/history` | Bearer JWT | Lists authenticated user's saved scans |
| `DELETE` | `/api/v1/history/{scan_id}` | Bearer JWT | Deletes an authenticated user's scan |
| `GET` | `/api/v1/reports/{report_id}` | Bearer JWT | Fetches full Trust Report, engine results, and evidence |
| `POST` | `/api/v1/feedback` | Bearer JWT | Records helpfulness feedback on a persisted scan |
| `GET` / `PATCH` | `/api/v1/profile` | Bearer JWT | Reads or updates retention and notification settings |

---

## Database Structure

Defined in [`supabase/migrations/20261212000001_initial_schema.sql`](supabase/migrations/20261212000001_initial_schema.sql) with UUID primary keys, foreign-key cascades, indexes, and Row Level Security (`auth.uid()`):

- `profiles` — User metadata, `retention_days` (`7|30|90|365`), notification flags
- `scans` — Investigation metadata (`category`, `status`, `title`, `target_url`, `source_channel`)
- `uploaded_files` — Private bucket reference, declared & detected MIME types, SHA-256 hash
- `detection_results` — Per-engine `risk_score`, `model_confidence`, `latency_ms`, limitations
- `evidence_items` — Concrete forensic indicators with severity and optional span coordinates
- `trust_reports` — Synthesized verdict, explanation, recommendations, and limitations
- `feedback` — User feedback linked to scan ownership

---

## Project Folder Structure

```text
TruthLens/
├── backend/          # FastAPI API, engines, security guards, tests, Dockerfile
├── docs/             # Architecture, database, security, deployment docs & screenshots
├── extension/        # WXT + React Chrome Manifest V3 extension scaffold
├── frontend/         # React + Vite + TypeScript + Tailwind SPA & vercel.json
├── submission/       # Editable hackathon PowerPoint deck
├── supabase/         # PostgreSQL migrations & config.toml
├── render.yaml       # Render backend deployment blueprint
├── LICENSE           # MIT License
└── README.md
```

---

## Security & Privacy

- **SSRF Protection:** Rejects non-HTTP(S) schemes, credentials in URLs, non-standard ports, `.local`/`.internal` hosts, and private/loopback/link-local/metadata IP ranges across both initial URLs and redirect hops.
- **Upload Safety:** Verifies binary magic-byte headers (`PNG`, `JPEG`, `WebP`, `MP4`, `MOV`, `WebM`, `WAV`, `MP3`, `OGG`, `FLAC`) and never executes uploads.
- **Least-Privilege Data Access:** `SUPABASE_SERVICE_ROLE_KEY` stays strictly on the backend; RLS isolates every user's scans and reports.

---

## Testing

```powershell
# Backend tests & linter
cd backend
.\.venv\Scripts\python.exe -m pytest -v
.\.venv\Scripts\python.exe -m ruff check app tests

# Frontend typecheck, unit tests & production build
cd frontend
npm run typecheck
npm test
npm run build
```

---

## Deployment

Production blueprints are included in [`frontend/vercel.json`](frontend/vercel.json), [`render.yaml`](render.yaml), [`backend/Dockerfile`](backend/Dockerfile), and [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

---

## Limitations & Future Scope

- **Current Limitations:** Message analysis uses a transparent rule-based baseline (not a trained transformer model); video analysis inspects sampled keyframes without temporal lip-sync modeling; heavy social-media recompression or short clips (< 1s audio) reduce model certainty; external commercial URL threat feeds require optional API keys; free-tier hosts with 512 MB RAM should configure `TRUTHLENS_INFERENCE_MODE=huggingface_api` with `HF_API_TOKEN` instead of loading PyTorch weights in-process.
- **Future Scope:** Trained transformer NLP scam classifier, external WHOIS/Safe Browsing threat feeds, dedicated temporal video lip-sync models & C2PA provenance verification, Redis/Celery distributed workers, and full Chrome extension API token authentication.

---

## License

Licensed under the [MIT License](LICENSE).
