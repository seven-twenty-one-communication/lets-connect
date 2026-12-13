# Performance and capacity baseline

## Current implementation

- The backend is a stateless Spring Boot modular monolith using PostgreSQL, JPA, and Flyway. Wallet and call billing operations use database transactions and pessimistic row locks. Voice media is provided by the real-time voice SDK, not REST.
- Chat history and wallet transaction-history endpoints now return bounded pages while preserving their existing JSON-array response shape. Both accept zero-based `page` (default `0`) and `size` (default `50`, maximum `100`); clients can request older pages by incrementing `page` and stop when a response contains fewer than `size` records. Chat pages contain the newest messages first by page, in chronological order within each response. Wallet history is newest-first.
- Flyway adds indexes aligned with those history query orders. Confirm their plans against production-like data with `EXPLAIN (ANALYZE, BUFFERS)` before adding further indexes.
- Actuator exposes health, info, and Prometheus metrics; HTTP request latency histograms and 100/200/300/500/1000 ms buckets are enabled. Health details are hidden. Keep the management endpoint behind authenticated network access and scrape metrics with monitoring credentials.
- Hikari pool limits, connection/validation timeouts, compression, and graceful shutdown are configurable. Set `DB_POOL_MAX_SIZE` and `DB_POOL_MIN_IDLE` with the database connection budget in mind: total potential connections are the sum of pool maxima across all application instances and other clients.

## Initial latency budgets

These are engineering targets, not measured results or guarantees:

| Workload | Initial p95 target |
|---|---:|
| Cached/read-heavy API | 100–200 ms where practical |
| Ordinary database-backed read | 200–300 ms |
| Ordinary write | 300–500 ms |
| Financial operations | Preserve correctness and predictable consistency first |

No latency or throughput measurements have been taken in this repository environment. Do not treat these targets as achieved. Profile any endpoint that misses its budget and document its measured result and cause.

## Load and recovery testing before production

There is no production-like deployment, provider credentials, seeded workload, or load-test result checked into this repository, so capacity and saturation point are currently unknown. Run k6 (or equivalent) against an isolated staging deployment with representative PostgreSQL data and record the application instance size/count, database tier/connection limit, Redis configuration, region, test duration, dataset size, and test revision.

Progressively test 100, 500, 1,000, 5,000, and—when infrastructure permits—10,000 virtual users; VUs are not simultaneous voice calls. Mix authentication, discovery/profile, matching/call lifecycle, wallet/history and purchase webhook, chat, rooms, and payout flows. Exercise baseline, load, stress, spike, soak, recovery, database contention, and provider-failure scenarios. Verify financial invariants and duplicate-event handling during concurrent tests; never use real payment or payout accounts.

Collect p50/p95/p99 latency, request rate/errors, CPU/memory/GC, executor and pool saturation, database query/connection metrics, Redis latency/hit rate, queue lag, and provider timings. Increase API replicas independently, repeat the same workload, and identify the first saturated dependency before setting capacity claims or scaling the database. Test rolling replacement and graceful shutdown with in-flight requests.

## Production readiness still to verify

- Add and validate alerts for latency/error budgets, database pool exhaustion/slow queries, failed call settlement, payment webhook delay, and provider health.
- Establish encrypted automated backups and point-in-time recovery for PostgreSQL, then schedule and record restore drills.
- Run security/authorization and financial-concurrency tests, inspect critical query plans, and execute the staged load/failure scenarios above.
- Configure and verify real provider adapters, their timeouts/retry policies, and durable asynchronous processing before moving notifications or financial event handling to background workers.

Until these measurements and recovery checks are completed, capacity and production readiness remain unverified.
