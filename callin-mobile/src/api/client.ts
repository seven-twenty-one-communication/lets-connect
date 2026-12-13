import axios from 'axios';
import Config from 'react-native-config';
import * as Keychain from 'react-native-keychain';

const API_BASE_URL =
  Config.REACT_APP_API_BASE_URL ??
  'http://10.0.2.2:8080/api/v1';
const ACCESS_TOKEN_SERVICE = 'letsconnect.access-token';
const REFRESH_TOKEN_SERVICE = 'letsconnect.refresh-token';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

apiClient.interceptors.request.use(async config => {
  const credentials = await Keychain.getGenericPassword({
    service: ACCESS_TOKEN_SERVICE,
  });
  const token = credentials ? credentials.password : null;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function saveAccessToken(token: string): Promise<void> {
  await Keychain.setGenericPassword('letsconnect', token, {
    service: ACCESS_TOKEN_SERVICE,
  });
}

export async function getAccessToken(): Promise<string | null> {
  const credentials = await Keychain.getGenericPassword({
    service: ACCESS_TOKEN_SERVICE,
  });
  return credentials ? credentials.password : null;
}

export async function clearAccessToken(): Promise<void> {
  await Keychain.resetGenericPassword({
    service: ACCESS_TOKEN_SERVICE,
  });
  await Keychain.resetGenericPassword({
    service: REFRESH_TOKEN_SERVICE,
  });
}

export async function getRefreshToken(): Promise<string | null> {
  const credentials = await Keychain.getGenericPassword({
    service: REFRESH_TOKEN_SERVICE,
  });
  return credentials ? credentials.password : null;
}

export async function refreshSession(): Promise<AuthTokenPair> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) {
    throw new Error('No refresh session');
  }
  const response = await axios.post<AuthTokenPair>(
    '/auth/sessions/refresh',
    {refreshToken},
    {
      baseURL: API_BASE_URL,
      timeout: 10000,
      headers: {'Content-Type': 'application/json'},
    },
  );
  await saveAccessToken(response.data.accessToken);
  await Keychain.setGenericPassword('letsconnect', response.data.refreshToken, {
    service: REFRESH_TOKEN_SERVICE,
  });
  return response.data;
}

export interface AuthTokenPair {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
}

export interface AuthUser {
  id: string;
  nickname: string;
  avatarUrl: string;
  profileState: 'INCOMPLETE' | 'ACTIVE';
}

export interface AuthSession extends AuthTokenPair {
  user: AuthUser;
  isNewUser: boolean;
  coinBalance: number;
}

export async function sendOtp(phoneNumber: string): Promise<void> {
  await apiClient.post('/auth/send-otp', {phoneNumber});
}

export async function verifyOtp(
  phoneNumber: string,
  otp: string,
): Promise<AuthSession> {
  const response = await apiClient.post<AuthSession>('/auth/verify-otp', {
    phoneNumber,
    otp,
  });
  await saveAccessToken(response.data.accessToken);
  await Keychain.setGenericPassword('letsconnect', response.data.refreshToken, {
    service: REFRESH_TOKEN_SERVICE,
  });
  return response.data;
}

export interface MeProfile {
  userId: string;
  nickname: string;
  avatarUrl: string;
  photoHidden?: boolean;
  gender?: string;
  ageGroup?: string;
  bio?: string;
  city?: string;
  topics?: string[];
  preferredLanguages: string[];
  role: 'USER' | 'LISTENER' | 'ADMIN';
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string;
  iconUrl?: string;
}

export interface ListenerProfile {
  userId: string;
  nickname: string;
  avatarUrl: string;
  languages: string[];
  bio?: string;
  pricePerMinuteCoins: number;
  isOnline: boolean;
  isOnCall: boolean;
  kycStatus: 'NOT_SUBMITTED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
  categories: Category[];
}

export interface IncomingCall {
  callSessionId: string;
  callerNickname: string;
  callerAvatarUrl: string;
  categoryName: string;
  ratePerMinuteCoins: number;
}

export interface WalletBalance {
  userId: string;
  coinBalance: number;
}

export type CallState =
  | 'INITIATED'
  | 'RINGING'
  | 'ACCEPTED'
  | 'CONNECTED'
  | 'COMPLETED'
  | 'REJECTED'
  | 'MISSED'
  | 'BUSY'
  | 'FAILED';

// Chat and voice-room controllers are mounted at /api/*, outside the /api/v1 base URL.
export const API_ROOT_URL = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

export interface ChatMessage {
  id: string;
  senderId: string;
  recipientId: string;
  messageText: string;
  isRead: boolean;
  createdAt: string;
}

