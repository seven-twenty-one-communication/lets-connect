# Connecto — Fast-Track End-to-End Development Plan (Mock-First Integration)

> **Goal:** Complete the entire Connecto platform (Backend + React Native Mobile App + Next.js Host Portal & Admin Dashboard) rapidly with **swappable mock adapters** for **OTP Login** and **Agora RTC**, so every user flow works end-to-end immediately and real API keys can be dropped in later with zero refactoring.

---

## 1. Swappable Integration Strategy (Zero-Block Development)

Instead of waiting for external SMS OTP and Agora credentials, we isolate them behind clean interfaces and config flags:

### A. OTP Login Adapter (`SmsOtpProvider`)
- **Current / Mock Mode (`integrations.mock.otp=true`):**
  - `POST /api/v1/auth/request-otp` accepts any valid 10-digit Indian mobile number, stores a `123456` (or logged) OTP in Redis/memory with 5-min TTL, and returns `{ success: true, devOtpHint: "123456" }` in dev profile.
  - `POST /api/v1/auth/verify-otp` validates the OTP, creates/loads the `User` + `Wallet`, and issues a real signed **JWT** (`JJWT`).
- **When Real OTP API Arrives:**
  - Implement `RealSmsOtpProvider` (Firebase Phone Auth / MSG91 / Fast2SMS) implementing the same `SmsOtpProvider` interface and set `integrations.mock.otp=false`. Zero changes needed in Mobile UI or Controllers.

### B. Agora RTC Adapter (`RtcTokenProvider` & `MobileAudioEngine`)
- **Backend (`AgoraTokenService.java`):**
  - Already supports `integrations.mock.voice=true` (returns deterministic mock RTC token + channel name) and `integrations.mock.voice=false` (generates real Agora `AccessToken2` Token007 using `AGORA_APP_ID` + `AGORA_APP_CERTIFICATE`).
- **Mobile (`src/services/audioEngine.ts`):**
  - Unified wrapper around `react-native-agora`.
  - When backend returns a mock token (or running without native Agora credentials), `audioEngine` simulates channel join + peer join events cleanly so the **Ringing → Connected → Timer → Mute/Speaker → End Call → Billing Settlement** flow runs 100% end-to-end!
  - When real `AGORA_APP_ID` & certificate are added, `audioEngine` automatically uses live `createAgoraRtcEngine().joinChannel(...)` with zero UI changes.

---

## 2. Fast-Track Execution Sprints

### Sprint 1: Mobile App Modularization & Complete UI/UX (`letsconnect-mobile`)
Break the single `App.tsx` into clean, maintainable TypeScript modules matching `docs/MOBILE-UI-UX-SPEC.md`:
1. **`src/services/audioEngine.ts`** — Swappable Agora + Mock audio engine with mute, speaker, and connection callbacks.
2. **`src/screens/AuthScreen.tsx`** — Phone input, OTP verification, dev-mode hint, 18+ consent.
3. **`src/screens/ProfileSetupScreen.tsx`** — Avatar picker grid (preset avatars), nickname, spoken language chips.
4. **`src/screens/DiscoverScreen.tsx`** — Wallet pill, topic chips, language filter bar, live listener cards, pull-to-refresh.
5. **`src/components/ListenerDetailModal.tsx`** — Full profile sheet + transparent price confirmation before calling.
6. **`src/components/CallScreen.tsx`** — Enhanced active/ringing call UI with pulsing avatar, separate ring vs connected timer, mute/speaker/end/safety controls.
7. **`src/components/IncomingCallModal.tsx`** — Listener incoming call ringing overlay (Accept / Decline + polling/WebSocket listener).
8. **`src/components/PostCallReviewModal.tsx`** — 1–5 star rating + quick feedback tags after call ends.
9. **`src/screens/HistoryScreen.tsx`** — Past calls list (caller & listener perspectives) + quick re-call.
10. **`src/components/WalletModal.tsx`** — Coin balance, coin packs (with dev test top-up), transaction ledger.
11. **`src/screens/ProfileScreen.tsx`** — Profile editor, blocked users manager, crisis helplines, logout.
12. **`App.tsx`** — Clean root navigator with Bottom Tab Bar (`Discover`, `History`, `Host/Earn`, `Profile`) + global call/incoming-call overlays.

### Sprint 2: Backend API Completeness (`letsconnect-backend`)
Ensure every mobile & admin screen has real, tested REST endpoints:
1. **Call Lifecycle & Listener Incoming Polling/WS:**
   - `GET /api/v1/calls/incoming` (for listener polling fallback alongside STOMP `/user/queue/calls`).
   - `POST /api/v1/calls/{id}/accept`, `POST /api/v1/calls/{id}/reject`, `POST /api/v1/calls/{id}/connected`, `POST /api/v1/calls/{id}/end`.
   - `GET /api/v1/calls/history` (caller & listener call history).
2. **Reviews & Ratings:**
   - `POST /api/v1/calls/{id}/review` (saves `call_reviews` & updates `listener_profiles.rating_avg` and `total_reviews`).
3. **Wallet, Dev Top-Up & Payouts:**
   - `GET /api/v1/wallet/packages` & `GET /api/v1/wallet/transactions`.
   - `POST /api/v1/wallet/dev-topup` (active only when `integrations.mock.play-billing=true` for E2E testing).
   - `POST /api/v1/payouts/request` & `GET /api/v1/payouts/my` (UPI payout request with 1% / 20% TDS calculation).
4. **Safety & Blocklist:**
   - `GET /api/v1/safety/blocks` & `DELETE /api/v1/safety/blocks/{blockedUserId}`.

### Sprint 3: Admin Operations Dashboard (`letsconnect-admin`)
Build the internal operations UI alongside the public `/expert` host enrollment portal:
1. **`/admin`** — Operations overview (Total Users, Online Listeners, Active/Completed Calls, Pending Leads & Reports).
2. **`/admin/leads`** — Review `/expert` host applications (`PENDING_REVIEW` → `CONTACTED` / `APPROVED` / `REJECTED`).
3. **`/admin/listeners`** — Approve/reject listener applications & rate updates.
4. **`/admin/reports`** — Review UGC abuse reports and suspend/ban offending accounts.

### Sprint 4: Drop-In Real APIs & Final Verification (When User Supplies Keys)
1. Plug in user's **OTP Login API** credentials into `application.yml` / `.env` and enable `RealSmsOtpProvider`.
2. Plug in user's **Agora App ID & App Certificate** into `application.yml` / `.env` and set `integrations.mock.voice=false`.
3. Run full `./gradlew test`, Next.js `npm run build` / `type-check`, and React Native `tsc --noEmit` + `eslint`.

---

## 3. Immediate Next Action
Start **Sprint 1 + Sprint 2** immediately: wire up any missing backend endpoints first, then refactor and build all React Native mobile screens so you can run and test the complete app right away!
