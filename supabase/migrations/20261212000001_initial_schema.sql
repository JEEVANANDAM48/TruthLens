-- TruthLens Phase 1 Initial Schema
-- Includes: profiles, scans, uploaded_files, detection_results,
--           evidence_items, trust_reports, feedback + RLS + private storage policies.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = timezone('utc', now());
    RETURN NEW;
END;
$$;

-- 1. profiles
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    full_name TEXT,
    avatar_url TEXT,
    retention_days INTEGER NOT NULL DEFAULT 90 CHECK (retention_days IN (7, 30, 90, 365)),
    notify_high_risk BOOLEAN NOT NULL DEFAULT TRUE,
    notify_weekly_digest BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER set_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create profile when a new Supabase Auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name)
    VALUES (
        NEW.id,
        COALESCE(NEW.email, ''),
        COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. scans
CREATE TABLE IF NOT EXISTS public.scans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    category TEXT NOT NULL CHECK (category IN ('image', 'video', 'audio', 'text', 'url')),
    status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'completed', 'failed', 'inconclusive')),
    title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 240),
    input_summary TEXT,
    target_url TEXT,
    source_channel TEXT NOT NULL DEFAULT 'web' CHECK (source_channel IN ('web', 'extension', 'api')),
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_scans_user_created ON public.scans (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_scans_user_category ON public.scans (user_id, category);
CREATE INDEX IF NOT EXISTS idx_scans_status ON public.scans (status);

CREATE TRIGGER set_scans_updated_at
    BEFORE UPDATE ON public.scans
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. uploaded_files
CREATE TABLE IF NOT EXISTS public.uploaded_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scan_id UUID NOT NULL REFERENCES public.scans(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    storage_bucket TEXT NOT NULL DEFAULT 'truthlens-uploads',
    storage_path TEXT NOT NULL UNIQUE,
    original_filename TEXT NOT NULL,
    declared_mime TEXT NOT NULL,
    detected_mime TEXT NOT NULL,
    size_bytes BIGINT NOT NULL CHECK (size_bytes > 0),
    sha256_hash TEXT NOT NULL CHECK (char_length(sha256_hash) = 64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_uploaded_files_scan ON public.uploaded_files (scan_id);
CREATE INDEX IF NOT EXISTS idx_uploaded_files_user ON public.uploaded_files (user_id);

-- 4. detection_results
CREATE TABLE IF NOT EXISTS public.detection_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scan_id UUID NOT NULL REFERENCES public.scans(id) ON DELETE CASCADE,
    engine_id TEXT NOT NULL,
    engine_version TEXT NOT NULL,
    model_name TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('completed', 'skipped', 'unsupported', 'failed', 'inconclusive')),
    risk_score NUMERIC(5, 2) CHECK (risk_score IS NULL OR (risk_score >= 0 AND risk_score <= 100)),
    model_confidence NUMERIC(5, 4) CHECK (model_confidence IS NULL OR (model_confidence >= 0 AND model_confidence <= 1)),
    summary TEXT NOT NULL,
    limitations TEXT,
    raw_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    latency_ms INTEGER CHECK (latency_ms IS NULL OR latency_ms >= 0),
    executed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_detection_results_scan ON public.detection_results (scan_id);

-- 5. evidence_items
CREATE TABLE IF NOT EXISTS public.evidence_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scan_id UUID NOT NULL REFERENCES public.scans(id) ON DELETE CASCADE,
    detection_result_id UUID REFERENCES public.detection_results(id) ON DELETE CASCADE,
    severity TEXT NOT NULL CHECK (severity IN ('info', 'low', 'moderate', 'high', 'critical')),
    indicator_type TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    region_or_timestamp JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_evidence_items_scan ON public.evidence_items (scan_id);

-- 6. trust_reports
CREATE TABLE IF NOT EXISTS public.trust_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scan_id UUID NOT NULL UNIQUE REFERENCES public.scans(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    risk_level TEXT NOT NULL CHECK (risk_level IN ('low', 'moderate', 'high', 'critical', 'inconclusive')),
    overall_risk_score NUMERIC(5, 2) CHECK (overall_risk_score IS NULL OR (overall_risk_score >= 0 AND overall_risk_score <= 100)),
    model_confidence NUMERIC(5, 4) CHECK (model_confidence IS NULL OR (model_confidence >= 0 AND model_confidence <= 1)),
    provenance_status TEXT NOT NULL DEFAULT 'unavailable' CHECK (provenance_status IN ('verified', 'absent', 'tampered', 'unavailable')),
    summary TEXT NOT NULL,
    explanation TEXT NOT NULL,
    recommended_actions JSONB NOT NULL DEFAULT '[]'::jsonb,
    limitations JSONB NOT NULL DEFAULT '[]'::jsonb,
    fusion_version TEXT NOT NULL,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_trust_reports_user_generated ON public.trust_reports (user_id, generated_at DESC);

-- 7. feedback
CREATE TABLE IF NOT EXISTS public.feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scan_id UUID NOT NULL REFERENCES public.scans(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    verdict_helpful BOOLEAN NOT NULL,
    reported_issue TEXT CHECK (reported_issue IN ('false_positive', 'false_negative', 'unclear_explanation', 'bug', 'other')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_feedback_scan ON public.feedback (scan_id);
CREATE INDEX IF NOT EXISTS idx_feedback_user ON public.feedback (user_id);

-- Enable Row Level Security on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uploaded_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.detection_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evidence_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trust_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

-- RLS Policies: profiles
CREATE POLICY "Users can view own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- RLS Policies: scans
CREATE POLICY "Users can view own scans"
    ON public.scans FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own scans"
    ON public.scans FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own scans"
    ON public.scans FOR DELETE
    USING (auth.uid() = user_id);

-- RLS Policies: uploaded_files
CREATE POLICY "Users can view own uploaded files"
    ON public.uploaded_files FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own uploaded files"
    ON public.uploaded_files FOR DELETE
    USING (auth.uid() = user_id);

-- RLS Policies: detection_results (read-only for owner; service role writes)
CREATE POLICY "Users can view detection results for own scans"
    ON public.detection_results FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.scans s
            WHERE s.id = detection_results.scan_id
              AND s.user_id = auth.uid()
        )
    );

-- RLS Policies: evidence_items (read-only for owner; service role writes)
CREATE POLICY "Users can view evidence items for own scans"
    ON public.evidence_items FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.scans s
            WHERE s.id = evidence_items.scan_id
              AND s.user_id = auth.uid()
        )
    );

-- RLS Policies: trust_reports (read-only for owner; service role writes)
CREATE POLICY "Users can view own trust reports"
    ON public.trust_reports FOR SELECT
    USING (auth.uid() = user_id);

-- RLS Policies: feedback
CREATE POLICY "Users can view own feedback"
    ON public.feedback FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can create own feedback"
    ON public.feedback FOR INSERT
    WITH CHECK (
        auth.uid() = user_id
        AND EXISTS (
            SELECT 1 FROM public.scans s
            WHERE s.id = feedback.scan_id
              AND s.user_id = auth.uid()
        )
    );

-- Private Storage Bucket for uploaded artifacts
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('truthlens-uploads', 'truthlens-uploads', FALSE, 104857600)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users can read own private uploads"
    ON storage.objects FOR SELECT
    USING (
        bucket_id = 'truthlens-uploads'
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users can upload to own private folder"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'truthlens-uploads'
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users can delete own private uploads"
    ON storage.objects FOR DELETE
    USING (
        bucket_id = 'truthlens-uploads'
        AND auth.uid()::text = (storage.foldername(name))[1]
    );
