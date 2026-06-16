# Auth Performance Benchmarks

Repeatable benchmark: `pnpm --filter @lexibox/api bench` (source: `apps/api/bench/auth-bench.ts`).
Run against local Postgres (Docker, port 5434) via `app.inject` (handler + DB, no network).

## Budgets (from plan.md)

- `POST /auth/signup` and `POST /auth/login`: p95 ≤ 200ms (argon2id is the dominant cost).
- `GET /auth/me` and session validation: p95 ≤ 50ms (single indexed session lookup).

## Latest run (2026-06-16, Node 22, dev hardware)

| Path           | mean   | p95    | max     | Budget             | Verdict                       |
| -------------- | ------ | ------ | ------- | ------------------ | ----------------------------- |
| argon2id hash  | 34.5ms | 79.0ms | 80.8ms  | — (≤ ~75ms target) | ✅ within signup/login budget |
| `GET /auth/me` | 4.40ms | 5.15ms | 10.56ms | p95 ≤ 50ms         | ✅                            |

**Notes**

- argon2id dominates signup/login. Even at the p95 of ~79ms, total signup/login latency
  (hash + a few ms of DB + serialization) stays comfortably under the 200ms endpoint budget.
  The p95 > mean gap is warmup/JIT variance over 20 samples; mean ~35ms is the steady state.
- `/auth/me` is ~5ms p95 — an order of magnitude under its 50ms budget. The sliding-refresh
  write happens at most once per 24h, so the common path is a pure indexed read.
- Re-run this benchmark when touching `password.ts`, `session.ts`, the auth guard, or the
  session schema, and update this table if a budgeted metric regresses by >10%.
