export type ScanCategory = 'image' | 'video' | 'audio' | 'text' | 'url';

export type ScanStatus =
  | 'queued'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'inconclusive';

export type RiskLevel = 'low' | 'moderate' | 'high' | 'critical' | 'inconclusive';

export type ProvenanceStatus = 'verified' | 'absent' | 'tampered' | 'unavailable';

export type SeverityLevel = 'info' | 'low' | 'moderate' | 'high' | 'critical';

export interface EngineCapability {
  engine_id: string;
  category: ScanCategory;
  display_name: string;
  model_name: string;
  model_version: string;
  phase: string;
  status: 'active' | 'unavailable';
  intended_task: string;
  limitations: string[];
}

export interface HealthStatus {
  status: string;
  service: string;
  version: string;
  environment: string;
  timestamp: string;
  supabase_configured: boolean;
  supabase_status: string;
  engines_registered: number;
  engines_active: number;
}

export interface EvidenceItem {
  id: string;
  severity: SeverityLevel;
  indicator_type: string;
  title: string;
  description: string;
  region_or_timestamp?: {
    label: string;
    coordinates?: string;
    timestamp_range?: string;
  } | null;
}

export interface EngineResult {
  engine_id: string;
  engine_version: string;
  model_name: string;
  status: 'completed' | 'skipped' | 'unsupported' | 'failed' | 'inconclusive';
  risk_score: number | null;
  model_confidence: number | null;
  summary: string;
  limitations: string | null;
  latency_ms: number | null;
  evidence: EvidenceItem[];
}

export interface TrustReport {
  scan_id: string;
  title: string;
  category: ScanCategory;
  status: ScanStatus;
  risk_level: RiskLevel;
  overall_risk_score: number | null;
  model_confidence: number | null;
  provenance_status: ProvenanceStatus;
  summary: string;
  explanation: string;
  recommended_actions: string[];
  limitations: string[];
  engine_results: EngineResult[];
  evidence_items: EvidenceItem[];
  fusion_version: string;
  generated_at: string;
  persisted?: boolean;
  persistence_note?: string | null;
  is_illustrative_specimen?: boolean;
}

export interface ScanHistoryItem {
  id: string;
  category: ScanCategory;
  status: ScanStatus;
  title: string;
  input_summary: string | null;
  source_channel: 'web' | 'extension' | 'api';
  created_at: string;
  completed_at: string | null;
  risk_level?: RiskLevel | null;
  overall_risk_score?: number | null;
}

export interface AsyncJobSubmission {
  analysis_id: string;
  job_id: string;
  analysis_type: ScanCategory;
  processing_status: ScanStatus;
  message: string;
}

export interface JobStatusResponse {
  analysis_id: string;
  job_id: string;
  analysis_type: ScanCategory;
  processing_status: ScanStatus;
  progress_message: string;
  error_message?: string | null;
  report?: TrustReport | null;
}

export interface ProfilePreferences {
  id: string;
  email: string | null;
  retention_days: number;
  notify_high_risk: boolean;
  notify_weekly_digest: boolean;
  persisted: boolean;
}
