import type {
  EngineCapability,
  HealthStatus,
  ProfilePreferences,
  ScanHistoryItem,
  TrustReport,
} from '../types/truthlens';

const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://127.0.0.1:8000').replace(
  /\/+$/,
  '',
);

export class ApiError extends Error {
  status: number;
  details: unknown;

  constructor(message: string, status: number, details: unknown = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  accessToken?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }

  if (!response.ok) {
    const detail =
      typeof parsed === 'object' && parsed !== null && 'detail' in parsed
        ? (parsed as { detail: unknown }).detail
        : parsed;
    const message =
      typeof detail === 'string'
        ? detail
        : typeof detail === 'object' && detail !== null && 'message' in detail
          ? String((detail as { message: unknown }).message)
          : `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, detail);
  }

  return parsed as T;
}

export const truthlensApi = {
  getHealth: () => requestJson<HealthStatus>('/api/v1/health'),
  getEngines: () => requestJson<EngineCapability[]>('/api/v1/engines'),
  getHistory: (token: string) =>
    requestJson<{ items: ScanHistoryItem[]; count: number; supabase_admin_configured: boolean }>(
      '/api/v1/history',
      { method: 'GET' },
      token,
    ),
  deleteHistoryItem: (scanId: string, token: string) =>
    requestJson<{ deleted: boolean; scan_id: string }>(
      `/api/v1/history/${encodeURIComponent(scanId)}`,
      { method: 'DELETE' },
      token,
    ),
  getReport: (reportId: string, token: string) =>
    requestJson<TrustReport>(
      `/api/v1/reports/${encodeURIComponent(reportId)}`,
      { method: 'GET' },
      token,
    ),
  analyzeText: (content: string, senderContext: string | undefined, token: string) =>
    requestJson<TrustReport>(
      '/api/v1/analyze/text',
      {
        method: 'POST',
        body: JSON.stringify({ content, sender_context: senderContext || undefined }),
      },
      token,
    ),
  analyzeUrl: (url: string, token: string) =>
    requestJson<TrustReport>(
      '/api/v1/analyze/url',
      {
        method: 'POST',
        body: JSON.stringify({ url }),
      },
      token,
    ),
  analyzeMedia: (category: 'image' | 'video' | 'audio', file: File, token: string) => {
    const form = new FormData();
    form.append('file', file);
    return requestJson<unknown>(
      `/api/v1/analyze/${category}`,
      {
        method: 'POST',
        body: form,
      },
      token,
    );
  },
  submitFeedback: (
    payload: {
      scan_id: string;
      verdict_helpful: boolean;
      reported_issue?: string;
      notes?: string;
    },
    token: string,
  ) =>
    requestJson<{ accepted: boolean; scan_id: string }>(
      '/api/v1/feedback',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token,
    ),
  getProfile: (token: string) =>
    requestJson<ProfilePreferences>('/api/v1/profile', { method: 'GET' }, token),
  updateProfile: (
    payload: {
      retention_days: number;
      notify_high_risk: boolean;
      notify_weekly_digest: boolean;
    },
    token: string,
  ) =>
    requestJson<ProfilePreferences>(
      '/api/v1/profile',
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      token,
    ),
};
