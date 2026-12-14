export type KycStatus = 'NOT_SUBMITTED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
export type UserRole = 'USER' | 'LISTENER' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'BANNED';
export type ReportStatus = 'OPEN' | 'REVIEWED' | 'ACTIONED';
export type LeadStatus = 'PENDING_REVIEW' | 'CONTACTED' | 'APPROVED' | 'REJECTED';
export type PayoutStatus = 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED';

export interface RuntimeConfig {
  sandboxMode: boolean;
  mockOtp: boolean;
  mockPayments: boolean;
  mockVoice: boolean;
  autoAcceptCalls: boolean;
}

export interface SendOtpResponse {
  status: string;
  message: string;
  debugOtp?: string;
  sandboxMode?: boolean;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  user: {
    id: string;
    nickname: string;
    avatarUrl: string;
    profileState: string;
  };
  isNewUser: boolean;
  coinBalance: number;
}

export interface MeProfile {
  userId: string;
  phoneNumber?: string;
  nickname: string;
  avatarUrl: string;
  role: UserRole;
  kycStatus?: KycStatus | null;
}

export interface AdminOverview {
  totalUsers: number;
  activeUsers: number;
  restrictedUsers: number;
  verifiedHosts: number;
  onlineHosts: number;
  onCallHosts: number;
  pendingHostApplications: number;
  pendingPayoutsCount: number;
  pendingPayoutsCoins: number;
  totalPaidOutCoins: number;
  openReports: number;
  totalReports: number;
  pendingLeads: number;
  totalLeads: number;
  totalCalls: number;
  totalCallMinutes: number;
  totalCoinsCharged: number;
  totalPlatformCommission: number;
  totalWalletCoins: number;
  totalHostEarnedCoins: number;
}

export interface AdminPayoutRequest {
  id: string;
  userId: string;
  hostName: string;
  hostPhone: string;
  coinsRequested: number;
  amountInr: number;
  upiId: string;
  status: PayoutStatus;
  transactionReference: string | null;
  adminNotes: string | null;
  createdAt: string | null;
  processedAt: string | null;
}

export interface AdminCoinPackage {
  id: number;
  playProductId: string;
  displayTitle: string;
  coinAmount: number;
  bonusCoins: number;
  priceInInr: number;
  isActive: boolean;
}

export interface AdminGift {
  id: number;
  name: string;
  emoji: string;
  coinPrice: number;
  isActive: boolean;
}

export interface AdminCategory {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface AdminHost {
  userId: string;
  fullName: string;
  phoneNumber: string;
  gender: string | null;
  languages: string[];
  preferredTimeSlots: string | null;
  kycStatus: KycStatus;
  pricePerMinuteCoins: number;
  payoutPercentage: number;
  isOnline: boolean;
  isOnCall: boolean;
  ratingAvg: number;
  totalCallsCompleted: number;
  totalMinutesSpoken: number;
  earnedCoinsBalance: number;
  createdAt: string | null;
}

export interface AdminUser {
  userId: string;
  nickname: string;
  phoneNumber: string;
  gender: string | null;
  languages: string[];
  role: UserRole;
  status: UserStatus;
  coinBalance: number;
  earnedCoinsBalance: number;
  createdAt: string | null;
}

export interface AdminCallRecord {
  callSessionId: string;
  channelName: string;
  callerId: string;
  callerNickname: string;
  listenerId: string;
  listenerNickname: string;
  status: string;
  ratePerMinuteCoins: number;
  durationSeconds: number;
  totalCoinsCharged: number;
  listenerCoinsEarned: number;
  platformCommissionCoins: number;
  disconnectReason: string | null;
  initiatedAt: string | null;
  endedAt: string | null;
}

export interface AdminTransaction {
  id: string;
  userId: string;
  userNickname: string;
  userPhone: string;
  amount: number;
  balanceAfter: number;
  type: string;
  referenceId: string | null;
  description: string | null;
  createdAt: string | null;
}

export interface AdminReport {
  reportId: string;
  reporterId: string;
  reporterNickname: string;
  reportedUserId: string;
  reportedNickname: string;
  reportedUserStatus: UserStatus;
  reason: string;
  details: string;
  status: ReportStatus;
  createdAt: string | null;
}

export interface AdminExpertLead {
  id: string;
  fullName: string;
  phoneNumber: string;
  gender: string;
  primaryLanguage: string;
  preferredSlot: string;
  status: LeadStatus;
  notes: string | null;
  createdAt: string | null;
  reviewedAt: string | null;
}
