import type { EngineCapability, HealthStatus } from '../types/truthlens';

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
    requestJson<{ items: unknown[]; count: number; supabase_configured: boolean }>(
      '/api/v1/history',
      { method: 'GET' },
      token,
    ),
  analyzeText: (content: string, senderContext: string | undefined, token: string) =>
    requestJson<unknown>(
      '/api/v1/analyze/text',
      {
        method: 'POST',
        body: JSON.stringify({ content, sender_context: senderContext || undefined }),
      },
      token,
    ),
  analyzeUrl: (url: string, token: string) =>
    requestJson<unknown>(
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
};
