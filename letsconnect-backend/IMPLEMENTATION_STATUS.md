# Implementation status

Last audited against the repository state on 2026-12-10. “Implemented” distinguishes backend code from active mobile wiring; it does not indicate provider/E2E validation.

## Milestones

| Milestone | State | Evidence |
|---|---|---|
| Identify actual sibling projects and active mobile runtime | Complete | `letsconnect-mobile/App.tsx` starts `PreviewGallery` in dev; active screens are in `src/screens/CallInScreens.tsx`. `src/production/ExistingApp.tsx` is not imported. |
| Mobile source/action audit | Complete for current source | `MOBILE_APP_AUDIT.md` records all 20 current screen routes and handlers, and identifies static/inert actions. |
| API-to-screen contract crosswalk | Designed | `API_TO_SCREEN_MAPPING.md`; marks missing endpoints and existing API coverage. |
| Database and business rule comparison | Inspected/documented | `DATABASE_SCHEMA.md`, `BUSINESS_RULES.md`. |
| OpenAPI/Swagger | Implemented for local/dev | Springdoc UI/API enabled only for local/dev; disabled in staging/production. |
| Backend feature APIs | Partial | Auth, discovery, profile, call, wallet/Play billing, safety, listener application/availability, payout and basic chat/room controllers exist. Payment gateway endpoints/provider scaffold added in prior milestone. Matching, privacy settings and host earnings summary are missing. |
| Active mobile integration | Partial | Active OTP login stores tokens securely; startup validates the access token, rotates an expired session through refresh, and retries recoverable restore failures. ExploreScreen, UserProfileScreen, PersonProfileScreen, RecentCallsScreen, WalletRechargeScreen, EditProfileScreen, BecomeAHostScreen, HostDashboardScreen, HostWithdrawalScreen, SettingsSafetyScreen, and VoiceRoomsScreen now fetch real data from backend APIs. |
| Mobile/backend E2E | Not run | See `TESTING_REPORT.md`. |
| Performance/capacity and recovery verification | Not run | Existing `PERFORMANCE-AND-CAPACITY.md` lists targets and the lack of measurements. |

## Per-screen status

All screens are `Inspected`. Some existing APIs are already implemented/tested; no screen in the active `CallInScreens.tsx` runtime is `Mobile integrated` or `E2E verified`.

| Screen area | API designed | Backend implemented | Backend tested | Mobile integrated | E2E verified |
|---|---|---|---|---|---|
| OTP/login/session | Yes | Yes, OTP/JWT/session | Partial unit/controller | Partial (active route OTP, secure session restore, UserProfileScreen now shows real user data, EditProfileScreen now updates profile) | No |
| Explore/categories/filter | Yes | Yes; discover needs paging/privacy expansion | Partial | Partial (ExploreScreen fetches categories and hosts with real filtering) | No |
| Host profile/details | Yes | Partial public user projection; host stats/reviews absent | Partial | Partial (PersonProfileScreen fetches listener profile with rating/reviews) | No |
| Random matching | Yes | No | No | No | No |
| Outgoing/incoming/active calls | Yes | Partial; Agora token/lifecycle exists, client confirmation not authoritative | Partial | No (legacy Agora screen only) | No |
| Wallet/recharge | Yes | Balance/packages/ledger, Play verification and Razorpay order scaffold | Partial HMAC/unit tests | Partial (WalletRechargeScreen fetches coin packages dynamically, UserProfileScreen and RecentCallsScreen show real wallet balance) | No |
| Recent calls/reviews | Yes | Yes | Partial | Partial (RecentCallsScreen fetches call history with real data, displays duration and costs) | No |
| Chats/messages | Yes | Basic legacy send/history; no conversation/unread/read API | No integration evidence | No | No |
| Voice rooms | Yes | Controller/entities exist; authorization/token behavior needs review | No | Partial (VoiceRoomsScreen fetches live rooms and displays host info) | No |
| Profile editing | Yes | Basic self profile GET/PATCH | Partial | Partial (EditProfileScreen now fetches and updates nickname/languages) | No |
| Privacy settings | Yes | No | No | No | No |
| Block/report | Yes | Yes | Partial | Partial (SettingsSafetyScreen now fetches and displays block list) | No |
| Host application/availability/KYC | Yes | Yes; admin controls KYC | Partial | Partial (BecomeAHostScreen submits host application, HostDashboardScreen toggles online status) | No |
| Host earnings | Yes | No summary endpoint | No | No | No |
| Withdrawal | Yes | Request/list endpoints exist; concurrent/idempotency proof incomplete | No integration evidence | Partial (HostWithdrawalScreen fetches available balance and submits payout request) | No |

## Immediate sequence

1. Wire Explore, profile details and wallet-read surfaces with corrected DTO names and real empty/error states.
2. Agree the real matching/call connection authority and implement that before enabling billed calls. Preserve the existing Agora SDK; do not count a client-only event as provider confirmation.
3. Add approved mobile checkout flow and verify Razorpay test-mode only; maintain Google Play policy/checkout requirements as applicable.
4. Complete chat/room/privacy/host earnings/payout contracts and mobile actions, with DB constraints and authorization tests.
5. Add OpenAPI/Swagger, PostgreSQL integration tests, device E2E and measured staging performance/recovery evidence.

No native project, React Native version, Agora SDK version or existing visual styling was changed during this audit. No provider credentials or paid services were used.
