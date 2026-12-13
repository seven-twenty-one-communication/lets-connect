# Mobile/backend integration plan and status

## Source-of-truth choice

The active runtime remains `letsconnect-mobile/App.tsx` with the current `CallInScreens.tsx` UI. `src/production/ExistingApp.tsx` is a separate, partially integrated app and is not in the navigation tree. Integrate the active screen components in place to preserve their approved layout; do not replace the UI with the older screen tree without explicit approval.

## Existing mobile networking

`src/api/client.ts` already provides Axios, configurable `REACT_APP_API_BASE_URL`, emulator default `http://10.0.2.2:8080/api/v1`, 10-second timeout, Keychain access/refresh token storage and a JWT request interceptor. `refreshSession()` exists but is not a concurrency-safe automatic 401 flow. Keep this layer and improve it rather than add another client. No `AbortSignal`/cancellation contract or universal normalized API error is currently used.

## Ordered integration checklist

| Vertical slice | Mobile files/surfaces | Backend dependencies | State |
|---|---|---|---|
| Auth/session/profile setup | `App.tsx`, `CallInScreens.tsx` Login, `AuthScreen`, API client | OTP send/verify, profile, refresh/revoke; use six-digit OTP and stored credentials | Backend exists; active UI mock; not integrated |
| Discovery/details | Explore and Person Profile screens, route params/types | categories/discover, privacy-aware profile detail, reviews/stats | Discovery exists; missing detailed host projection/privacy; not integrated |
| Calls/Agora | random match/outgoing/incoming/active screens, `audioEngine.ts` or existing `CallScreen` | matching decision, Agora token, lifecycle, server-authoritative connection and settlement | Call endpoints exist; matching absent; active screen has no Agora; not integrated |
| Wallet/recharge | Wallet screen, API client and approved checkout mechanism | wallet packages DTO fix, idempotent Razorpay order/verify/webhook, payment SDK flow | Backend gateway routes exist; no mobile checkout integration; not integrated |
| History/reviews | Recent Calls | paginated history/review | Backend exists; active screen mock |
| Chats | Chats/Chat screens | participant-safe v1 conversation/message/read contract | Basic legacy send/history exist; client methods/list/read states absent |
| Rooms | VoiceRooms/LiveRoom | versioned list/create/join/leave/participants and authorized room credentials | Controller/entities exist; must validate membership/token behavior; no active client |
| Profile/privacy/safety | User Profile, Edit Profile, Settings, safety actions | profile updates; preferences API/schema; block/report | Profile and safety partially exist; privacy missing; active controls fake |
| Host application/dashboard/earnings/payout | Become Host, Dashboard, Earnings, Withdrawal | application, KYC, availability, incoming calls, earnings summary, payout | Application/availability/payout exist; earnings summary and rate update absent |

## Mobile reliability criteria

- Normalize successful DTOs and error messages in `src/api/client.ts`; never parse Axios internal strings in each screen.
- Store tokens only in Keychain. Refresh once for simultaneous 401s; retry only the original safe/idempotent request; clear credentials and return to login if refresh fails. Revoke on logout when reachable.
- Treat pending/loading/empty/error/success independently; do not convert every request failure into an empty list.
- Use AbortController for screen-disposed requests and prevent stale filter requests from overwriting newer results.
- Add idempotency keys to order/payout/call creation where retry is possible. Do not automatically retry OTP, call creation or payments without matching server-side idempotency.
- Keep per-screen UI and existing colors/layout; wire event handlers and data props without redesign. Retain the visible mock/dev mode only when clearly isolated and never report it as production behavior.
- Android emulator host defaults to `10.0.2.2`. For physical device testing, use the machine's LAN address or approved TLS tunnel via environment configuration; never disable production TLS validation.

## Provider and native configuration boundary

Preserve `react-native-agora` 4.4.1, React Native 0.75.4, Android Gradle/Java configuration and current permissions. The active UI does not use Agora; the old `CallScreen`/`audioEngine` do and include a deliberate mock-audio fallback. Connect backend Agora credentials to the existing SDK only after the active flow is selected and call/connection behavior is verified. Do not add FCM or other native dependencies in this milestone; push is a separate approved scope.

## Completion gates

Every slice advances through the status vocabulary in `API_TO_SCREEN_MAPPING.md`. A slice is E2E-verified only with a real backend, persisted data, negative/authorization cases, and—where applicable—provider sandbox/device execution. Backend tests alone do not mark a mobile screen integrated.
