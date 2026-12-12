# TruthLens Architecture

## 1. High-Level Design

TruthLens is structured around four decoupled components:

1. **Web Application (`frontend/`)**: A React + TypeScript SPA featuring a forensic dark workspace (`#080F1D` / `#10243C`) for navigation and investigation tools, paired with high-contrast Cloud White (`#F5F7FB`) report surfaces for readable forensic evidence review.
2. **API & Orchestration Layer (`backend/`)**: A versioned FastAPI (`/api/v1`) service responsible for authentication enforcement, request validation, SSRF and magic-byte upload guards, job orchestration, engine execution, and Trust Fusion synthesis.
3. **Data, Auth & Private Storage (`supabase/`)**: Supabase Auth issues user JWTs; Supabase PostgreSQL stores user profiles, scans, file metadata, engine results, evidence items, trust reports, and user feedback behind strict Row Level Security (RLS); private Supabase Storage isolates raw uploaded artifacts.
4. **Browser Extension (`extension/`)**: A Chrome Manifest V3 extension built with WXT that submits only user-initiated URLs or selected text to TruthLens. It never monitors browsing history or reads pages silently.

## 2. Backend Module Boundaries

```
backend/app/
├── api/v1/        # Versioned HTTP routes (/health, /engines, /analyze/*, /jobs, /reports, /history, /feedback)
├── core/          # Settings, structured JSON logging, JWT auth dependency, sliding-window rate limiter
├── database/      # Supabase service-role client wrapper (server-only)
├── schemas/       # Strict Pydantic v2 contracts separating risk_score and model_confidence
├── engines/       # BaseDetectionEngine interface, EngineRegistry, and TrustFusionEngine
├── services/      # Scan lifecycle and private storage coordination
├── utils/         # SSRF validator (DNS + IP blocklist) and file magic-byte validator
└── workers/       # Celery/Redis worker stub for Phase 2/3 async media pipelines
```

## 3. Trust Fusion Engine Principles

The Trust Fusion Engine (`app/engines/fusion.py`) synthesizes individual `EngineResult` objects into a unified `TrustReportPayload`:

- **Risk Score vs. Model Confidence**: `overall_risk_score` (0–100) estimates likelihood/severity of manipulation or maliciousness; `model_confidence` (0.0–1.0) reflects evidentiary certainty and engine coverage. They are never averaged together or conflated.
- **No Naive Averaging**: Correlated signals within the same domain are grouped and weighted by engine reliability rather than summed blindly.
- **Honest Inconclusiveness**: If engine coverage is insufficient or signals conflict without strong certainty, the fusion engine outputs `risk_level = "inconclusive"` and documents the specific gaps in `limitations`.

## 4. Phased Delivery Plan

- **Phase 1**: Foundation, design system, landing page, auth, dashboard/Intelligence Center UI, FastAPI `/api/v1` + health/capabilities + security guards, Supabase schema, WXT extension scaffold.
- **Phase 2**: Text scam classification, URL threat intelligence, image manipulation detection, live Trust Fusion persistence, and Investigation History.
- **Phase 3**: Asynchronous video deepfake analysis, synthetic speech/audio detection, C2PA provenance verification, and granular region/timestamp explainability.
- **Phase 4**: End-to-end extension auth, security hardening, benchmark evaluation suite, and deployment readiness.
