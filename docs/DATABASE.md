# TruthLens Database Architecture

TruthLens uses Supabase PostgreSQL with UUID primary keys, strict `CHECK` constraints, foreign key cascades, and Row Level Security (RLS).

## Tables

| Table | Purpose | Owner / Write Path |
| :--- | :--- | :--- |
| `profiles` | User preferences, retention policy (`retention_days`), notification flags | Auto-created on `auth.users` insert; updated by owner |
| `scans` | Top-level investigation record (`image`, `video`, `audio`, `text`, `url`) and lifecycle status | Created/deleted by owner or backend service |
| `uploaded_files` | Metadata, SHA-256 hash, declared & magic-byte-verified MIME type, private bucket path | Written by backend on validated upload |
| `detection_results` | Per-engine output (`risk_score`, `model_confidence`, `status`, `model_name`, `engine_version`, `limitations`) | Written exclusively by backend service role |
| `evidence_items` | Specific forensic indicators (`severity`, `indicator_type`, optional `region_or_timestamp`) | Written exclusively by backend service role |
| `trust_reports` | Synthesized Trust Fusion verdict (`risk_level`, `overall_risk_score`, `model_confidence`, `provenance_status`, `explanation`, `recommended_actions`, `limitations`) | Written exclusively by backend service role |
| `feedback` | User verdict accuracy feedback (`verdict_helpful`, `reported_issue`, `notes`) | Created/read by owner |

## Row Level Security Model

- All 7 tables have `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`.
- Authenticated users (`auth.uid()`) can `SELECT` only their own rows (directly via `user_id` or via join to `scans.user_id`).
- `detection_results`, `evidence_items`, and `trust_reports` have **no client INSERT/UPDATE policies**; only the FastAPI backend using `SUPABASE_SERVICE_ROLE_KEY` writes forensic results so clients cannot forge trust verdicts.
- Private Storage bucket `truthlens-uploads` enforces folder-prefix isolation (`auth.uid()::text = (storage.foldername(name))[1]`).

Migration file: `supabase/migrations/20261212000001_initial_schema.sql`.