export async function getChatMessages(userA: string, userB: string): Promise<ChatMessage[]> {
  const response = await apiClient.get<ChatMessage[]>(`${API_ROOT_URL}/api/chat/messages`, {
    params: {userA, userB},
  });
  return response.data;
}

export async function sendChatMessage(
  senderId: string,
  recipientId: string,
  messageText: string,
): Promise<ChatMessage> {
  const response = await apiClient.post<ChatMessage>(`${API_ROOT_URL}/api/chat/send`, {
    senderId,
    recipientId,
    messageText,
  });
  return response.data;
}

export async function getMe(): Promise<MeProfile> {
  const response = await apiClient.get<MeProfile>('/me');
  return response.data;
}

export async function updateProfile(data: {
  nickname?: string;
  avatarUrl?: string;
  gender?: string;
  ageGroup?: string;
  bio?: string;
  city?: string;
  preferredLanguages?: string[];
}): Promise<MeProfile> {
  const response = await apiClient.patch<MeProfile>('/me', data);
  return response.data;
}

export type PhotoVisibility = 'EVERYONE' | 'CONTACTS' | 'NOBODY';
export type ProfileVisibility = 'PUBLIC' | 'MATCHES_ONLY' | 'HIDDEN';
export type MessagePermission = 'EVERYONE' | 'CONTACTS' | 'NOBODY';

export interface PrivacySettings {
  photoVisibility: PhotoVisibility;
  showOnlineStatus: boolean;
  profileVisibility: ProfileVisibility;
  messagePermission: MessagePermission;
  pushNewMessagesEnabled: boolean;
  pushIncomingCallsEnabled: boolean;
  pushPayoutUpdatesEnabled: boolean;
  updatedAt?: string;
}

export async function getSettings(): Promise<PrivacySettings> {
  const response = await apiClient.get<PrivacySettings>('/me/settings');
  return response.data;
}

export async function updateSettings(settings: Omit<PrivacySettings, 'updatedAt'>): Promise<PrivacySettings> {
  const response = await apiClient.put<PrivacySettings>('/me/settings', settings);
  return response.data;
}

export interface Conversation {
  peerUserId: string;
  nickname: string;
  avatarUrl: string | null;
  photoHidden: boolean;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
}

export async function getConversations(page = 0, size = 30): Promise<Conversation[]> {
  const response = await apiClient.get<Conversation[]>('/chats', {params: {page, size}});
  return response.data;
}

export async function markChatRead(peerUserId: string): Promise<void> {
  await apiClient.post(`/chats/${peerUserId}/read`);
}

export async function restoreSession(): Promise<boolean> {
  const accessToken = await getAccessToken();
  const refreshToken = await getRefreshToken();
  if (!accessToken && !refreshToken) {
    return false;
  }

  if (accessToken) {
    try {
      await getMe();
      return true;
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      if (status === 403) {
        await clearAccessToken();
        return false;
      }
      if (status !== 401) {
        throw error;
      }
    }
  }

  if (!refreshToken) {
    await clearAccessToken();
    return false;
  }

  try {
    await refreshSession();
    await getMe();
    return true;
  } catch (error) {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    if (status === 401 || status === 403) {
      await clearAccessToken();
      return false;
    }
    throw error;
  }
}

export async function updateMyProfile(
  profile: Pick<MeProfile, 'nickname'> & Partial<Pick<MeProfile, 'preferredLanguages'>>,
): Promise<MeProfile> {
  const response = await apiClient.patch<MeProfile>('/me', profile);
  return response.data;
}

export async function getCategories(): Promise<Category[]> {
  const response = await apiClient.get<Category[]>('/categories');
  return response.data;
}

export interface DiscoverHost {
  userId: string;
  nickname: string;
  avatarUrl: string;
  languages: string[];
  bio: string;
  pricePerMinuteCoins: number;
  isOnline: boolean;
  isOnCall: boolean;
  ratingAvg: number;
  /** Optional: only present if the server starts reporting photo hiding. */
  photoHidden?: boolean;
  totalReviews?: number;
  totalCallsCompleted?: number;
  categories: Array<{id: number; name: string; slug: string}>;
}

export async function discoverHosts(
  topic: string = 'all',
  language?: string,
): Promise<DiscoverHost[]> {
  const response = await apiClient.get<DiscoverHost[]>('/discover', {
    params: {topic, language},
  });
  return response.data;
}

