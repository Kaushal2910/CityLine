import type {
  ActivityItem,
  AdminOverview,
  AuthResponse,
  BusPass,
  ClerkStats,
  FareConfig,
  FareQuote,
  NotificationFeed,
  PageResponse,
  PassSummary,
  PassType,
  Receipt,
  Renewal,
  RenewalStatus,
  RouteInfo,
  User,
} from './types';

const TOKEN_KEY = 'cityline.token';
const BASE = import.meta.env.VITE_API_URL ?? '';

export const tokenStore = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token: string) {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* storage unavailable */
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* storage unavailable */
    }
  },
};

export class ApiError extends Error {
  status: number;
  code: string;
  fieldErrors: Record<string, string>;

  constructor(message: string, status: number, code = 'error', fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

type Options = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
};

async function request<T>(path: string, options: Options = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    });
  } catch (error) {
    if ((error as Error).name === 'AbortError') throw error;
    throw new ApiError('Cannot reach the pass office right now. Check your connection and try again.', 0, 'network_error');
  }

  if (response.status === 401) {
    tokenStore.clear();
    window.dispatchEvent(new Event('cityline:unauthorized'));
  }

  // Spring ProblemDetail errors answer with application/problem+json, so match on json broadly.
  const contentType = response.headers.get('content-type') ?? '';
  const payload = contentType.includes('json') ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const message =
      (payload && (payload.detail || payload.title)) ||
      'Something went wrong. Please try again in a moment.';
    throw new ApiError(message, response.status, payload?.code ?? 'error', payload?.fieldErrors ?? {});
  }

  return payload as T;
}

export const api = {
  login: (email: string, password: string) =>
    request<AuthResponse>('/api/auth/login', { method: 'POST', body: { email, password } }),

  register: (payload: { fullName: string; email: string; password: string; phone?: string }) =>
    request<AuthResponse>('/api/auth/register', { method: 'POST', body: payload }),

  me: () => request<User>('/api/auth/me'),

  updateProfile: (payload: { fullName?: string; phone?: string; address?: string }) =>
    request<User>('/api/auth/me', { method: 'PATCH', body: payload }),

  routes: (activeOnly = true) => request<RouteInfo[]>(`/api/catalog/routes?activeOnly=${activeOnly}`),

  passTypes: (activeOnly = true) => request<PassType[]>(`/api/catalog/pass-types?activeOnly=${activeOnly}`),

  fareConfig: () => request<FareConfig>('/api/catalog/fare-config'),

  updateFareConfig: (payload: Omit<FareConfig, 'allowedDurations'>) =>
    request<FareConfig>('/api/admin/fare-config', { method: 'PUT', body: payload }),

  fareQuote: (passTypeId: number, routeId: number, durationMonths: number) =>
    request<FareQuote>('/api/catalog/fare-quote', {
      method: 'POST',
      body: { passTypeId, routeId, durationMonths },
    }),

  passes: () => request<BusPass[]>('/api/passes'),

  currentPass: () => request<BusPass | null>('/api/passes/current'),

  pass: (id: number) => request<BusPass>(`/api/passes/${id}`),

  renewals: () => request<Renewal[]>('/api/renewals'),

  renewal: (id: number) => request<Renewal>(`/api/renewals/${id}`),

  createRenewal: (payload: {
    passTypeId: number;
    routeId: number;
    durationMonths: number;
    busPassId?: number | null;
    documentName?: string | null;
    contactPhone?: string | null;
    passengerNote?: string | null;
  }) => request<Renewal>('/api/renewals', { method: 'POST', body: payload }),

  cancelRenewal: (id: number) => request<Renewal>(`/api/renewals/${id}/cancel`, { method: 'POST' }),

  payRenewal: (id: number, method: string) =>
    request<Receipt>(`/api/renewals/${id}/pay`, { method: 'POST', body: { method } }),

  queue: (params: { status?: RenewalStatus | 'ALL'; passTypeId?: number; q?: string; page?: number; size?: number }) => {
    const search = new URLSearchParams();
    if (params.status && params.status !== 'ALL') search.set('status', params.status);
    if (params.passTypeId) search.set('passTypeId', String(params.passTypeId));
    if (params.q) search.set('q', params.q);
    search.set('page', String(params.page ?? 0));
    search.set('size', String(params.size ?? 10));
    return request<PageResponse<Renewal>>(`/api/review/queue?${search.toString()}`);
  },

  queueDetail: (id: number) => request<Renewal>(`/api/review/queue/${id}`),

  decide: (id: number, approve: boolean, remark: string) =>
    request<Renewal>(`/api/review/queue/${id}/decision`, {
      method: 'POST',
      body: { approve, remark },
    }),

  queueCounts: () => request<Record<string, number>>('/api/review/counts'),

  clerkStats: () => request<ClerkStats>('/api/review/stats'),

  notifications: () => request<NotificationFeed>('/api/notifications'),

  markAllRead: () => request<{ status: string }>('/api/notifications/read-all', { method: 'POST' }),

  markRead: (id: number) => request<{ status: string }>(`/api/notifications/${id}/read`, { method: 'POST' }),

  summary: () => request<PassSummary>('/api/insights/summary'),

  overview: () => request<AdminOverview>('/api/insights/overview'),

  activity: () => request<ActivityItem[]>('/api/insights/activity'),

  users: () => request<User[]>('/api/admin/users'),

  createRoute: (payload: Omit<RouteInfo, 'id'>) =>
    request<RouteInfo>('/api/admin/routes', { method: 'POST', body: payload }),

  updateRoute: (id: number, payload: Omit<RouteInfo, 'id'>) =>
    request<RouteInfo>(`/api/admin/routes/${id}`, { method: 'PUT', body: payload }),

  retireRoute: (id: number) => request<void>(`/api/admin/routes/${id}`, { method: 'DELETE' }),

  createPassType: (payload: Omit<PassType, 'id'>) =>
    request<PassType>('/api/admin/pass-types', { method: 'POST', body: payload }),

  updatePassType: (id: number, payload: Omit<PassType, 'id'>) =>
    request<PassType>(`/api/admin/pass-types/${id}`, { method: 'PUT', body: payload }),
};
