# Dictionary Performance Benchmarks

Repeatable benchmark: `pnpm --filter @lexibox/api bench:dict` (source:
`apps/api/bench/dictionary-bench.ts`). Provider mocked, so this measures the **cached** path
(cache lookup + serialize) via `app.inject` against local Postgres.

## Budget (from plan.md)

- Cached `GET /dictionary/search`: p95 ≤ 200ms.
- First-time (uncached) lookups are bounded by the provider + a ~4s timeout (SC-001: < 2s under
  normal conditions); they are not benchmarked here because they depend on the external provider.

## Latest run (2026-06-16, Node 22, dev hardware)

| Path                              | mean   | p95     | max     | Budget      | Verdict |
| --------------------------------- | ------ | ------- | ------- | ----------- | ------- |
| `GET /dictionary/search` (cached) | 8.48ms | 10.27ms | 13.12ms | p95 ≤ 200ms | ✅      |

**Notes**

- The cached path is ~10ms p95 — an order of magnitude under budget. Repeat lookups never touch
  the provider (verified by the cache-first integration test), satisfying SC-002/SC-003.
- Re-run when touching `dictionary.service.ts`, `mw-normalize.ts`, or the `WordEntry` cache, and
  update this table if the budgeted metric regresses by >10%.
