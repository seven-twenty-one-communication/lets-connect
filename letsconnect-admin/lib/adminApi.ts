import {
  AdminCallRecord,
  AdminCategory,
  AdminCoinPackage,
  AdminExpertLead,
  AdminGift,
  AdminHost,
  AdminOverview,
  AdminPayoutRequest,
  AdminReport,
  AdminTransaction,
  AdminUser,
  AuthSession,
  KycStatus,
  LeadStatus,
  MeProfile,
  PayoutStatus,
  ReportStatus,
  RuntimeConfig,
  SendOtpResponse,
  UserRole,
  UserStatus,
} from './types';

const TOKEN_STORAGE_KEY = 'letsconnect_admin_token';
const API_URL_STORAGE_KEY = 'letsconnect_admin_api_url';

export const DEFAULT_API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080/api/v1';

export function getApiBaseUrl(): string {
  if (typeof window === 'undefined') {
    return DEFAULT_API_BASE_URL;
  }
  return window.localStorage.getItem(API_URL_STORAGE_KEY) || DEFAULT_API_BASE_URL;
}

export function setApiBaseUrl(url: string): void {
  if (typeof window === 'undefined') return;
  const cleaned = url.trim().replace(/\/+$/, '');
  if (cleaned) {
    window.localStorage.setItem(API_URL_STORAGE_KEY, cleaned);
  }
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  requireAuth = true,
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (requireAuth) {
    const token = getStoredToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers,
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(
      `Cannot reach backend at ${baseUrl}. Make sure letsconnect-backend is running.`,
      0,
    );
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const text = await response.text();
      if (text) {
        try {
          const parsed = JSON.parse(text);
          if (parsed?.message) {
            message = parsed.message;
          } else {
            message = text;
          }
        } catch {
          message = text;
        }
      }
    } catch {
      // keep default message
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

// --- Auth & Runtime Config ---

export const fetchRuntimeConfig = () =>
  apiRequest<RuntimeConfig>('/auth/config', { method: 'GET' }, false);

export const sendAdminOtp = (phoneNumber: string) =>
  apiRequest<SendOtpResponse>(
    '/auth/send-otp',
    {
      method: 'POST',
      body: JSON.stringify({ phoneNumber }),
    },
    false,
  );

export const verifyAdminOtp = (phoneNumber: string, otp: string) =>
  apiRequest<AuthSession>(
    '/auth/verify-otp',
    {
      method: 'POST',
      body: JSON.stringify({ phoneNumber, otp }),
    },
    false,
  );

export const fetchMe = () => apiRequest<MeProfile>('/me', { method: 'GET' });

export const logoutAdmin = async () => {
  try {
    await apiRequest('/auth/sessions/current', { method: 'DELETE' });
  } catch {
    // always clear local session
  } finally {
    setStoredToken(null);
  }
};

export const devPromoteToAdmin = () =>
  apiRequest<{ role: string; userId: string }>('/dev/promote-admin', {
    method: 'POST',
  });

// --- Admin Overview & Payouts ---

export const fetchAdminOverview = () =>
  apiRequest<AdminOverview>('/admin/overview', { method: 'GET' });

export const fetchAdminPayouts = (status?: PayoutStatus) => {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  return apiRequest<AdminPayoutRequest[]>(`/admin/payouts${qs}`, {
    method: 'GET',
  });
};

export const processAdminPayout = (
  payoutId: string,
  payload: {
    status: 'APPROVED' | 'PAID' | 'REJECTED';
    transactionReference?: string;
    adminNotes?: string;
  },
) =>
  apiRequest<AdminPayoutRequest>(`/admin/payouts/${payoutId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

// --- Admin App Catalog (Packages, Gifts, Categories) ---

export const fetchAdminPackages = () =>
  apiRequest<AdminCoinPackage[]>('/admin/packages', { method: 'GET' });

export const createAdminPackage = (payload: {
  playProductId: string;
  displayTitle: string;
  coinAmount: number;
  bonusCoins: number;
  priceInInr: number;
  isActive?: boolean;
}) =>
  apiRequest<AdminCoinPackage>('/admin/packages', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updateAdminPackage = (
  packageId: number,
  payload: Partial<{
    displayTitle: string;
    coinAmount: number;
    bonusCoins: number;
    priceInInr: number;
    isActive: boolean;
  }>,
) =>
  apiRequest<AdminCoinPackage>(`/admin/packages/${packageId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const fetchAdminGifts = () =>
  apiRequest<AdminGift[]>('/admin/gifts', { method: 'GET' });

export const createAdminGift = (payload: {
  name: string;
  emoji: string;
  coinPrice: number;
  isActive?: boolean;
}) =>
  apiRequest<AdminGift>('/admin/gifts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updateAdminGift = (
  giftId: number,
  payload: Partial<{
    name: string;
    emoji: string;
    coinPrice: number;
    isActive: boolean;
  }>,
) =>
  apiRequest<AdminGift>(`/admin/gifts/${giftId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const fetchAdminCategories = () =>
  apiRequest<AdminCategory[]>('/admin/categories', { method: 'GET' });

export const createAdminCategory = (payload: {
  name: string;
  slug?: string;
  description?: string;
  displayOrder?: number;
  isActive?: boolean;
}) =>
  apiRequest<AdminCategory>('/admin/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updateAdminCategory = (
  categoryId: number,
  payload: Partial<{
    name: string;
    description: string;
    displayOrder: number;
    isActive: boolean;
  }>,
) =>
  apiRequest<AdminCategory>(`/admin/categories/${categoryId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

// --- Hosts, Users, Calls, Reports, Leads ---

export const fetchAdminHosts = (kycStatus?: KycStatus) => {
  const qs = kycStatus ? `?kycStatus=${encodeURIComponent(kycStatus)}` : '';
  return apiRequest<AdminHost[]>(`/admin/listeners${qs}`, { method: 'GET' });
};

export const reviewHostApplication = (
  userId: string,
  payload: {
    status: 'VERIFIED' | 'REJECTED';
    pricePerMinuteCoins?: number;
    payoutPercentage?: number;
  },
) =>
  apiRequest<{
    userId: string;
    kycStatus: KycStatus;
    pricePerMinuteCoins: number;
    payoutPercentage: number;
  }>(`/admin/listeners/${userId}/kyc`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const updateHostPricing = (
  userId: string,
  payload: {
    pricePerMinuteCoins?: number;
    payoutPercentage?: number;
    isOnline?: boolean;
  },
) =>
  apiRequest<AdminHost>(`/admin/listeners/${userId}/pricing`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const fetchAdminUsers = (search?: string, role?: UserRole | 'ALL') => {
  const params = new URLSearchParams();
  if (search && search.trim()) params.set('search', search.trim());
  if (role && role !== 'ALL') params.set('role', role);
  const qs = params.toString() ? `?${params.toString()}` : '';
  return apiRequest<AdminUser[]>(`/admin/users${qs}`, { method: 'GET' });
};

export const updateUserStatus = (userId: string, status: UserStatus) =>
  apiRequest<{ userId: string; status: UserStatus }>(
    `/admin/users/${userId}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
  );

export const adjustUserWallet = (
  userId: string,
  payload: { action: 'CREDIT' | 'DEBIT'; coins: number; reason: string },
) =>
  apiRequest<{ userId: string; coinBalance: number }>(
    `/admin/users/${userId}/wallet-adjust`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );

export const fetchAdminCalls = () =>
  apiRequest<AdminCallRecord[]>('/admin/calls', { method: 'GET' });

export const forceEndAdminCall = (callId: string) =>
  apiRequest<{ callSessionId: string; status: string }>(
    `/admin/calls/${callId}/force-end`,
    { method: 'POST' },
  );

export const fetchAdminTransactions = () =>
  apiRequest<AdminTransaction[]>('/admin/transactions', { method: 'GET' });

export const fetchAdminReports = (status: ReportStatus = 'OPEN') =>
  apiRequest<AdminReport[]>(
    `/admin/reports?status=${encodeURIComponent(status)}`,
    { method: 'GET' },
  );

export const updateAdminReport = (
  reportId: string,
  status: 'REVIEWED' | 'ACTIONED',
) =>
  apiRequest<{ reportId: string; status: ReportStatus }>(
    `/admin/reports/${reportId}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
  );

export const fetchAdminLeads = (status?: LeadStatus | 'ALL') => {
  const qs =
    status && status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : '';
  return apiRequest<AdminExpertLead[]>(`/admin/leads${qs}`, { method: 'GET' });
};

export const updateAdminLeadStatus = (
  leadId: string,
  status: LeadStatus,
  notes?: string,
) =>
  apiRequest<{ leadId: string; status: LeadStatus }>(
    `/admin/leads/${leadId}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status, notes }),
    },
  );
