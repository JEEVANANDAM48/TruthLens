# TruthLens

**See Beyond What You See. Verify Before You Trust.**

TruthLens is an AI-powered digital trust, deepfake forensics, and threat verification platform built with a strict separation between evidence-based detection engines, a calibrated Trust Fusion layer, and an accessible forensic investigation interface.

## Repository Structure

- `frontend/` — React + Vite + TypeScript + Tailwind CSS web application
- `backend/` — FastAPI + Pydantic v2 API gateway, security guards, engine contracts, and Trust Fusion engine
- `extension/` — Chrome Manifest V3 browser extension built with WXT + React + TypeScript
- `supabase/` — PostgreSQL schema migrations, Row Level Security (RLS) policies, and private storage configuration
- `docs/` — Architecture, database, and security documentation

## Phase 1 Status

Phase 1 delivers the foundational architecture, design system, landing page, Supabase authentication foundation, application shell, empty-state dashboard, Intelligence Center workspace, investigation report renderer, FastAPI starter with health & capability contracts, SSRF/upload security guards, SQL schema, and WXT extension scaffold.

Live ML inference engines (text scam, URL threat intelligence, image manipulation, video deepfake, synthetic audio, C2PA provenance) are scheduled for Phases 2 and 3 and are surfaced honestly as not-yet-active rather than simulated.

## Quick Start

### 1. Backend (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### 2. Frontend (React + Vite)

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

### 3. Browser Extension (WXT)

```powershell
cd extension
npm install
npm run build
```

### 4. Tests & Linting

```powershell
# Backend
cd backend
.\.venv\Scripts\python.exe -m pytest
.\.venv\Scripts\python.exe -m ruff check app tests

# Frontend
cd frontend
npm run typecheck
npm test
npm run build
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/DATABASE.md](docs/DATABASE.md), and [docs/SECURITY.md](docs/SECURITY.md) for detailed design specifications.
