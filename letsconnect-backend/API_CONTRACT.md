# API contract and versioning

## Runtime and common rules

Base URL in the mobile client: `REACT_APP_API_BASE_URL`, defaulting to `http://10.0.2.2:8080/api/v1` for the Android emulator. A physical device must use a reachable development LAN address or approved secure tunnel. Production uses HTTPS; secrets must not be placed in the mobile environment.

Authenticated calls use `Authorization: Bearer <access-token>`. New endpoints use `/api/v1`. Responses are JSON DTOs, not JPA entities. Existing validation errors are `{ "message": "..." }`; common status codes are 400 invalid input, 401 missing/expired authentication, 403 forbidden, 404 missing resource, 409 duplicate/state conflict, 502 provider unavailable and 5xx service failures. Do not return stack traces or provider secrets.

Pagination is zero-based (`page=0`, `size=50`, max 100) where supported. Current list responses are arrays rather than a shared page envelope. Add a consistent page metadata object only through a compatible versioned contract.

Local/development profiles expose generated OpenAPI at `/v3/api-docs` and Swagger UI at `/swagger-ui.html`. These endpoints are disabled by default and explicitly disabled for staging/production. Generated path/request details depend on Spring MVC validation/controller annotations; this document remains the canonical cross-screen mapping for behavior and known gaps.

## Authentication and profile

| Method and route | Auth | Request | Response / behavior |
|---|---|---|---|
| `POST /api/v1/auth/send-otp` | Public | `{ "phoneNumber": "+919876543210" }` | Generic accepted message; OTP is not returned. Backend provider configured per profile. |
| `POST /api/v1/auth/verify-otp` | Public | `{ "phoneNumber": "+919876543210", "otp": "123456" }` | `{accessToken, token, refreshToken, expiresAt, user, userId, nickname, avatarUrl, isNewUser, coinBalance}`. OTP backend validates expiry/attempts and is one-use. |
| `POST /api/v1/auth/sessions/refresh` | Public with refresh credential | `{ "refreshToken": "..." }` | Rotates refresh credential and returns `{accessToken, refreshToken, expiresAt}`. |
| `DELETE /api/v1/auth/sessions/current` | JWT | None | Revokes sessions for the authenticated account (implementation currently loads all sessions before filtering; optimize). |
| `GET /api/v1/me` | JWT | None | `{userId, nickname, avatarUrl, gender, ageGroup, preferredLanguages, role}`. |
| `PATCH /api/v1/me` | JWT | Optional `nickname`, `avatarUrl`, `gender`, `ageGroup`, `preferredLanguages` | Updated profile response. Current request limits are nickname 2–50, avatar URL 2000, gender/age group 20, at most 10 languages of up to 30 chars. |
| `GET /api/v1/profiles/{userId}` | JWT | UUID path | Public summary. Privacy preferences are not yet modeled; sensitive profile disclosure needs explicit policy. |
| `DELETE /api/v1/me` | JWT | None | Suspends account and deletes refresh sessions; this is not a full data-erasure workflow. |

## Discovery, call, review and safety

| Method and route | Auth | Request | Response / business validation |
|---|---|---|---|
| `GET /api/v1/categories` | JWT | None | Active categories. |
| `GET /api/v1/discover?topic=&language=` | JWT | Optional filters | Verified online listener summaries; excludes self and users blocked in either direction. No pagination yet. |
| `POST /api/v1/calls` | JWT | `{callerId, listenerId, categoryId?}` | Call token/session, Agora App ID/token, server-defined rate and caller balance. Caller ID must match JWT; listener eligibility, online/busy, block and minimum wallet balance validated. |
| `POST /api/v1/calls/{id}/accept` | JWT | None | Accepting listener gets Agora credentials; must be the addressed listener and state must permit acceptance. |
| `POST /api/v1/calls/{id}/reject?reason=` | JWT | Optional reason | Terminal rejection; participant/state validation. |
| `POST /api/v1/calls/{id}/confirm-audio` | JWT | None | Transitions accepted call to connected and starts billing. **Current event is caller-client reported, not an Agora server-confirmed media event.** |
| `POST /api/v1/calls/{id}/end?reason=` | JWT | Optional disconnect reason | Finalize and settle call; authenticated participant. |
| `GET /api/v1/calls/{id}` | JWT | Call UUID | Status, participant-only. |
| `GET /api/v1/calls/history?page=&size=` | JWT | Page | Current user's call history, bounded page. |
| `POST /api/v1/calls/{id}/review` | JWT | `{rating, feedbackTags?, reviewText?}` | Caller review; validate completed eligible call, 1..5, unique per call. |
| `POST /api/v1/safety/{userId}/blocks` | JWT | `{blockedUserId}` | User ID must match JWT. |
| `DELETE /api/v1/safety/{userId}/blocks/{blockedUserId}` | JWT | Path IDs | Removes current user's block. |
| `GET /api/v1/safety/{userId}/blocks` | JWT | Path user ID | Current user's blocks. |
| `POST /api/v1/safety/{userId}/reports` | JWT | `{reportedUserId, reason, details?}` | Validated report recorded for moderation. |

