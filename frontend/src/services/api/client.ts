import { useAuthStore } from '../../store/useAppStore';
import { handleOfflineRequest } from './offlineAdapter';

const API_BASE = '/api/v1';

const isStaticDemoHost = () =>
  import.meta.env.VITE_STATIC_DEMO === 'true' ||
  (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io'));

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const { token, user } = useAuthStore.getState();

  if (isStaticDemoHost()) {
    return handleOfflineRequest<T>(path, options, user);
  }

  const headers: Record<string, string> = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers as Record<string, string> | undefined),
  };

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    return handleOfflineRequest<T>(path, options, user);
  }

  if (res.status === 404 && !res.headers.get('X-Request-Id')) {
    return handleOfflineRequest<T>(path, options, user);
  }

  if (!res.ok) {
    let errMsg = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (typeof data?.detail === 'string') errMsg = data.detail;
      else if (data?.detail?.message_en) errMsg = data.detail.message_en;
    } catch {
      // ignore json parse error
    }
    throw new Error(errMsg);
  }
  return res.json();
}

export const api = {
  // Auth
  requestOtp: (mobile: string) => request<any>('/auth/otp/request', { method: 'POST', body: JSON.stringify({ mobile }) }),
  verifyOtp: (payload: { mobile: string; otp: string; full_name: string; district_id?: string; consent_granted: boolean }) =>
    request<any>('/auth/otp/verify', { method: 'POST', body: JSON.stringify(payload) }),
  verifyEkyc: (aadhaar_last4_or_vid: string, provider = 'AADHAAR_EKYC') =>
    request<any>('/auth/ekyc/verify', { method: 'POST', body: JSON.stringify({ aadhaar_last4_or_vid, provider }) }),
  demoSwitch: (role: string) => request<any>('/auth/demo-switch', { method: 'POST', body: JSON.stringify({ role }) }),
  revealPii: (entity_type: string, entity_id: string, reason: string) =>
    request<any>('/auth/pii/reveal', { method: 'POST', body: JSON.stringify({ entity_type, entity_id, reason }) }),

  // Vetri TN & GoTN / KYG
  getHome: () => request<any>('/vetri/home'),
  getDistricts: () => request<any[]>('/vetri/districts'),
  getDepartments: () => request<any[]>('/vetri/departments'),
  getDepartmentMicrosite: (slug: string) => request<any>(`/vetri/departments/${slug}`),
  getProjects: (params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => Boolean(v))).toString();
    return request<any[]>(`/vetri/projects${qs ? `?${qs}` : ''}`);
  },
  getProjectDetail: (id: string) => request<any>(`/vetri/projects/${id}`),
  submitProjectFeedback: (id: string, payload: any) =>
    request<any>(`/vetri/projects/${id}/feedback`, { method: 'POST', body: JSON.stringify(payload) }),
  getGos: (q = '') => request<any[]>(`/vetri/gos${q ? `?q=${encodeURIComponent(q)}` : ''}`),

  // Makkal Arangam
  getDemands: (params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => Boolean(v))).toString();
    return request<any[]>(`/makkal/demands${qs ? `?${qs}` : ''}`);
  },
  getDemandDetail: (id: string) => request<any>(`/makkal/demands/${id}`),
  createDemand: (payload: any) => request<any>('/makkal/demands', { method: 'POST', body: JSON.stringify(payload) }),
  signDemand: (id: string) => request<any>(`/makkal/demands/${id}/sign`, { method: 'POST' }),
  commentDemand: (id: string, body: string) =>
    request<any>(`/makkal/demands/${id}/comments`, { method: 'POST', body: JSON.stringify({ body }) }),
  verifyAtr: (id: string, status: 'CONFIRMED' | 'DISPUTED', dispute_reason?: string) =>
    request<any>(`/makkal/demands/${id}/verify-atr`, { method: 'POST', body: JSON.stringify({ status, dispute_reason }) }),
  submitAppeal: (moderation_id: string, appeal_reason: string) =>
    request<any>(`/makkal/appeals/${moderation_id}`, { method: 'POST', body: JSON.stringify({ appeal_reason }) }),

  // Linking
  searchLinkableProjects: (q: string, district_id?: string) => {
    const qs = new URLSearchParams({ q, ...(district_id ? { district_id } : {}) }).toString();
    return request<any[]>(`/linking/projects/search?${qs}`);
  },
  getNotifications: () => request<any[]>('/linking/notifications'),

  // Cockpit & Gap Highlighter
  getCommandSummary: () => request<any>('/cockpit/command-summary'),
  getCategoryDetail: (slug: string) => request<any>(`/cockpit/category/${encodeURIComponent(slug)}`),
  getAttentionQueue: (params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => Boolean(v))).toString();
    return request<any>(`/cockpit/attention-queue${qs ? `?${qs}` : ''}`);
  },
  getDossier: (entityType: string, entityId: string) => request<any>(`/cockpit/dossier/${entityType}/${entityId}`),
  annotateGap: (gapId: string, status: string, note: string) =>
    request<any>(`/cockpit/gaps/${gapId}/annotate`, { method: 'POST', body: JSON.stringify({ status, note }) }),
  getClusters: () => request<any[]>('/cockpit/clusters'),
  getDistrictGaps: () => request<any>('/cockpit/analytics/district-gaps'),

  // Workflow, CMS & AI
  getNodalInbox: () => request<any>('/workflow/inbox'),
  updateDemandStatus: (id: string, to_status: string, remarks?: string) =>
    request<any>(`/workflow/demands/${id}/status`, { method: 'PATCH', body: JSON.stringify({ to_status, remarks }) }),
  publishAtr: (id: string, payload: any) =>
    request<any>(`/workflow/demands/${id}/atr`, { method: 'POST', body: JSON.stringify(payload) }),
  createDirective: (payload: any) =>
    request<any>('/workflow/directives', { method: 'POST', body: JSON.stringify(payload) }),
  advanceDirective: (id: string, stage: string) =>
    request<any>(`/workflow/directives/${id}/stage`, { method: 'PATCH', body: JSON.stringify({ stage }) }),
  getAssemblyQueue: () => request<any[]>('/workflow/assembly-queue'),

  cmsCreateProject: (payload: any) => request<any>('/cms/projects', { method: 'POST', body: JSON.stringify(payload) }),
  cmsUpdateProjectStatus: (id: string, payload: any) =>
    request<any>(`/cms/projects/${id}/status`, { method: 'PATCH', body: JSON.stringify(payload) }),
  cmsExtractGo: (payload: any) => request<any>('/cms/gos/extract', { method: 'POST', body: JSON.stringify(payload) }),
  getDataHygiene: () => request<any[]>('/cms/data-hygiene'),

  findSimilarDemands: (payload: any) =>
    request<any>('/ai/similar-demands', { method: 'POST', body: JSON.stringify(payload) }),
  normalizeVoice: (transcript: string, district_id?: string) =>
    request<any>('/ai/normalize-voice', { method: 'POST', body: JSON.stringify({ transcript, district_id }) }),
  copilotChat: (payload: any) => request<any>('/ai/copilot/chat', { method: 'POST', body: JSON.stringify(payload) }),
  draftAtr: (demandId: string) => request<any>(`/ai/draft-atr/${demandId}`, { method: 'POST' }),
  extractDirective: (payload: any) =>
    request<any>('/ai/extract-directive', { method: 'POST', body: JSON.stringify(payload) }),
  getModerationQueue: () => request<any[]>('/ai/moderation/queue'),
  decideModeration: (id: string, decision: 'APPROVED' | 'REJECTED', notes?: string) =>
    request<any>(`/ai/moderation/${id}/decide`, { method: 'POST', body: JSON.stringify({ decision, notes }) }),

  // Phase A: Compliance, DPDP, Feature Flags, Audit & Non-Aadhaar
  getGrievanceOfficer: () => request<any>('/config/grievance-officer'),
  verifyNonAadhaar: (id_type: string, id_number_last4: string) =>
    request<any>('/auth/verify-non-aadhaar', { method: 'POST', body: JSON.stringify({ id_type, id_number_last4 }) }),
  getUserActivity: () => request<any[]>('/auth/activity'),
  getFeatureFlags: () => request<any[]>('/admin/feature-flags'),
  updateFeatureFlag: (key: string, value: boolean) =>
    request<any>(`/admin/feature-flags/${key}`, { method: 'PUT', body: JSON.stringify({ value }) }),
  createDpdpRequest: (payload: { request_type: string; description: string }) =>
    request<any>('/privacy/requests', { method: 'POST', body: JSON.stringify(payload) }),
  listDpdpRequests: () => request<any[]>('/privacy/requests'),
  getBreaches: () => request<any[]>('/admin/breaches'),
  createBreach: (payload: { title: string; severity: string; summary: string }) =>
    request<any>('/admin/breaches', { method: 'POST', body: JSON.stringify(payload) }),
  getAuditLogs: (params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => Boolean(v))).toString();
    return request<any[]>(`/admin/audit-logs${qs ? `?${qs}` : ''}`);
  },

  // Phase B: Executive Analytics, Citizen Dashboard, Public Directories, Outbox & Drift
  getExecutiveAnalytics: () => request<any>('/analytics/executive'),
  getCitizenDashboard: () => request<any>('/makkal/me/dashboard'),
  getNotifPrefs: () => request<any>('/auth/preferences'),
  updateNotifPrefs: (payload: { in_app: boolean; sms: boolean; email: boolean; whatsapp: boolean }) =>
    request<any>('/auth/preferences', { method: 'PUT', body: JSON.stringify(payload) }),
  getAssets: () => request<any[]>('/vetri/assets'),
  getServices: () => request<any[]>('/vetri/services'),
  getOutboxEvents: () => request<any[]>('/integration/outbox'),
  replayOutboxEvent: (id: string) => request<any>(`/integration/outbox/${id}/replay`, { method: 'POST' }),
  getModerationDrift: () => request<any>('/ai/moderation/drift-metrics'),

  // Phase C: Accountability Graph, Blockers, Decisions, Data Sources & Field Verification
  getCrossDeptCases: () => request<any[]>('/workflow/cross-dept-cases'),
  closeCrossDeptCase: (id: string, closure_evidence_id: string) =>
    request<any>(`/workflow/cross-dept-cases/${id}/close`, { method: 'PATCH', body: JSON.stringify({ closure_evidence_id }) }),
  getDecisions: () => request<any[]>('/workflow/decisions'),
  createDecision: (payload: any) => request<any>('/workflow/decisions', { method: 'POST', body: JSON.stringify(payload) }),
  getDataSources: () => request<any>('/admin/data-sources'),
  getFieldVerifications: () => request<any[]>('/workflow/field-verifications'),
  createFieldVerification: (payload: any) =>
    request<any>('/workflow/field-verifications', { method: 'POST', body: JSON.stringify(payload) }),
  getExecutiveBrief: () => request<any>('/analytics/executive-brief'),
};
