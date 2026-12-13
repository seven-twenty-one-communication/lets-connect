# API Contract (v1)

Errors use:

```json
{ "message": "..." }
```

Auth required on all endpoints except `/api/v1/auth/**`, payment webhooks, and health/docs routes.

## Auth (`/api/v1/auth`)

- `POST /send-otp` body: `{ "phoneNumber": "+9198..." }` → `{ "status":"SUCCESS","message":"OTP sent successfully" }`
- `POST /verify-otp` body: `{ "phoneNumber":"...","otp":"123456" }` → `{accessToken, token, refreshToken, expiresAt, user, userId, nickname, avatarUrl, isNewUser, coinBalance}`
- `POST /sessions/refresh` body: `{ "refreshToken":"..." }` → `{accessToken, refreshToken, expiresAt}`
- `DELETE /sessions/current` → `{ "status":"REVOKED" }`

## Me/Profile (`/api/v1`)

- `GET /me` → `{userId,nickname,avatarUrl,photoHidden,gender,ageGroup,bio,city,preferredLanguages,topics,avatarMode,generatedAvatarSeed,generatedAvatarColor,role}`
- `PATCH /me` body (all optional): `nickname, avatarUrl, bio, city, topics[], gender, ageGroup, preferredLanguages[], avatarMode, generatedAvatarSeed, generatedAvatarColor` → same as `GET /me`
- `DELETE /me` → `{ "status":"DELETION_REQUESTED" }` (soft-delete + anonymisation)
- `POST /me/avatar` multipart `file` (png/jpeg/webp, <=5MB) → `{ "status":"UPDATED","provider":"dummy|...","avatarUrl":"..." }`
- `DELETE /me/avatar` → `{ "status":"DELETED" }`
- `POST /me/devices` body: `{ "deviceToken":"..." }` → `{ "status":"REGISTERED" }`
- `GET /me/settings` → `{photoVisibility,showOnlineStatus,profileVisibility,messagePermission,pushNewMessagesEnabled,pushIncomingCallsEnabled,pushPayoutUpdatesEnabled,updatedAt}`
- `PUT /me/settings` same body shape as above → updated settings
- `GET /profiles/{userId}` → profile projection with privacy filtering (`avatarUrl` can be `null`, `photoHidden=true`)

## Discovery/Listeners

- `GET /api/v1/discover?topic=&language=` → listener cards, privacy-filtered avatars and online status.
- `GET /api/v1/listeners`
- `GET /api/v1/listeners/{userId}` (404 if hidden by privacy rules)
- `GET /api/v1/listeners/me`
- `GET /api/v1/listeners/me/incoming-calls`
- `POST /api/v1/listeners/apply`
- `POST /api/v1/listeners/{userId}/toggle-online`
- `POST /api/v1/listeners/{userId}/voice-intro`

## Safety (`/api/v1/safety`)

- `POST /{userId}/blocks`
- `DELETE /{userId}/blocks/{blockedUserId}`
- `GET /{userId}/blocks`
- `POST /{userId}/reports`

## Chat

Legacy:

- `GET /api/chat/messages?userA=&userB=&page=&size=`
- `POST /api/chat/send` body `{senderId,recipientId,messageText}` (JWT user must equal senderId; rate-limited; privacy + block checks)

New:

- `GET /api/v1/chats?page=&size=` → `[{peerUserId,nickname,avatarUrl,photoHidden,lastMessage,lastMessageTime,unreadCount}]`
- `POST /api/v1/chats/{peerUserId}/read` → `{status,updated}`

## Calls (`/api/v1/calls`)

- `POST /` or `/initiate`
- `POST /{callId}/accept`
- `POST /{callId}/confirm-audio`
- `POST /{callId}/reject`
- `POST /{callId}/end`
- `GET /{callId}`
- `GET /history`
- `POST /{callId}/review`

Call history responses are privacy-filtered (`peerAvatarUrl` can be null with `photoHidden=true`).

## Rooms (`/api/rooms`)

- `GET /`
- `POST /`
- `POST /{roomId}/join`
- `POST /{roomId}/leave`
- `GET /{roomId}/participants`

Participants and host avatar fields are privacy-filtered.

## Wallet/Payments

Wallet:

- `GET /api/v1/me/wallet`
- `GET /api/v1/me/wallet/packages`
- `GET /api/v1/me/wallet/transactions`
- `POST /api/v1/me/wallet/verify-play-purchase`

Gateway:

- `POST /api/v1/wallet/orders` (alias of `/api/v1/payments/orders`) with `Idempotency-Key`
- `POST /api/v1/wallet/verify` (alias of `/api/v1/payments/verify`)
- `POST /api/webhooks/payments` (alias of `/api/v1/payments/webhooks/razorpay`)

## Payouts (`/api/v1/payouts`)

- `POST /request`
- `GET /my`

## Error codes used

- `400` invalid input/state
- `401` missing/invalid auth
- `403` forbidden/blocked/privacy or message permission denied
- `404` resource missing/hidden
- `409` conflict
- `429` rate limit
- `502` provider unavailable
