# Database schema audit

## Current database and migration approach

Backend: PostgreSQL runtime, Spring Data JPA, Flyway migrations V1–V12, H2 test/dev profile. Production JPA uses `ddl-auto: validate`; local `dev` uses H2 `create-drop` and disables Flyway. The current schema is a monolithic PostgreSQL baseline with UUID identities and timestamps. Do not edit an applied migration; add a forward-only migration for changes.

## Domain tables found

| Domain | Tables / relationships | Current support and concerns |
|---|---|---|
| Identity/session | `users`; `app_sessions`; `otp_challenges` | Phone unique; profile fields and role/status; OTP challenge keyed by phone and hashed; refresh token hash persisted. Device token is a single `users.device_token`, not a multi-device model. |
| Host discovery | `listener_profiles`, `listener_categories`, `categories` | One profile per user; KYC/online/on-call/rate and stats; category M:N. Query indexes exist for online/rating/KYC; discover query currently filters in memory for language/block exclusion and lacks paging/privacy preferences. |
| Wallet/ledger | `wallets`, `coin_transactions`, `coin_packages`, `play_purchases` | One wallet per user; nonnegative integer balances; exact decimal INR package price; transaction records. Wallet row locks are used for financial updates. Ensure every transaction reference has a uniqueness/idempotency constraint where a business event could be retried. |
| Calls/reviews | `call_sessions`, `call_reviews` | Caller/listener user FKs, unique channel, status/timestamps/rate/settlement values; review unique per call. Missing server-provider connection event evidence and a durable event log for call lifecycle reconciliation. |
| Moderation | `user_blocks`, `user_reports` | Unique blocker/blocked pair; report state and moderator resolution. |
| Payouts | `payout_requests` | User, coins, INR, payout method/details JSON, status. Sensitive details require encryption/access-control review; request idempotency and unique business reference are not evident. |
| Chat/gifts | `chat_messages`, `gifts`, `gift_transactions` | Messages have sender/recipient/time index; gift transactions reference call/sender/recipient/catalog. No conversation summary/unread cursor or media metadata. |
| Rooms | `voice_rooms`, `voice_room_participants` | Room and membership entities exist. Confirm participant uniqueness/capacity constraints and membership lifecycle against operations before production. |
| Gateway | `gateway_payment_orders`, `gateway_payment_events` | Order idempotency unique per user, unique provider order/payment IDs, captured event ID unique, amount/coins checks; reconciliation status index. |

## Query/performance indexes reviewed

V10 adds `(user_id, created_at DESC, id DESC)` for wallet history and directional chat history indexes `(sender_id, recipient_id, created_at DESC, id DESC)` and reverse direction. V12 indexes payment status/creation for reconciliation. Existing V1 indexes include phone, role/status, listener status/rating/KYC, calls, reports, payout and gift lookups. Index selection is schema evidence, not proof of an acceptable plan; inspect `EXPLAIN (ANALYZE, BUFFERS)` against representative production-like data.

## Identified gaps before the mobile feature set is complete

- Privacy settings/visibility rules have no dedicated model/table.
- Random-match requests, queue state and deterministic match idempotency are absent.
- Host earnings aggregation API/read model is absent; the ledger remains the source of truth.
- FCM device registrations/preferences and notification outbox are absent; one legacy token field is not multi-device safe.
- Voice provider event/reconciliation records are absent; `confirm-audio` is a client signal.
- Chat conversation/read/unread summaries and room invitation events are absent.
- Media/object storage metadata and authorization policy are absent.
- Payment ledger idempotency should be enforced on the financial transaction reference at the database layer, not only in application logic.
- Payout request races, idempotency, and protection/encryption of PII need explicit integration tests and constraints.

Do not add tables for unimplemented screen mock data. Each migration must be tied to a real endpoint/action and include appropriate foreign keys, checks, unique constraints and query-aligned indexes. Detailed business integrity requirements are in `BUSINESS_RULES.md`.
