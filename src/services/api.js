// Centralized API service. Every backend call goes through request().
// Nothing here fabricates a response: failures are thrown as ApiError and the UI decides how to show them.

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '');
const TIMEOUT_MS = 8000;

export class ApiError extends Error {
  constructor(message, { status = null, kind = 'http' } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.kind = kind; // 'unreachable' | 'invalid' | 'http'
  }
}

function formatDetail(detail) {
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail.map((d) => `${(d.loc || []).slice(1).join('.') || 'input'}: ${d.msg}`).join('; ');
  }
  return null;
}

async function request(path, { method = 'GET', body, headers = {} } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const text = await res.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        throw new ApiError('The server returned a response that is not JSON.', { status: res.status, kind: 'invalid' });
      }
    }
    if (!res.ok) {
      throw new ApiError(formatDetail(data?.detail) || `Request failed (HTTP ${res.status}).`, { status: res.status, kind: 'http' });
    }
    return data;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err.name === 'AbortError') throw new ApiError('The request timed out.', { kind: 'unreachable' });
    throw new ApiError('Cannot reach the backend API.', { kind: 'unreachable' });
  } finally {
    clearTimeout(timer);
  }
}

const roleHeader = (role) => ({ 'X-Demo-Role': role });

export const api = {
  getDashboard: () => request('/dashboard'),
  getWeather: () => request('/weather'),
  getZones: () => request('/zones'),
  predictFireRisk: (payload) => request('/predict/fire-risk', { method: 'POST', body: payload }),
  predictBurnedArea: (payload) => request('/predict/burned-area', { method: 'POST', body: payload }),
  getBurnedAreaEvaluation: () => request('/models/burned-area/evaluation'), // extension endpoint
  getAlerts: () => request('/alerts'),
  createAlert: (payload, role) => request('/alerts', { method: 'POST', body: payload, headers: roleHeader(role) }),
  acknowledgeAlert: (id, payload, role) =>
    request(`/alerts/${encodeURIComponent(id)}/acknowledge`, { method: 'PATCH', body: payload, headers: roleHeader(role) }),
  generateChecklist: (payload) => request('/agent/generate-checklist', { method: 'POST', body: payload }),
};
