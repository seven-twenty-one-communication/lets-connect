# CallIn provider integrations

## Architecture

```text
Mobile app
  | HTTPS (JWT; except signed provider webhooks)
  v
Spring Boot modular monolith
  |-- OTP business rules -> OtpProvider -> Dummy / MSG91
  |-- Call authorization -> VoiceProvider -> Agora / ZEGOCLOUD token issuer
  |-- Wallet purchase -> PaymentProvider -> local mock / Razorpay
  |-- NotificationProvider -> local mock / Firebase Admin SDK
  |-- PostgreSQL + Flyway: OTP challenges, payment orders, webhook event IDs,
  |                        wallets and immutable coin transactions
  `-- Redis: existing shared/ephemeral application state (not financial authority)

Voice media: mobile voice SDK <---------------------> voice provider
             (audio never transits through Spring REST)
```

Provider interfaces isolate external-specific calls from application code. PostgreSQL remains authoritative for identity, authorization, payment state, wallet balances and billing. The current backend is intentionally a modular monolith; no provider integration requires microservices.

## Implementation and verification status

| Integration | Current status | Important limitations |
|---|---|---|
| OTP | Implemented provider boundary, local dummy provider and MSG91 REST adapter. Local challenges are HMAC-hashed, expire after five minutes, have a 60-second resend cooldown, five requests/hour, five failed attempts and a 15-minute lock. | MSG91 delivery, DLT template approval and delivery callbacks have not been tested with a provider account. Provider I/O currently occurs while the OTP transaction is open. |
| Voice | Provider boundary, existing Agora adapter, and ZEGOCLOUD Token04 token issuer are implemented. The default remains Agora to preserve existing mobile behavior. | ZEGOCLOUD tokens have unit-level structural/claim tests only, not a provider SDK/server test. Call billing still starts from the caller's `/confirm-audio` request; it is not confirmed by a provider-signed media-connect event. |
| Payments | Razorpay order/status REST adapter, checkout and webhook HMAC verification, persisted orders/events, wallet credit after captured-status validation, duplicate-event protection and bounded reconciliation are implemented. Authenticated order/verify API and signed raw-body webhook route are exposed. | No Razorpay sandbox credentials or end-to-end test were available. Refunds that cannot safely reverse all credited coins are sent to manual review; partial refunds are not automatically reconciled. |
| Notifications | Firebase Admin SDK provider adapter and local mock configuration are present. Firebase uses Application Default Credentials and a backend project ID. | Device-token registration/preferences, durable outbox, retries, event producers and invalid-token database cleanup are not yet wired. Do not treat push delivery as operational. |
| AWS | Environment-specific property files and secret-injection expectations are documented. | No AWS resources, S3 adapter, CDN, Secrets Manager integration, IAM roles, RDS deployment, alarms, backup policy or restore drill have been provisioned or verified. |

No live provider requests or paid services were used. A successful unit test is not evidence of provider-side compatibility or production readiness.

## Environment and secret configuration

`src/main/resources/application-local.yml` selects dummy OTP, mock payment, mock voice and mock notifications. `local` includes the `dev` profile for local H2 configuration. Dummy OTP is restricted to `OTP_DUMMY_ALLOWED_PHONES` and remains disabled outside `local`, `dev` and `test`. Do not expose these profiles on a public deployment.

`application-staging.yml` and `application-prod.yml` select MSG91, Razorpay and Firebase by default; staging can use Razorpay test credentials. Real provider adapters fail initialization when required secrets are absent. Voice remains Agora by default until the mobile SDK migration is verified. Set `VOICE_PROVIDER=zego` only after deploying a compatible client. Provider-specific configuration is independent; do not copy production secrets into a developer environment.

Copy `.env.example` values into a local environment if needed; Spring does not automatically load `.env.example`. The file contains placeholders only. Keep real values in an approved secret store. For AWS, inject values at runtime from Secrets Manager using an ECS task role or equivalent workload identity with least privilege; do not bake credentials into images or grant static AWS keys. Configure separate database identities for Flyway migrations and application runtime. Use restricted RDS network access, encrypted backups and private S3 objects with authorized/CDN access rather than public buckets.

| Variable | Use |
|---|---|
| `OTP_HASH_SECRET` | Random backend-only HMAC key; use a different secret per environment. |
| `OTP_DUMMY_ALLOWED_PHONES`, `OTP_DUMMY_CODE` | Local/test-only dummy OTP allowlist and code. |
| `MSG91_AUTH_KEY`, `MSG91_OTP_TEMPLATE_ID` | MSG91 backend credentials and approved template. Configure approved sender/DLT details in MSG91. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Razorpay checkout, server API and webhook credentials. Keep test and live credentials separate. |
| `ZEGOCLOUD_APP_ID`, `ZEGOCLOUD_SERVER_SECRET`, `ZEGOCLOUD_TOKEN_TTL_SECONDS` | Backend token issuance; never ship the server secret to mobile. |
| `FIREBASE_PROJECT_ID`, `GOOGLE_APPLICATION_CREDENTIALS` | Firebase project and ADC configuration. Prefer AWS-hosted workload federation/short-lived credentials; never ship a service-account key in the app. |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS` | Runtime PostgreSQL connection. |
| `FLYWAY_DB_URL`, `FLYWAY_DB_USER`, `FLYWAY_DB_PASS` | Required in staging/production for the separate, restricted schema-migration identity. |
| `JWT_SECRET` | Environment-specific random signing key; never reuse local or staging values in production. |
| `DB_POOL_MAX_SIZE`, `DB_POOL_MIN_IDLE` | Per-instance Hikari pool sizing; size against the database connection budget and replica count. |

## HTTP integration contract

All routes below are served by the Spring Boot backend. Authenticated routes require `Authorization: Bearer <JWT>`.

