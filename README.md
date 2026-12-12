<div align="center">

<img src="docs/assets/truthlens-banner.jpg" alt="TruthLens — Digital Trust & Forensic Verification" width="100%" />

# TruthLens

### **See Beyond What You See. Verify Before You Trust.**

[![Phase](https://img.shields.io/badge/Phase-1%20Foundation-21C5E8?style=flat-square&labelColor=080F1D)](docs/ARCHITECTURE.md)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&labelColor=080F1D&logo=react&logoColor=white)](frontend/package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&labelColor=080F1D&logo=typescript&logoColor=white)](frontend/tsconfig.json)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.141-009688?style=flat-square&labelColor=080F1D&logo=fastapi&logoColor=white)](backend/requirements.txt)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-3ECF8E?style=flat-square&labelColor=080F1D&logo=supabase&logoColor=white)](supabase/migrations/20261212000001_initial_schema.sql)
[![WXT](https://img.shields.io/badge/Extension-WXT%20MV3-8066E8?style=flat-square&labelColor=080F1D)](extension/wxt.config.ts)

</div>

---

## Overview

**TruthLens** is an AI-powered digital trust, deepfake forensics, and threat verification platform built to help investigators and everyday users evaluate suspicious media, messages, and links before trusting or acting on them.

Unlike black-box detectors that collapse ambiguous signals into a single fabricated percentage, TruthLens enforces:
- **Strict separation of Risk Score (`0–100`) and Model Confidence (`0–100%`)**
- **Evidence-based Trust Fusion** that deduplicates correlated detectors and accounts for missing engine coverage
- **Honest `inconclusive` verdicts** whenever signals are weak, partial, or unsupported
- **Security-first inspection boundaries** with SSRF private-IP blocking, binary magic-byte upload checks, and Supabase Row Level Security (RLS)

---

## Key Capabilities

- **Unified Intelligence Center:** Dedicated input experiences for Images, Video, Audio, Scam Messages, and Suspicious URLs with client-side validation and explicit user submission.
- **Forensic Investigation Reports:** Clean light-themed `#FFFFFF` / `#F8FAFC` report layout displaying overall risk classification, Risk Score, short summary, recommended actions, key findings, provenance status, and expandable technical details (Model Confidence, engine results, and limitations).
- **Calibrated Trust Fusion Engine:** Combines heterogeneous engine results without naive averaging and guards against double-counting correlated signals.
- **Privacy-First Chrome Extension (MV3):** Built with WXT + React using minimal permissions (`activeTab`, `contextMenus`, `storage`)—never collects browsing history or transmits page content silently.
- **Production-Minded API & Database Schema:** Versioned FastAPI `/api/v1` gateway, structured JSON logging, sliding-window rate limiting, and a 7-table Supabase PostgreSQL schema with RLS and private bucket isolation.

---

## Supported Analysis Categories

| Category | Input Surface | Security Guardrail | Implementation Status |
| :--- | :--- | :--- | :--- |
| **Image Authenticity** | PNG, JPEG, WebP (≤ 15 MB) | Magic-byte header & SHA-256 verification | UI + API Contract & Validation Ready *(Engine Phase 2)* |
| **Video Deepfake Detection** | MP4, MOV, WebM (≤ 100 MB) | Magic-byte header & size limits | UI + API Contract & Validation Ready *(Engine Phase 3)* |
| **Synthetic Audio Detection** | WAV, MP3, OGG, FLAC, M4A (≤ 25 MB) | Magic-byte header & size limits | UI + API Contract & Validation Ready *(Engine Phase 3)* |
| **Scam Message Analysis** | SMS, Email, Chat text (10–20k chars) | Pydantic schema & length bounds | UI + API Contract & Validation Ready *(Engine Phase 2)* |
| **Suspicious URL & Phishing** | HTTP / HTTPS URLs | DNS resolution + Private/Loopback/Metadata IP SSRF guard | UI + API Contract & Validation Ready *(Engine Phase 2)* |

---

## Architecture

```mermaid
flowchart TB
    Web["Web App (React + Vite + Tailwind)"] -->|HTTPS + Bearer JWT| API["FastAPI API Gateway (/api/v1)"]
    Ext["Chrome Extension (WXT MV3)"] -->|Explicit User Action| Web

    subgraph Backend["Backend Services & Guardrails"]
        API --> Auth["Supabase JWT Verification"]
        API --> Rate["Sliding-Window Rate Limiter"]
        API --> Guards["SSRF Guard & Magic-Byte Validator"]
        Guards --> Registry["Engine Registry (Phase 2/3 Contracts)"]
        Registry --> Fusion["Trust Fusion Engine"]
    end

    subgraph Data["Supabase Platform"]
        DB[("PostgreSQL + Row Level Security")]
        Storage["Private Storage Bucket (truthlens-uploads)"]
        SupaAuth["Supabase Auth"]
    end

    API -->|Service Role Key Server-Only| DB
    API -->|User-Scoped Prefix| Storage
    Web --> SupaAuth
```

For deeper technical details, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/DATABASE.md](docs/DATABASE.md), and [docs/SECURITY.md](docs/SECURITY.md).

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript 5.7, Vite 6, Tailwind CSS 3.4, React Router 7, TanStack Query 5, React Hook Form, Zod, Lucide React |
| **Browser Extension** | WXT 0.19, React 18, TypeScript, Chrome Manifest V3 |
| **Backend API** | Python 3.13, FastAPI, Pydantic v2, Uvicorn, HTTPX, PyJWT (`[crypto]`) |
| **Database & Auth** | Supabase PostgreSQL (7 tables + RLS), Supabase Auth, Private Supabase Storage |
| **Testing & Quality** | Pytest, Ruff, Vitest, React Testing Library, `tsc` |

---

## Application Screenshots

> Captured from the live Phase 1 application running locally (`127.0.0.1:5173` & `127.0.0.1:8000`).

### Landing Page & Interactive Forensic Specimen
![TruthLens Landing Page](docs/screenshots/landing-desktop.png)

### Intelligence Dashboard (Live API Telemetry & Honest Empty States)
![TruthLens Dashboard](docs/screenshots/dashboard-desktop.png)

### Unified Intelligence Center
![TruthLens Intelligence Center](docs/screenshots/intelligence-center-desktop.png)

### Investigation Report (Illustrative Specimen)
![TruthLens Investigation Report](docs/screenshots/investigation-report-desktop.png)

### Responsive Mobile Layout (390×844)
<img src="docs/screenshots/landing-mobile.png" alt="TruthLens Mobile Responsive View" width="360" />

---

## Installation & Setup

### Prerequisites
- **Node.js** `22.x` and **npm** `11.x`
- **Python** `3.12+` (verified on Python `3.13.7`)
- **Supabase Project** (optional for local Phase 1 UI/API preview; required for Auth and database persistence)

### 1. Clone the Repository

```powershell
git clone https://github.com/JEEVANANDAM48/TruthLens.git
cd TruthLens
git checkout feature/truthlens-phase1
```

### 2. Environment Variables

Copy the example environment templates and populate them when connecting Supabase:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
Copy-Item extension\.env.example extension\.env
```

Key variables:
- `backend/.env`: `TRUTHLENS_ENV`, `TRUTHLENS_CORS_ORIGINS`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`
- `frontend/.env`: `VITE_API_BASE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`

> **Security Rule:** Never place `SUPABASE_SERVICE_ROLE_KEY` in `frontend/.env` or `extension/.env`.

### 3. Run the Backend (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8000
```

- Health check: `http://127.0.0.1:8000/api/v1/health`
- Interactive OpenAPI docs: `http://127.0.0.1:8000/docs`

### 4. Run the Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

- Web application: `http://127.0.0.1:5173`

### 5. Build & Load the Browser Extension (WXT MV3)

```powershell
cd extension
npm install
npm run build
```

Load `extension/.output/chrome-mv3` via Chrome's **Load unpacked** option in `chrome://extensions`.

### 6. Database Migration

Apply [supabase/migrations/20261212000001_initial_schema.sql](supabase/migrations/20261212000001_initial_schema.sql) in your Supabase SQL Editor or via Supabase CLI to provision `profiles`, `scans`, `uploaded_files`, `detection_results`, `evidence_items`, `trust_reports`, `feedback`, RLS policies, and the private `truthlens-uploads` bucket.

---

## API Overview

| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Service health, Supabase connectivity status, and engine readiness counts |
| `GET` | `/api/v1/engines` | Public | Registered detection engines, model targets, schedule, and known limitations |
| `POST` | `/api/v1/analyze/text` | Bearer JWT | Validates text message payload *(live NLP classifier scheduled Phase 2)* |
| `POST` | `/api/v1/analyze/url` | Bearer JWT | Validates URL + SSRF IP/DNS guard *(live threat intel scheduled Phase 2)* |
| `POST` | `/api/v1/analyze/image` | Bearer JWT | Validates extension, size, magic bytes, SHA-256 *(detector Phase 2)* |
| `POST` | `/api/v1/analyze/video` | Bearer JWT | Validates video header & limits *(async worker pipeline Phase 3)* |
| `POST` | `/api/v1/analyze/audio` | Bearer JWT | Validates audio header & limits *(Librosa pipeline Phase 3)* |
| `GET` | `/api/v1/jobs/{id}` | Bearer JWT | Retrieves scan/job status scoped to authenticated owner |
| `GET` | `/api/v1/reports/{id}` | Bearer JWT | Retrieves full Trust Report, engine results, and evidence items |
| `GET` | `/api/v1/history` | Bearer JWT | Lists authenticated user's past scans |
| `POST` | `/api/v1/feedback` | Bearer JWT | Records user verdict accuracy feedback |

---

## Security & Privacy Approach

- **SSRF Defense:** Rejects non-HTTP(S) schemes, embedded URL credentials, non-standard ports, `.local`/`.internal` hosts, and any hostname resolving to loopback, RFC1918 private, CGNAT, link-local/cloud metadata (`169.254.169.254`), multicast, or reserved IP ranges.
- **Upload Safety:** Inspects binary magic-byte headers before accepting media; files are never executed and are isolated in private user-prefixed storage.
- **Strict Data Isolation:** PostgreSQL Row Level Security restricts user reads to `auth.uid()`; forensic verdicts are written solely by the trusted backend service role.
- **Zero Silent Surveillance:** Both the web Intelligence Center and the MV3 extension transmit content only when explicitly triggered by the user.

---

## Current Status & Roadmap

- [x] **Phase 1 — Foundation:** Architecture, design system, landing page, Supabase Auth UI, dashboard & Intelligence Center workspace, FastAPI `/api/v1`, SSRF & upload security guards, Trust Fusion contract, SQL schema + RLS, and WXT extension scaffold.
- [ ] **Phase 2 — Core Intelligence:** Text scam transformer, URL threat intelligence (WHOIS/DNS/TLS/reputation), image manipulation detection, live Trust Fusion persistence, and full investigation history CRUD.
- [ ] **Phase 3 — Async Media & Provenance:** Redis/Celery media workers, video deepfake temporal analysis, synthetic speech/audio analysis, and C2PA provenance verification.
- [ ] **Phase 4 — Hardening & Evaluation:** Extension ↔ API auth workflow, benchmark evaluation (Precision/Recall/F1/ROC-AUC/Latency), security audit, and deployment readiness.

---

## Testing

```powershell
# Backend unit/contract tests & linter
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

## Contributing

1. Branch off `feature/*` from `main` (never commit directly to `main`).
2. Keep frontend, backend, and security boundaries cleanly separated; never fabricate model outputs or evaluation metrics.
3. Ensure `pytest`, `ruff`, `tsc --noEmit`, `vitest`, and `vite build` pass before opening a pull request.