## Wallet, gateway, hosts and payout

| Method and route | Auth | Request | Response / business validation |
|---|---|---|---|
| `GET /api/v1/me/wallet` | JWT | None | `{userId, coinBalance}`. |
| `GET /api/v1/me/wallet/packages` | JWT | None | `{id, playProductId, coinAmount, bonusCoins, priceInInr, displayTitle}`; names aligned with the existing mobile client. |
| `GET /api/v1/me/wallet/transactions?page=&size=` | JWT | Page | `{id, amount, balanceAfter, transactionType, referenceId, description, createdAt}`; names aligned with the existing mobile client. |
| `POST /api/v1/me/wallet/verify-play-purchase` | JWT | `{userId, signedData, signature, productId, orderId}` | Verifies Google Play purchase server-side and credits idempotently; account ID must match JWT. |
| `POST /api/v1/payments/orders` | JWT | `Idempotency-Key` plus `{coinPackageId}` | Server creates order using active package amount; response contains local/provider order, amount, coins, checkout key, status. |
| `POST /api/v1/payments/verify` | JWT | `{orderId, paymentId, signature}` | Verifies checkout signature and fetches provider capture before credit. |
| `POST /api/v1/payments/webhooks/razorpay` | Razorpay signature | Raw JSON bytes; `x-razorpay-event-id`, `x-razorpay-signature` | Signature over exact body; duplicate IDs persisted. No end-to-end provider sandbox verification has been performed. |
| `GET /api/v1/listeners/me` | JWT | None | Own listener/KYC/availability profile or empty result. |
| `GET /api/v1/listeners/me/incoming-calls` | JWT | None | Calls for current verified listener. |
| `POST /api/v1/listeners/apply` | JWT | Listener application (bio, rate and category IDs) | Creates/updates application; current client sends user ID; backend must bind it to JWT rather than trust payload. |
| `POST /api/v1/listeners/{userId}/toggle-online` | JWT | None | Toggle current listener availability; own ID and KYC required. |
| `POST /api/v1/payouts/request` | JWT | `{coinsToRedeem, upiId, panNumber?}` | Validated payout request; backend determines balances, INR, TDS and status. |
| `GET /api/v1/payouts/my` | JWT | None | Current user's payout requests. |

## Chat and voice rooms (legacy route gaps)

The existing controllers use `/api/chat` and `/api/rooms`, not `/api/v1/...`; the mobile API client currently has no chat or room service functions. Existing chat supports message history by participant pair and sending a message. Existing rooms support listing, creating, joining, leaving and listing participants. Before mobile integration, bind participant identity to JWT in every operation, enforce blocks/privacy, and add versioned aliases or migrate the route mapping without duplicate service implementations. Confirm membership in server-side code before issuing any room voice credentials.

## Error, retry and idempotency contract

Mobile must display safe API errors from the JSON `message` field, distinguish network/timeouts from business rejections, and avoid retrying non-idempotent operations unless protected by a server idempotency key. OTP send, call creation, chat send, payment order and payout retry behavior require explicit idempotency/rate-limit policies. Financial balance/status must be refreshed from the server after completion; do not derive it from a client timer.

The existing `/api/dev/listener/verify` and `/api/wallet/{userId}/add-test-coins` routes are development utilities and must not be exposed or called in production.
