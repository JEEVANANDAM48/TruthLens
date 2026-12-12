# TruthLens Deployment Guide

## 1. Supabase Setup (Database + Auth + Storage)

1. Open your Supabase project SQL Editor.
2. Run [`supabase/migrations/20261212000001_initial_schema.sql`](../supabase/migrations/20261212000001_initial_schema.sql) to provision:
   - `profiles`, `scans`, `uploaded_files`, `detection_results`, `evidence_items`, `trust_reports`, `feedback`
   - Row Level Security (RLS) policies on all 7 tables
   - Private storage bucket `truthlens-uploads`
3. In **Authentication -> URL Configuration**, add your production frontend URL (e.g., `https://truthlens.vercel.app`) to **Site URL** and **Redirect URLs**.

## 2. Backend Deployment (Render)

The root [`render.yaml`](../render.yaml) configures the FastAPI service (`rootDir: backend`):

- **Build command:** `pip install -r requirements.txt`
- **Start command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health check:** `/api/v1/health`

Required Render environment variables:
- `TRUTHLENS_ENV=production`
- `TRUTHLENS_CORS_ORIGINS=https://your-vercel-app.vercel.app`
- `SUPABASE_URL=https://your-project-ref.supabase.co`
- `SUPABASE_PUBLISHABLE_KEY=<your-publishable-key>`
- `SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>` *(server-only, never expose to client)*

## 3. Frontend Deployment (Vercel)

[`frontend/vercel.json`](../frontend/vercel.json) configures Vite SPA routing.

1. Set Vercel Root Directory to `frontend`.
2. Add environment variables in Vercel Project Settings:
   - `VITE_API_BASE_URL=https://your-render-api.onrender.com`
   - `VITE_SUPABASE_URL=https://your-project-ref.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY=<your-publishable-key>`
3. Deploy via `vercel --prod` after signing in (`vercel login`).
