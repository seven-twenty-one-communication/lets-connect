# CallIn Backend API Contract

Base: `/api/v1` (legacy aliases still exist for backward compatibility).

## Error format

```json
{ "message": "..." }
```

Common codes: `400, 401, 403, 404, 409, 429, 502`.

## Auth (`/auth`)

### `POST /api/v1/auth/send-otp`
- **Auth**: public
- **Body**
```json
{ "phoneNumber": "+919876543210" }
```
- **200**
```json
{ "status": "SUCCESS", "message": "OTP sent successfully" }
```
- **Rules**: OTP expiry, resend cooldown, attempt lock, request-window rate limit, hashed OTP storage.

### `POST /api/v1/auth/verify-otp`
- **Auth**: public
- **Body**
```json
{ "phoneNumber": "+919876543210", "otp": "123456" }
```
- **200** returns access + refresh tokens and profile summary.
- **400** invalid/expired OTP.

### `POST /api/v1/auth/sessions/refresh`
- **Auth**: public (refresh token)
- **Body** `{ "refreshToken": "..." }`
- **200** rotated tokens.
- **401/403** invalid, expired or inactive account.

### `DELETE /api/v1/auth/sessions/current`
- **Auth**: bearer
- **200** `{ "status":"REVOKED" }`

---

## Profile + settings (`/me`, `/profiles`)

### `GET /api/v1/me`
- Returns current profile with privacy-filtered avatar fields:
```json
{
  "userId":"uuid","nickname":"Friend_123","avatarUrl":null,"photoHidden":true,
  "bio":"","city":"","topics":["anxiety"],"preferredLanguages":["Hindi"],
  "gender":"male","ageGroup":"25-34","avatarMode":"GENERATED",
  "generatedAvatarSeed":"1234","generatedAvatarColor":"#4A90E2","role":"USER"
}
```

### `PATCH /api/v1/me`
- **Body** (all optional): `nickname, avatarUrl, bio, city, topics[], gender, ageGroup, preferredLanguages[], avatarMode, generatedAvatarSeed, generatedAvatarColor`.
- **Validation**: bio<=300, city<=50, topics<=10 and active/valid.

### `POST /api/v1/me/avatar`
- **Auth**: bearer
- **Multipart**: `file`
- **Validation**: png/jpeg/webp, <=5MB, image decode + EXIF stripped in dummy storage.
- **200**
```json
{ "status":"UPDATED","provider":"dummy","avatarUrl":"http://..." }
```

### `DELETE /api/v1/me/avatar`
- Reverts to generated avatar.

### `GET /api/v1/me/settings`
### `PUT /api/v1/me/settings`
- **Body**
```json
{
  "photoVisibility":"NOBODY",
  "showOnlineStatus":false,
  "profileVisibility":"PUBLIC",
  "messagePermission":"CONTACTS",
  "pushNewMessagesEnabled":true,
  "pushIncomingCallsEnabled":true,
  "pushPayoutUpdatesEnabled":true
}
```

### `POST /api/v1/me/devices`
- Registers device token for push.

---

## Topics (`/topics`)

### `GET /api/v1/topics?q=&activeOnly=true`
### `GET /api/v1/topics/me`
### `PUT /api/v1/topics/me`
- Body: `{ "topicIds":[1,2,3] }` (max 10)
### `DELETE /api/v1/topics/me/{topicId}`

---

## Wallet + payments

### Wallet read APIs
- `GET /api/v1/wallet/packages`
- `GET /api/v1/wallet/balance`
- `GET /api/v1/wallet/transactions?page=0&size=50`
- `GET /api/v1/wallet/transactions/{id}`

### Order creation
`POST /api/v1/wallet/orders` (alias of `/api/v1/payments/orders`)
- Header: `Idempotency-Key`
- Body: `{ "coinPackageId": 1 }`
- Returns provider/local order details and status.

### Verify payment
`POST /api/v1/wallet/verify` (alias of `/api/v1/payments/verify`)
- Body: `{ "orderId":"...", "paymentId":"...", "signature":"..." }`
- Credits wallet only once, transactionally.

### Payment webhook
`POST /api/webhooks/payments` (alias also under `/api/v1/payments/webhooks/razorpay`)
- Requires verified provider signature.
- Idempotent by provider event id.

---

## Listener earnings + withdrawals

### `GET /api/v1/listeners/me/earnings`
- Query: `fromDate=YYYY-MM-DD`, `toDate=YYYY-MM-DD`, `page`, `size`
- Returns:
```json
{
  "grossEarningsCoins":1000,
  "platformCommissionCoins":0,
  "netEarningsCoins":1000,
  "availableBalanceCoins":800,
  "pendingBalanceCoins":200,
  "withdrawnCoins":0,
  "periodGrossEarningsCoins":200,
  "history":[
    {
      "transactionId":"uuid","amountCoins":100,
      "callReference":"call_uuid","transactionReference":"call_uuid",
      "createdAt":"...","description":"..."
    }
  ]
}
```

### `POST /api/v1/payouts/request`
- Header optional: `Idempotency-Key`
- Body:
```json
{ "coinsToRedeem": 100, "upiId":"name@bank", "panNumber":"ABCDE1234F" }
```
- Validates min/max amount and available balance.
- Reserves balance (does not mark paid).

### `GET /api/v1/payouts/my`
### `GET /api/v1/payouts/my/{payoutId}`

### Admin payout status
`PATCH /api/v1/admin/payouts/{payoutId}/status`
- Supports transitions:
  - `REQUESTED -> PROCESSING`
  - `REQUESTED|PROCESSING -> PAID` (settles reserved balance + immutable ledger entry)
  - `REQUESTED|PROCESSING -> FAILED|CANCELLED` (releases reservation)

---

## Chat

### Legacy compatibility
- `GET /api/chat/messages?userA=&userB=&page=&size=`
- `POST /api/chat/send`

### New
- `GET /api/v1/chats?page=0&size=20`
- `POST /api/v1/chats/{peerUserId}/read`

**Rules**: blocked users denied, message-permission enforced, send rate limiting, WebSocket payload avatar is privacy-filtered.

---

## Calls + rooms

### Calls
- `POST /api/v1/calls` / `/api/v1/calls/initiate`
- `POST /api/v1/calls/{id}/accept`
- `POST /api/v1/calls/{id}/reject`
- `POST /api/v1/calls/{id}/confirm-audio`
- `POST /api/v1/calls/{id}/end`
- `GET /api/v1/calls/{id}`
- `GET /api/v1/calls/history`
- `POST /api/v1/calls/{id}/review`

Server is authoritative for state and billing. Client-submitted duration is ignored.

### Rooms
- `GET /api/rooms`
- `POST /api/rooms`
- `POST /api/rooms/{roomId}/join`
- `POST /api/rooms/{roomId}/leave`
- `GET /api/rooms/{roomId}/participants`

---

## Random Match (`/api/v1/matches`)

- `POST /start` start matchmaking with optional `topicId`, `preferredGender`, `preferredAgeGroup`
- `GET /status`
- `POST /{matchId}/accept`
- `POST /{matchId}/reject`
- `POST /cancel`
- `GET /history?page=0&size=20`

**Rules**: no self-match, no duplicate active request, blocklist respected, request timeout and match expiry handled server-side.

---

## Provider notes (dummy-backed vs real)

- OTP: **dummy-backed in dev/test**, blocked in prod by startup guard.
- Wallet order/verify flow: supports real provider integration; dev can use simulated provider.
- Voice/audio transport: token issuance implemented; audio media still **dummy-backed** until real RTC rollout.
