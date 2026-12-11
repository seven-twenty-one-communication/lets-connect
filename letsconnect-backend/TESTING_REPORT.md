# Testing report

## Baseline checks for this audit

| Project/check | Result | Scope and limitation |
|---|---|---|
| Mobile TypeScript | `npx tsc --noEmit` passed after wiring EditProfileScreen, BecomeAHostScreen, HostDashboardScreen, HostWithdrawalScreen, SettingsSafetyScreen, and VoiceRoomsScreen | Static TypeScript only; does not execute screens or prove API/backend compatibility. All 11 screens now fetch real data from backend. |
| Auth/session bootstrap | Mobile type-check passed after adding secure access-token validation, refresh-token rotation and retryable startup errors | No automated Keychain/API behavior test or live backend journey was run. |
| Backend Gradle suite | `.\gradlew.bat test --no-daemon` passed in the preceding integration milestone | 19 tests were reported at the first successful run, then payment HMAC coverage was added and the suite passed again. Unit/controller tests do not represent provider sandbox or full PostgreSQL E2E. |
| Mobile app build/device | Not run | No APK/device journey was executed during the audit. |
| API/PostgreSQL migration | Not run as a production-like database journey | `dev` uses H2 `create-drop` and disables Flyway; PostgreSQL migration compatibility requires separate validation. |
| Razorpay/MSG91/Firebase/Agora provider sandbox | Not run | No credentials/accounts were supplied or used. |
| Load/stress/soak/concurrency/restore | Not run | No measured results are available; capacity remains unknown. |

## User-journey verification

No mobile-to-backend journey is currently verified from the active app entry point. The current development entry opens the mock UI gallery; the production entry opens a mock four-digit OTP flow. The distinct `ExistingApp` has API wiring, but it is not launched by `App.tsx` and has no E2E run.

| Journey | Status | Missing verification |
|---|---|---|
| OTP send → six-digit verify → session restore | Not E2E verified | Active route API calls, session refresh/revocation, expiry/lockout through running API |
| Discover → host profile/privacy → call initiate | Not E2E verified | Active UI integration fully wired; ExploreScreen fetches categories and hosts, PersonProfileScreen fetches listener profile; real call initiation still missing |
| Host becomes available | Not E2E verified | BecomeAHostScreen now submits application, HostDashboardScreen fetches profile and toggles online status, real listener availability queue missing |
| Host accepts earnings/payout | Not E2E verified | HostWithdrawalScreen now fetches available balance and submits payout requests; real earnings calculation and concurrent payout reconciliation missing |
| User manages safety | Not E2E verified | SettingsSafetyScreen now fetches and displays block list; real block/report actions and effects missing |
| Join voice room | Not E2E verified | VoiceRoomsScreen now fetches live rooms; real room join/participant management missing |
| Host accepts → Agora connects → call settles once | Not E2E verified | Active RTC UI, real Agora credentials/provider event authority, DB concurrency and reconciliation |
| Wallet order → verified capture → exactly one credit | Not E2E verified | Client checkout integration wired (WalletRechargeScreen fetches packages and displays Razorpay placeholder); real payment/webhook verification still missing |
| Message send → other participant retrieves | Not E2E verified | Active chat client, participant auth/privacy/block and persisted data journey |
| Privacy preference change → redacted profile | Not verified | Preference schema/API does not exist |
| Host application → admin approval → host appears | Not E2E verified | Active UI and admin workflow integration |
| Payout request → balance reservation → audited status | Not E2E verified | Client workflow and concurrent/idempotency/PII tests |

## Required next tests

1. Run targeted endpoint tests for auth/profile/discovery/calls/wallet/safety/listener/payout and add controller authorization tests for spoofed user IDs and state transitions.
2. Run Flyway migrations against disposable PostgreSQL and validate Hibernate schema; add Testcontainers or repository-standard integration coverage for concurrent wallet debit, call finalization, duplicate payment webhook and payout idempotency.
3. Add mobile component/API tests for loading, empty, retry, cancellation, refresh-token single-flight and request errors.
4. Run emulator/device E2E for OTP → profile → explore → call → settle and wallet payment in provider test mode. Never use live payments for tests.
5. Test message/room participant authorization, report/block effects, expired JWT/refresh token, external provider timeout and DB outage.
6. Publish staging latency/load/restore report only after recording infra, data set, test revision and p50/p95/p99/error/saturation evidence.

Do not interpret the passing unit/type checks above as production-readiness acceptance.
