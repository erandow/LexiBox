# Implementation Plan: English Dictionary Word Search

**Branch**: `002-dictionary-search` | **Date**: 2026-06-16 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/002-dictionary-search/spec.md`

## Summary

A signed-in learner searches an English word and reads its entry (definitions, part of
speech, examples, pronunciation + audio, inflections) sourced from the **Merriam-Webster
Learner's Dictionary**. The API calls the provider **server-side** (key never reaches the
browser), **normalizes** the markup-heavy MW payload into the shared `DictionaryEntry`
shape, and **caches** results in the existing `WordEntry` table so repeated lookups are
instant and stay within provider quotas. Misses surface provider-supplied suggestions. The
provider call is timed out and failures degrade gracefully (serve cache + actionable error).

## Technical Context

**Language/Version**: TypeScript 5.7 on Node.js 22 (ESM)
**Primary Dependencies**: Fastify 5, Prisma 6, zod (shared DTOs), `fastify-type-provider-zod`,
the `authenticate` guard (feature 001). HTTP to MW via Node 22 global `fetch` + `AbortSignal.timeout`
(no new dependency). Frontend React 19 + Vite + TanStack Query.
**Storage**: PostgreSQL via Prisma. Reuses the existing `WordEntry` model (dictionary cache);
no new tables.
**Testing**: Vitest. Unit (normalizer + audio-URL builder over MW fixtures), contract
(`GET /dictionary/search`: found / not-found+suggestions / 400 / 401, provider mocked),
integration (cache-first against real Postgres; provider hit once then served from cache).
**Target Platform**: Linux API container + browser PWA. Search gated by the auth session.
**Project Type**: Web application — `apps/web` + `apps/api` + `packages/shared`.
**Performance Goals**: cached lookup p95 ≤ 200ms (constitution API budget); first-time lookup
bounded by a provider timeout (~4s) and SC-001's < 2s under normal conditions.
**Constraints**: MW key server-side only, never in any client payload; cache to respect MW
quotas; provider failure must not blank the screen; query normalized (trim + lowercase).
**Scale/Scope**: One endpoint + a search screen. Out of scope: saving to deck, review,
search history (later features).

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                    | Assessment                                                                                                                                                                | Status |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| I. Code Quality              | Small units: provider client, normalizer (pure, fixture-tested), cache repo, service, route.                                                                              | PASS   |
| II. Testing (NON-NEGOTIABLE) | Unit (normalizer/audio over MW fixtures), contract (all response shapes, provider mocked), integration (cache-first vs real Postgres). ≥80% line / ≥70% branch.           | PASS   |
| III. UX Consistency & a11y   | Accessible search form (labeled input, results landmark, keyboard, focus); audio control labeled/hideable; actionable not-found + provider-down messages; loading states. | PASS   |
| IV. Performance              | Cached path ≤ 200ms p95 (benchmarked); provider call timed out (~4s); cache-first avoids repeat provider calls (SC-002/003).                                              | PASS   |
| Security hygiene             | MW key only in server env; never serialized to client; audio URL is keyless public media; input validated.                                                                | PASS   |
| Observability                | Structured logs per lookup: cache hit/miss, provider latency, outcome — never the key.                                                                                    | PASS   |

**Result**: All gates PASS. No violations → Complexity Tracking left empty.

## Project Structure

### Documentation (this feature)

```text
specs/002-dictionary-search/
├── plan.md          # This file
├── research.md      # Phase 0 (MW response format + normalization/audio/caching decisions)
├── data-model.md    # Phase 1 (WordEntry reuse + normalized shape)
├── quickstart.md    # Phase 1 (run + verify)
├── contracts/       # Phase 1 (dictionary.openapi.yaml)
└── tasks.md         # Phase 2 (/speckit.tasks)
```

### Source Code (repository root)

```text
apps/api/src/
├── config.ts                         # already has MERRIAM_WEBSTER_API_KEY
└── modules/dictionary/
    ├── dictionary.routes.ts          # GET /dictionary/search (authenticate guard)
    ├── dictionary.service.ts         # cache-first orchestration (lookup → normalize → upsert)
    ├── mw-client.ts                  # MW Learner's HTTP call (timeout, typed errors, key from config)
    ├── mw-normalize.ts               # pure: MW JSON → DictionaryEntry[] + suggestions; strip markup
    ├── mw-audio.ts                   # pure: build audio URL from MW `sound.audio` (subdir rule)
    ├── dictionary.errors.ts          # ProviderUnavailableError, etc.
    ├── __fixtures__/                  # captured MW responses (found, multi-POS, not-found, no-audio)
    └── *.test.ts                     # unit + contract + integration

apps/web/src/
├── features/dictionary/
│   ├── SearchPage.tsx                # search input + results
│   ├── EntryView.tsx                 # definitions/examples/pronunciation/audio/inflections
│   ├── Suggestions.tsx               # not-found suggestions (clickable)
│   ├── dictionary.api.ts             # GET /dictionary/search (credentials: include)
│   └── useDictionarySearch.ts        # TanStack Query hook
└── components/AppShell.tsx           # header: identity + logout; wraps protected pages

packages/shared/src/
├── dictionary.ts                     # reuse DictionaryEntry/Sense, DICTIONARY_SOURCE
└── dto.ts                            # evolve dictionarySearchResponseSchema → { entries[], suggestions[] }
```

**Structure Decision**: New self-contained `apps/api/src/modules/dictionary` module exposing
one route. The **normalizer and audio-URL builder are pure functions** tested against checked-in
MW fixtures (no network in tests). The `WordEntry` table is the cache; the provider is reached
only on a cache miss. On the web, the dictionary search becomes the primary protected screen
inside a small `AppShell` (identity + logout), reusing the auth `useMe`/`useLogout`.

## Key Decisions (see research.md)

- **Response shape**: evolve `dictionarySearchResponseSchema` to `{ entries: DictionaryEntry[],
suggestions: string[] }` — an array supports multiple homographs/parts of speech; empty
  `entries` + `suggestions` = not found.
- **Definitions**: use MW `shortdef` (plain text) as the reliable definition source; pull
  example sentences from the nested `def…sseq…dt[vis]`, stripping MW markup tokens (`{bc}`,
  `{it}`, `{sx}`, …). Inflections from `ins[].if` + `meta.stems`.
- **Audio**: build `https://media.merriam-webster.com/audio/prons/en/us/mp3/<subdir>/<file>.mp3`
  from `prs[].sound.audio` using MW's subdirectory rule. Keyless, safe to send to the client.
- **Caching**: cache-first by normalized headword in `WordEntry` (long freshness; dictionary
  content is stable). Cache successful lookups only; misses are not persisted (rate limit
  protects). On provider failure, serve a cached entry if present (stale-while-error).
- **Provider mocked in tests**; real Postgres in integration (constitution allows mocking the
  third-party service, not our datastore).

## Complexity Tracking

> No constitution violations. Table intentionally empty.
