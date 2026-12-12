import type {
  AsyncJobSubmission,
  EngineCapability,
  HealthStatus,
  JobStatusResponse,
  ProfilePreferences,
  ScanHistoryItem,
  TrustReport,
} from '../types/truthlens';

const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');
const API_BASE = RAW_API_BASE || (import.meta.env.DEV ? 'http://127.0.0.1:8000' : '');

export const isApiConfigured = Boolean(API_BASE);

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
  if (!API_BASE) {
    throw new ApiError(
      'Backend API URL (VITE_API_BASE_URL) is not configured for this build.',
      503,
    );
  }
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
  analyzeMediaWithProgress: (
    category: 'image' | 'video' | 'audio',
    file: File,
    token: string,
    onProgress: (percent: number) => void,
  ): Promise<
    | { kind: 'report'; data: TrustReport }
    | { kind: 'job'; data: AsyncJobSubmission }
  > =>
    new Promise((resolve, reject) => {
      if (!API_BASE) {
        reject(
          new ApiError(
            'Backend API URL (VITE_API_BASE_URL) is not configured for this build.',
            503,
          ),
        );
        return;
      }
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${API_BASE}/api/v1/analyze/${category}`);
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && evt.total > 0) {
          onProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      };

      xhr.onload = () => {
        let parsed: unknown = null;
        try {
          parsed = xhr.responseText ? JSON.parse(xhr.responseText) : null;
        } catch {
          parsed = xhr.responseText;
        }
        if (xhr.status === 202) {
          onProgress(100);
          resolve({ kind: 'job', data: parsed as AsyncJobSubmission });
          return;
        }
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress(100);
          resolve({ kind: 'report', data: parsed as TrustReport });
          return;
        }
        const detail =
          typeof parsed === 'object' && parsed !== null && 'detail' in parsed
            ? (parsed as { detail: unknown }).detail
            : parsed;
        const msg =
          typeof detail === 'string'
            ? detail
            : typeof detail === 'object' && detail !== null && 'message' in detail
              ? String((detail as { message: unknown }).message)
              : `Upload failed with status ${xhr.status}`;
        reject(new ApiError(msg, xhr.status, detail));
      };

      xhr.onerror = () => {
        reject(new ApiError('Network error while uploading media to backend.', 0));
      };

      const form = new FormData();
      form.append('file', file);
      xhr.send(form);
    }),
  getJobStatus: (jobId: string, token: string) =>
    requestJson<JobStatusResponse>(
      `/api/v1/jobs/${encodeURIComponent(jobId)}`,
      { method: 'GET' },
      token,
    ),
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