export async function getListenerProfile(userId: string): Promise<DiscoverHost> {
  const response = await apiClient.get<DiscoverHost>(`/listeners/${userId}`);
  return response.data;
}

export async function applyAsHost(data: {
  userId: string;
  bio?: string;
  categoryIds: number[];
  pricePerMinuteCoins: number;
  payoutUpiId?: string;
}): Promise<{status: string; listenerId: string}> {
  const response = await apiClient.post('/listeners/apply', data);
  return response.data;
}

export async function getListenerMe(): Promise<DiscoverHost> {
  const response = await apiClient.get<DiscoverHost>('/listeners/me');
  return response.data;
}

export async function updateListenerOnlineStatus(online: boolean): Promise<{status: string; message: string}> {
  const response = await apiClient.patch('/listeners/me', {isOnline: online});
  return response.data;
}

export async function getVoiceRooms(): Promise<{
  id: string;
  title: string;
  topic: string;
  currentListeners: number;
  maxParticipants: number;
  pricePerMinuteCoins: number;
  hostName: string;
  hostAvatarUrl: string;
  isLive: boolean;
}[]> {
  const response = await apiClient.get(`${API_ROOT_URL}/api/rooms`);
  return response.data || [];
}

export interface CallToken {
  callSessionId: string;
  channelName: string;
  agoraAppId: string;
  agoraToken: string;
  ratePerMinuteCoins: number;
  callerBalance?: number;
}

export async function initiateCall(
  callerId: string,
  listenerId: string,
  categoryId?: number,
): Promise<CallToken> {
  const response = await apiClient.post<CallToken>('/calls', {
    callerId,
    listenerId,
    categoryId,
  });
  return response.data;
}

export async function acceptCall(callId: string): Promise<CallToken> {
  const response = await apiClient.post<CallToken>(`/calls/${callId}/accept`);
  return response.data;
}

export async function rejectCall(callId: string): Promise<void> {
  await apiClient.post(`/calls/${callId}/reject`);
}

export async function endCall(callId: string): Promise<void> {
  await apiClient.post(`/calls/${callId}/end`);
}

export async function getCallStatus(
  callId: string,
): Promise<{callSessionId: string; status: CallState}> {
  const response = await apiClient.get<{
    callSessionId: string;
    status: CallState;
  }>(`/calls/${callId}`);
  return response.data;
}

export async function confirmCallAudio(callId: string): Promise<void> {
  await apiClient.post(`/calls/${callId}/confirm-audio`);
}

export async function getWalletBalance(): Promise<WalletBalance> {
  const response = await apiClient.get<WalletBalance>('/me/wallet');
  return response.data;
}

export async function blockUser(
  userId: string,
  blockedUserId: string,
): Promise<void> {
  await apiClient.post(`/safety/${userId}/blocks`, {blockedUserId});
}

export async function reportUser(
  userId: string,
  reportedUserId: string,
  reason: string,
): Promise<void> {
  await apiClient.post(`/safety/${userId}/reports`, {
    reportedUserId,
    reason,
  });
}

export async function getMyListenerProfile(): Promise<ListenerProfile | null> {
  const response = await apiClient.get<ListenerProfile | null>('/listeners/me');
  return response.status === 204 ? null : response.data;
}

export async function applyAsListener(
  userId: string,
  application: {
    bio: string;
    pricePerMinuteCoins: number;
    categoryIds: number[];
  },
): Promise<void> {
  await apiClient.post('/listeners/apply', {
    userId,
    ...application,
  });
}

export async function setListenerOnline(userId: string): Promise<ListenerProfile> {
  const response = await apiClient.post<ListenerProfile>(
    `/listeners/${userId}/toggle-online`,
  );
  return response.data;
}

export async function getIncomingCalls(): Promise<IncomingCall[]> {
  const response = await apiClient.get<IncomingCall[]>('/listeners/me/incoming-calls');
  return response.data;
}

export interface CallHistoryItem {
  callSessionId: string;
  role: 'CALLER' | 'LISTENER';
  peerUserId: string;
  peerNickname: string;
  peerAvatarUrl: string;
  peerPhotoHidden?: boolean;
  status: CallState;
  ratePerMinuteCoins: number;
  durationSeconds: number;
  totalCoinsCharged: number;
  listenerCoinsEarned: number;
  initiatedAt: string;
  reviewed: boolean;
}

export async function getCallHistory(): Promise<CallHistoryItem[]> {
  const response = await apiClient.get<CallHistoryItem[]>('/calls/history');
  return response.data;
}

