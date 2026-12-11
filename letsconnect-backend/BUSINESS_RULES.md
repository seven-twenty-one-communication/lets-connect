# Backend business rules from the inspected code

## Identity and authorization

- OTP issuance and verification are backend operations. Dummy OTP is restricted to local/dev/test profiles and an explicit allowlist; production mobile calls cannot select the dummy adapter.
- JWT identity is the `sub` UUID. Controllers that accept user IDs must compare them with the authenticated principal. New DTOs should omit caller identity where it can be derived from JWT.
- User profile reads should use a public projection and privacy policy; never serialize JPA entities. Current user model does not yet persist online/profile visibility settings.
- Safety operations must prevent self-block, enforce current-user ownership, and affect discovery, calls and messages consistently.

## Host eligibility and availability

- Only KYC-verified listeners are eligible for discovery/calls.
- Host rate and category eligibility come from the persisted listener profile; never trust a rate/balance supplied by mobile.
- Host availability cannot be switched online while a call is active; a busy host must not receive another call.
- Host application submission does not itself grant verified status. Admin authorization controls approval.
- Matching must exclude self, blocked pairs, offline/busy/unverified users and unsupported language/topic criteria.

## Call lifecycle and settlement

- Initiation checks caller identity, listener KYC/availability/busy state, blocks and minimum wallet balance; backend creates session/channel and issues temporary Agora credentials.
- Accept/reject/end operations are participant- and state-checked. Terminal events must be idempotent; prevent overlapping calls for one listener using database coordination.
- Do not charge during ringing/accepted/connecting. Existing billing starts when caller invokes `/confirm-audio` after observing a remote Agora participant. It is an insecurely client-reported trigger and does not satisfy authoritative call-connection criteria. Do not claim complete call billing correctness until an authenticated/provider-authoritative event strategy, timeout/reconciliation, and replay/duplicate tests exist.
- The server owns `connectedAt`, end time, duration and billable periods. A mobile timer is presentation only.
- Charge/earning/commission updates need a single transaction with wallet row locks and immutable ledger rows. A call billing event/reference must be unique so retries cannot debit twice.
- Platform/host shares come from backend commission configuration; provider event processing must reconcile incomplete/duplicate call sessions.

## Wallet, payment and payout

- Current balances and transaction history are read from PostgreSQL; Redis is never authoritative for financial state.
- Financial writes lock the wallet row and use exact integer coin amounts. Package INR price is PostgreSQL `NUMERIC`; conversion to minor units must be exact.
- Mobile must not add arbitrary coins. The test-credit route is development-only.
- Gateway order creation uses server-selected package price and idempotency key. A client signature is not sufficient: backend validates signature and authoritative captured payment state/order/amount/currency before crediting exactly once.
- Webhook raw bytes must be signature-verified before processing. Persist provider event IDs and payment/order references; tolerate duplicate/out-of-order notifications without issuing duplicate ledger entries.
- Refunds must preserve ledger auditability. The current implementation sends insufficient-balance/partial-refund cases to manual review; this is not a complete automated refund workflow.
- Payout request must atomically reserve/debit earned coins under lock, apply server-side minimum/tax/eligibility rules, persist idempotency, and expose an explicit review/processing state. Never trust mobile's available balance or net amount.

## Profile, chat, rooms and safety

- Profile updates are owner-only and validate all fields. Profile visibility and online status require server-persisted privacy controls; no such preference model currently exists.
- Message history/send must verify both participants, current-user sender identity, recipient state, block rules, content limits and pagination. Current history API accepts both user IDs in query parameters, so ensure service-level participant authorization remains mandatory.
- Room create/join/leave/participant listing must enforce authenticated membership, active room, capacity, host controls and duplicate-safe membership; issue room provider tokens only after authorization.
- Report and block actions must be auditable, idempotent where appropriate, and have a moderation lifecycle.
- Push delivery is non-critical. Its failure must not roll back completed financial/call transactions; durable outbox and bounded retry remain unimplemented.

## Validation and release proof

Automated unit tests currently cover OTP rules, ZEGOCLOUD token structure and Razorpay HMAC calculations alongside existing controller/service tests. This is not proof of PostgreSQL concurrency, actual Agora call connection, Razorpay/MSG91 sandbox behavior, notification reliability or user-journey E2E. Those must be verified before declaring the corresponding rule production-ready.
