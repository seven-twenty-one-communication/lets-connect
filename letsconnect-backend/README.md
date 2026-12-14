# LetsConnect Backend (MVP Sandbox & Production Ready)

Spring Boot REST + WebSocket backend for LetsConnect 1-on-1 voice conversations. Supports both **zero-setup MVP Sandbox Mode** (dummy OTP, dummy payment checkout, dummy Agora audio, auto-seeded verified hosts) and **Production Mode** where each third-party provider can be enabled independently via environment variables.

## 1. Quick Local MVP Launch (Zero Setup — H2 In-Memory DB)

```bash
./gradlew bootRun --args='--spring.profiles.active=dev'
```

What is automatically active in `dev` profile:
- **Dummy OTP**: Fixed OTP `123456` (shown automatically in the app's Sandbox banner)
- **Welcome Coins**: Every new signup receives `50` starter coins
- **Seeded Data**: 6 verified online Companion Hosts across Hindi, English, Marathi, Tamil, Telugu, and Bengali + 6 topics + 4 virtual gifts + 4 coin packs
- **Dummy Payment Gateway / Play Billing**: Tap any coin pack in the app to credit real DB coins and record `PLAY_PURCHASE` ledger entries via `/api/v1/me/wallet/verify-play-purchase`
- **Dummy Agora Audio + Live Billing**: Calls auto-connect after ringing via `/api/v1/calls/{callId}/sandbox-connect` and run real per-minute coin debits (60% host share / 40% platform commission) and real in-call gifts

## 2. Cloud MVP Deployment (Real PostgreSQL + Dummy Providers)

Deploy with PostgreSQL (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`, `JWT_SECRET`) and enable only the sandbox mocks you still need:

```bash
MOCK_OTP=true
MOCK_EXPOSE_DEBUG_OTP=true
MOCK_PLAY_BILLING=true
MOCK_VOICE=true
MOCK_AUTO_ACCEPT_CALLS=true
MOCK_SEED_DEMO_HOSTS=true
MOCK_WELCOME_COINS=50
```

## 3. Switching to Real Production Providers Later

Flip each mock flag to `false` one at a time as you configure each provider:
1. **Real OTP**: Set `MOCK_OTP=false`, `MOCK_EXPOSE_DEBUG_OTP=false` and plug your SMS provider (MSG91 / Twilio / Firebase) into an `OtpService` implementation.
2. **Real Agora Audio**: Set `MOCK_VOICE=false`, `MOCK_AUTO_ACCEPT_CALLS=false`, `AGORA_APP_ID`, and `AGORA_APP_CERTIFICATE`. The React Native `agoraService.ts` adapter automatically switches from sandbox audio to `react-native-agora`.
3. **Real Google Play / Payment Gateway**: Set `MOCK_PLAY_BILLING=false` and `GOOGLE_PLAY_PUBLIC_LICENSE_KEY` (RSA public key from Play Console).

## Tests

```bash
./gradlew test --no-daemon
```