export async function submitCallReview(
  callId: string,
  payload: {rating: number; feedbackTags?: string; reviewText?: string},
): Promise<void> {
  await apiClient.post(`/calls/${callId}/review`, payload);
}

export interface CoinPackage {
  id: number;
  playProductId: string;
  coinAmount: number;
  bonusCoins: number;
  priceInInr: number;
  displayTitle: string;
}

export interface CoinTransaction {
  id: string;
  amount: number;
  balanceAfter: number;
  transactionType: string;
  description?: string;
  createdAt: string;
}

export async function getCoinPackages(): Promise<CoinPackage[]> {
  const response = await apiClient.get<CoinPackage[]>('/me/wallet/packages');
  return response.data;
}

export async function getWalletTransactions(): Promise<CoinTransaction[]> {
  const response = await apiClient.get<CoinTransaction[]>('/me/wallet/transactions');
  return response.data;
}

export async function addTestCoins(userId: string, coins: number = 100): Promise<number> {
  const response = await apiClient.post<{newBalance: number}>(
    `${API_ROOT_URL}/api/wallet/${userId}/add-test-coins`,
    null,
    {params: {coins}},
  );
  return response.data.newBalance;
}

export interface BlockedUser {
  userId: string;
  nickname: string;
  createdAt: string;
}

export async function getBlockedUsers(userId: string): Promise<BlockedUser[]> {
  const response = await apiClient.get<BlockedUser[]>(`/safety/${userId}/blocks`);
  return response.data;
}

export async function unblockUser(userId: string, blockedUserId: string): Promise<void> {
  await apiClient.delete(`/safety/${userId}/blocks/${blockedUserId}`);
}

export async function deleteMyAccount(): Promise<void> {
  await apiClient.delete('/me');
}

export interface PayoutItem {
  id: string;
  coinsRedeemed: number;
  grossAmountInr: number;
  tdsPercentage: number;
  netAmountInr: number;
  upiId: string;
  status: string;
  createdAt: string;
}

export async function requestPayout(payload: {
  coinsToRedeem: number;
  upiId: string;
  panNumber?: string;
}): Promise<PayoutItem> {
  const response = await apiClient.post<PayoutItem>('/payouts/request', payload);
  return response.data;
}

export async function getMyPayouts(): Promise<PayoutItem[]> {
  const response = await apiClient.get<PayoutItem[]>('/payouts/my');
  return response.data;
}

export interface RandomMatchStatus {
  matchId?: string;
  status: string;
  sessionId?: string;
  peerUserId?: string;
  peerNickname?: string;
}

export async function startRandomMatch(topicId?: number): Promise<RandomMatchStatus> {
  const response = await apiClient.post<RandomMatchStatus>('/matches/start', {
    ...(topicId !== undefined ? {topicId} : {}),
  });
  return response.data;
}

export async function getRandomMatchStatus(): Promise<RandomMatchStatus> {
  const response = await apiClient.get<RandomMatchStatus>('/matches/status');
  return response.data;
}

export async function cancelRandomMatch(): Promise<void> {
  await apiClient.post('/matches/cancel');
}

export interface PaymentOrderResponse {
  orderId: string;
  providerOrderId: string;
  amountInr: number;
  coinsToCredit: number;
  status: string;
}

export async function createPaymentOrder(
  coinPackageId: number,
  idempotencyKey: string,
): Promise<PaymentOrderResponse> {
  const response = await apiClient.post<PaymentOrderResponse>(
    '/payments/orders',
    {coinPackageId},
    {headers: {'Idempotency-Key': idempotencyKey}},
  );
  return response.data;
}

export async function verifyPaymentOrder(payload: {
  orderId: string;
  paymentId: string;
  signature: string;
}): Promise<{status: string}> {
  const response = await apiClient.post<{status: string}>('/payments/verify', payload);
  return response.data;
}

export interface VoiceRoomParticipant {
  userId: string;
  nickname: string;
  avatarUrl?: string;
}

export async function joinVoiceRoom(roomId: string, userId: string): Promise<void> {
  await apiClient.post(`${API_ROOT_URL}/api/rooms/${roomId}/join`, {userId});
}

export async function leaveVoiceRoom(roomId: string, userId: string): Promise<void> {
  await apiClient.post(`${API_ROOT_URL}/api/rooms/${roomId}/leave`, {userId});
}

export async function getVoiceRoomParticipants(
  roomId: string,
): Promise<VoiceRoomParticipant[]> {
  const response = await apiClient.get<VoiceRoomParticipant[]>(
    `${API_ROOT_URL}/api/rooms/${roomId}/participants`,
  );
  return response.data || [];
}
