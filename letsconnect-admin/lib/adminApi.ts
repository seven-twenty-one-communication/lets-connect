const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080/api/v1';

const TOKEN_KEY = 'connecto_admin_token';

export function getAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setAdminToken(token: string): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(TOKEN_KEY, token);
  }
}

export function clearAdminToken(): void {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(TOKEN_KEY);
  }
}

async function adminFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getAdminToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers || {}),
    },
  });

  if (res.status === 401 || res.status === 403) {
    throw new Error('UNAUTHORIZED');
  }
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export async function requestAdminOtp(phoneNumber: string): Promise<void> {
  await fetch(`${API_BASE}/auth/send-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phoneNumber }),
  }).then(async res => {
    if (!res.ok) {
      throw new Error(await res.text());
    }
  });
}

export async function verifyAdminOtp(phoneNumber: string, otp: string): Promise<string> {
  const res = await fetch(`${API_BASE}/auth/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phoneNumber, otp }),
  });
  if (!res.ok) {
    throw new Error(await res.text());
  }
  const data = (await res.json()) as { accessToken: string };
  setAdminToken(data.accessToken);
  return data.accessToken;
}

export interface AdminOverview {
  totalUsers: number;
  totalListeners: number;
  onlineListeners: number;
  pendingKyc: number;
  pendingLeads: number;
  openReports: number;
  pendingPayouts: number;
  totalCalls: number;
}

export interface ExpertLeadItem {
  id: string;
  fullName: string;
  phoneNumber: string;
  gender: string;
  primaryLanguage: string;
  preferredSlot: string;
  status: string;
  notes?: string;
  createdAt: string;
}

export interface AdminListenerItem {
  userId: string;
  nickname: string;
  phoneNumber: string;
  bio: string;
  pricePerMinuteCoins: number;
  kycStatus: 'NOT_SUBMITTED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
  isOnline: boolean;
  isOnCall: boolean;
  ratingAvg: number;
  totalCallsCompleted: number;
}

export interface AdminReportItem {
  reportId: string;
  reporterId: string;
  reportedUserId: string;
  reason: string;
  details: string;
  status: 'OPEN' | 'REVIEWED' | 'ACTIONED';
  createdAt: string;
}

export interface AdminPayoutItem {
  id: string;
  listenerId: string;
  listenerNickname: string;
  coinsRedeemed: number;
  grossAmountInr: number;
  tdsPercentage: number;
  netAmountInr: number;
  upiId: string;
  status: string;
  payoutReference: string;
  createdAt: string;
}

export const getAdminOverview = () => adminFetch<AdminOverview>('/admin/overview');

export const getExpertLeads = (status?: string) =>
  adminFetch<ExpertLeadItem[]>(
    status ? `/admin/leads?status=${encodeURIComponent(status)}` : '/admin/leads',
  );

export const updateLeadStatus = (leadId: string, status: string, notes?: string) =>
  adminFetch(`/admin/leads/${leadId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, ...(notes !== undefined ? { notes } : {}) }),
  });

export const getAdminListeners = (kycStatus?: string) =>
  adminFetch<AdminListenerItem[]>(
    kycStatus ? `/admin/listeners?kycStatus=${encodeURIComponent(kycStatus)}` : '/admin/listeners',
  );

export const updateListenerKyc = (userId: string, status: 'VERIFIED' | 'REJECTED') =>
  adminFetch(`/admin/listeners/${userId}/kyc`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });

export const getAdminReports = (status: 'OPEN' | 'REVIEWED' | 'ACTIONED' = 'OPEN') =>
  adminFetch<AdminReportItem[]>(`/admin/reports?status=${status}`);

export const updateAdminReport = (reportId: string, status: 'REVIEWED' | 'ACTIONED') =>
  adminFetch(`/admin/reports/${reportId}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });

export const getAdminPayouts = () => adminFetch<AdminPayoutItem[]>('/admin/payouts');

export const updateAdminPayoutStatus = (
  payoutId: string,
  status: string,
  payoutReference?: string,
) =>
  adminFetch(`/admin/payouts/${payoutId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, ...(payoutReference ? { payoutReference } : {}) }),
  });