| Method and route | Authentication | Contract |
|---|---|---|
| `POST /api/auth/send-otp` | Public, rate-limited by phone challenge rules | JSON: `{"phoneNumber":"+919999999999"}`. Always returns a generic success message when accepted; it does not return the OTP. |
| `POST /api/auth/verify-otp` | Public, limited by challenge attempt rules | JSON: `{"phoneNumber":"+919999999999","otp":"123456"}`. Returns tokens only after one-use OTP verification. |
| `POST /api/payments/orders` | JWT | `Idempotency-Key` header and JSON `{"coinPackageId": 1}`. Amount and coin quantity are read from the active server-side package. |
| `POST /api/payments/verify` | JWT | JSON `{"orderId":"...","paymentId":"...","signature":"..."}`. Server verifies the checkout HMAC and fetches the provider payment state before crediting coins. |
| `POST /api/payments/webhooks/razorpay` | Public route, authenticated by Razorpay HMAC | Requires `x-razorpay-event-id` and `x-razorpay-signature`; signature is computed over the exact raw request bytes. Payloads above 1 MiB are rejected. |
| Existing call initiate/accept routes | JWT and participant/business-rule authorization | Return generic `voiceProvider`, `voiceAppId`, `voiceUserId`, `voiceToken`, and expiry fields; legacy Agora fields remain for client compatibility. |

Razorpay webhook event IDs are persisted with a unique constraint, and processing is idempotent under database row locking. `payment.captured` is checked for payment/order association, INR currency, amount and captured status before wallet credit. The payment API does not accept a mobile-reported success as financial authority.

## Provider setup and local/sandbox tests

1. **OTP local:** activate `local`; set `OTP_DUMMY_ALLOWED_PHONES` to an explicit test phone. The default dummy code is `123456`. Never configure dummy OTP in staging or production.
2. **MSG91:** configure a backend API key and approved OTP template, including Indian DLT sender/template setup. Configure `OTP_PROVIDER=msg91`; use only a provider test account until operational approval. No real SMS was sent in this implementation.
3. **Razorpay:** local profile uses a mock. For staging, configure Razorpay test-mode key ID/secret and webhook secret, then register `/api/payments/webhooks/razorpay` for captured, failed and refund events. Test signature rejection, duplicates, out-of-order events, reconciliation and concurrent capture before live mode.
4. **Firebase:** local profile uses a mock. For staging, enable the Firebase Cloud Messaging HTTP v1 API, configure project ID and backend Application Default Credentials, and restrict IAM to messaging operations. Firebase Admin SDK sends are not wired to device tokens or application events yet.
5. **Voice:** local profile uses mock credentials; current mobile uses Agora. Keep Agora selected until a client built with the chosen ZEGOCLOUD React Native SDK is verified on actual Android and iOS devices. No provider-connected call was simulated or claimed.
6. Run `.\gradlew.bat test --no-daemon` for current unit tests. Tests use mock/local logic and do not require provider credentials; provider sandbox tests remain a release gate.

## React Native / Android SDK compatibility report

Repository inspection found React Native CLI 0.75.4, `react-native-agora` 4.4.1, Android Gradle Plugin 8.6.1, Gradle 8.8, Kotlin 1.9.24, min SDK 23, compile SDK 35 and target SDK 34. The current Android manifest has internet, microphone and audio-routing permissions. The app currently depends on Agora and does not include Firebase Messaging or ZEGOCLOUD client packages. No mobile files were changed for these integrations.

Official ZEGO Android Token04 documentation was used for the backend token format. The official React Native SDK compatibility, native dependency requirements, these exact Gradle/Java combinations, one-to-one voice and group voice-room support were not verifiable from the accessible official React Native documentation during this change. Do not migrate the client or report ZEGOCLOUD as production-ready until the selected official SDK version is checked against its current vendor docs and built/tested on the actual native project. Group voice-room functionality is not implemented by the current backend token adapter.

## Usage, cost and reliability controls

Existing metrics include HTTP request histograms and OTP/payment counters. Add operational dashboards/alerts before production for OTP sends/failures and provider latency, active call participant-minutes, payment attempts/captures/refunds/reconciliation age, notification delivery/retry/dead-letter counts, storage bytes and external error rates. Use labels with bounded cardinality; never label metrics with user IDs, phone numbers, tokens, payment IDs or call IDs.

Provider prices are deliberately not hardcoded. Keep current per-region/provider prices in an operational cost sheet, verified against official pricing before budgets are approved. Report monthly request counts, voice participant-minutes, payment volume/failures, notification attempts and storage consumption. Configure spend/usage thresholds with the provider and alert owners; do not retry unsafe payment or call-creation requests automatically.

The payment reconciler is bounded by batch size and maximum attempts; exhausted orders move to manual review. There is not yet a durable notification queue or complete external-provider circuit breaker/dead-letter system. Redis is not a permanent financial store. Never infer provider usage prices or promise capacity without measured workload and infrastructure.

## Test evidence and production gates

The backend Gradle suite covers existing auth/profile/call and Google Play billing behavior plus OTP challenge rules, ZEGOCLOUD token claims/expiry structure and Razorpay HMAC verification. It uses no real provider credentials. No provider sandbox test, React Native SDK compatibility build, load/stress test, payment concurrency integration test against PostgreSQL, notification delivery test, AWS deployment, backup/restore test or production latency measurement has been completed.

Before production, wire and test notification registration/preferences/outbox, provider delivery callbacks, authoritative voice connection/billing events, Razorpay sandbox webhook and reconciliation flows, and AWS runtime/object storage. Then run authorization and financial concurrency tests, query-plan review, staged load/failure tests, alerts, and backup/restore drills. Capacity, provider compatibility and production readiness remain unverified.
