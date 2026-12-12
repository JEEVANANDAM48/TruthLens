# TruthLens Production Deployment Guide

**Repository:** `https://github.com/JEEVANANDAM48/TruthLens`  
**Branch:** `feature/truthlens-phase1`  
**Frontend Root Directory:** `frontend` (React + Vite + TypeScript)  
**Backend Root Directory:** `backend` (Python + FastAPI + Uvicorn)

---

## 1. Supabase Setup (Database, Auth & Private Storage)

1. Open your Supabase project (`https://jxadpudzwhckowosogmo.supabase.co` or your own project) → **SQL Editor**.
2. Paste and run [`supabase/migrations/20261212000001_initial_schema.sql`](../supabase/migrations/20261212000001_initial_schema.sql) to create:
   - Tables: `profiles`, `scans`, `uploaded_files`, `detection_results`, `evidence_items`, `trust_reports`, `feedback`
   - Strict Row Level Security (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`) and `auth.uid()` policies
   - Private storage bucket `truthlens-uploads`
3. After deploying the frontend to Vercel, go to **Supabase → Authentication → URL Configuration** and set:
   - **Site URL:** `https://<your-vercel-domain>`
   - **Redirect URLs:** `https://<your-vercel-domain>/**`

> **Security Rule:** Never expose `SUPABASE_SERVICE_ROLE_KEY` in `frontend/` or Vercel environment variables. It belongs strictly in Render (`backend`).

---

## 2. Backend Deployment (Render)

[`render.yaml`](../render.yaml) is preconfigured at the repository root.

### Exact Render Web Service Settings

- **Repository:** `JEEVANANDAM48/TruthLens`
- **Branch:** `feature/truthlens-phase1`
- **Root Directory:** `backend`
- **Runtime:** `Python 3`
- **Build Command:** `pip install --no-cache-dir -r requirements-render.txt`
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path:** `/api/v1/health`

### Required Render Environment Variables

| Key | Value / Notes |
| :--- | :--- |
| `TRUTHLENS_ENV` | `production` |
| `TRUTHLENS_CORS_ORIGINS` | Comma-separated exact origins, e.g. `https://<your-vercel-domain>` *(no trailing slash needed)* |
| `TRUTHLENS_CORS_ORIGIN_REGEX` | Optional regex for Vercel preview deploys, e.g. `https://truthlens.*\.vercel\.app` |
| `SUPABASE_URL` | Your Supabase Project URL (`https://<project-ref>.supabase.co`) |
| `SUPABASE_PUBLISHABLE_KEY` | Your Supabase Publishable / Anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase Service Role key *(server-only; required for scan/report DB persistence)* |
| `SUPABASE_STORAGE_BUCKET` | `truthlens-uploads` |
| `TRUTHLENS_INFERENCE_MODE` | `huggingface_api` *(recommended on Render 512 MB Free tier; keeps RAM under 150 MB)* |
| `HF_API_TOKEN` | Your Hugging Face access token *(required for Image/Video/Audio detection in `huggingface_api` mode)* |

> **Note on Local/Docker Full CPU Inference:** If deploying on a host with ≥ 2 GB RAM using [`backend/Dockerfile`](../backend/Dockerfile) and `requirements.txt`, you can set `TRUTHLENS_INFERENCE_MODE=local` to run PyTorch CPU weights in-process.

---

## 3. Frontend Deployment (Vercel)

[`frontend/vercel.json`](../frontend/vercel.json) configures Vite SPA fallback rewrites (`/(.*) -> /index.html`) and security headers.

### Exact Vercel Project Settings

- **Repository:** `JEEVANANDAM48/TruthLens`
- **Production Branch / Deploy Branch:** `feature/truthlens-phase1`
- **Root Directory:** `frontend`
- **Framework Preset:** `Vite`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Install Command:** `npm install`

### Required Vercel Environment Variables

| Key | Value |
| :--- | :--- |
| `VITE_API_BASE_URL` | Your live Render backend URL, e.g. `https://truthlens-api.onrender.com` *(no trailing slash)* |
| `VITE_SUPABASE_URL` | Your Supabase Project URL (`https://<project-ref>.supabase.co`) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Your Supabase Publishable key (`sb_publishable_...`) |

---

## 4. Post-Deployment Verification Checklist

1. Open `https://<your-render-url>/api/v1/health` → confirm `"status": "ok"`, `"supabase_status": "reachable"`, `"engines_active": 5`.
2. Open `https://<your-vercel-url>/` → verify landing page loads with 0 console errors.
3. Sign up / sign in via `/auth` → verify redirect to `/app/dashboard`.
4. Run a Message, URL, and Image check in `/app/analyze` → verify report renders, saves to History, and reopens from `/app/history`.
5. Test mobile layout (`390px` width) and confirm no CORS errors in browser DevTools.
