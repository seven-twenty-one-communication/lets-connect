# Mobile application audit

## Scope and active entry point

Inspected the sibling projects `letsconnect-mobile` and `letsconnect-backend` in the shared repository. The mobile app is React Native CLI 0.75.4 with TypeScript, React Navigation 6, Axios, `react-native-config`, `react-native-keychain`, and `react-native-agora` 4.4.1. Android is present; no `ios` directory was found. Android is configured with AGP 8.6.1, Gradle 8.8, Kotlin 1.9.24, min SDK 23, compile SDK 35, target SDK 34. Its manifest requests INTERNET, RECORD_AUDIO and MODIFY_AUDIO_SETTINGS.

The actual app entry is `letsconnect-mobile/App.tsx`. In development it starts at `PreviewGallery`; otherwise it starts at `Login`. Both routes load `src/screens/CallInScreens.tsx`, whose screens are explicitly labelled mock UI. The source also contains an older backend-connected application in `src/production/ExistingApp.tsx`, plus `src/api/client.ts`, functional screen components and `src/services/audioEngine.ts`; `App.tsx` does not import that app. Thus those integrations are not the current runtime flow. No mobile/native files were changed for this audit.

## Screen and interaction audit

All listed screens were inspected. `Inspected` below is the current implementation state; it does not mean the action is working end-to-end.

| Screen / file | Actual interactions and result | Current implementation / follow-up |
|---|---|---|
| Preview Gallery — `CallInScreens.tsx` | Navigates to 20 screen previews. | Local navigation only; entry point during development. |
| Login — `CallInScreens.tsx` | Enters phone, presses Send OTP; enters four digits, presses Verify; Google button. | Send only toggles local state; verification navigates to Explore without a request; four-digit UI conflicts with backend six-digit OTP; Google has no handler. |
| Explore/Home — `CallInScreens.tsx` | Category chip changes local filter; profile/call buttons navigate to one fixed profile; random-match, wallet, settings and profile navigation. | Fixed people, categories, online count, wallet and host details; no network calls or identity propagation. |
| Person profile — `CallInScreens.tsx` | Back/settings and Start Voice Call. | Fixed profile/reviews/rating/price; call navigates to a static outgoing screen. |
| Random matching — `CallInScreens.tsx` | Local 12-second countdown and Cancel. | No matching request, eligibility queue, call result or timeout API. |
| Outgoing call — `CallInScreens.tsx` | Mute/Speaker controls have no handlers; End navigates to static recent calls. | No Agora engine, call record or backend lifecycle. |
| Incoming call — `CallInScreens.tsx` | Decline navigates back; Accept opens static active call. | Fixed caller; no polling/socket/push, backend accept/reject or RTC. |
| Active voice call — `CallInScreens.tsx` | Mute/speaker update local toggles; timer and balances are constants; End opens recent calls. | No Agora connection or billing; displayed duration/balance are hard-coded. |
| Recent calls — `CallInScreens.tsx` | Static rows navigate to fixed person profile. | No history request or pagination. |
| Chats list — `CallInScreens.tsx` | Rows and online avatars navigate to one fixed conversation. | Conversation list/unread counts/last message are fixtures. |
| Chat conversation — `CallInScreens.tsx` | Text input is local; send action opens outgoing call; attach is inert; voice message is decorative. | No message send/read/history or attachment API. |
| Wallet recharge — `CallInScreens.tsx` | Amount and payment-method selection; Proceed navigates back. | Fixed balance and package prices; no payment order, SDK/checkout or verification. |
| Voice rooms — `CallInScreens.tsx` | Create and room cards navigate to one fixed live room. | Room names, prices and member counts are fixtures; no room identity/API. |
| Live voice room — `CallInScreens.tsx` | Raise hand is inert; Leave navigates back. | Stage/listeners and audio are fixed; no membership validation or RTC room. |
| User profile — `CallInScreens.tsx` | Wallet/settings/edit/history/host navigation. | Fixed avatar, name, age, wallet; no session/profile data. |
| Edit profile — `CallInScreens.tsx` | Local name/bio entry and Save; photo/language/topic chips. | Save only navigates back; other chips and photo action are inert. |
| Settings & safety — `CallInScreens.tsx` | Toggle rows share one local boolean; block/report/safety rows are inert. | No persisted privacy settings or safety workflow. |
| Become a host — `CallInScreens.tsx` | Local language/topic/rate selections; Submit navigates to dashboard. | No application submission or KYC review state. |
| Host dashboard — `CallInScreens.tsx` | Online toggle local only; Earnings/Withdraw navigate; Edit Rate inert. | All earnings, balance, calls and rates are fixtures. |
| Host earnings — `CallInScreens.tsx` | Period pills are visual only. | Summary/history are fixed demo values; no backend endpoint. |
| Host withdrawal — `CallInScreens.tsx` | Local amount and method selection; Confirm navigates back. | No validated payout request; bank/UPI are fictional static values. |

## Existing non-active integration surface

`src/production/ExistingApp.tsx` drives a distinct, functional screen tree (not the current entry point). It restores a Keychain access token, loads `/me`, categories, wallet and discovery; supports discovery filters, host call initiation, incoming-call polling, accept/reject, history, profile setup/edit, block/report, wallet history and host application/availability. `AuthScreen`, `DiscoverScreen`, `HistoryScreen`, `ProfileScreen`, `ProfileSetupScreen`, `ListenerPanel`, `WalletModal`, `SafetyModal`, `PostCallReviewModal` and `CallScreen` call `src/api/client.ts`.

The API client uses Axios with a 10-second timeout, an API base URL from `REACT_APP_API_BASE_URL` (emulator default `http://10.0.2.2:8080/api/v1`), Keychain access/refresh-token storage and a request auth interceptor. Refresh is a callable function, not an automatic single-flight 401 interceptor; logout does not currently revoke the backend session. Some screens swallow errors into empty lists/default values. The client also exposes development test-credit APIs; these must not be used by a production wallet UI.

`audioEngine.ts` uses Agora RTC in non-mock mode, with an explicit mock-audio path for development tokens. `CallScreen.tsx` requests microphone permission, joins Agora, observes local/remote events and calls `/confirm-audio` when the caller sees the remote participant. Backend billing therefore still trusts a client-side connection confirmation; this is not authoritative provider evidence. The active root app does not import this call engine.

## Audit status and blockers

| Work item | Status |
|---|---|
| Active navigation, screen components, handlers, fixtures and backend-connected source | Inspected |
| Screen/API crosswalk | API designed in `API_TO_SCREEN_MAPPING.md` |
| Current backend capability, schema and known gaps | Documented in `API_CONTRACT.md`, `DATABASE_SCHEMA.md` and `BUSINESS_RULES.md` |
| Active mock-screen API integration | Not started; do not imply the old `ExistingApp` makes the active route integrated |
| Mobile E2E and real-provider verification | Not run |
| Baseline mobile TS check | `npm.cmd run type-check` passed |
| Native configuration changes | None |

The primary architecture decision still needed before the complete mobile milestone is whether to retain `CallInScreens.tsx` as the product UI and wire each screen in place, or explicitly make the existing integrated `ExistingApp` the runtime app. This audit recommends wiring the currently active UI in place, preserving its design; it does not silently replace it with a different screen tree.
