# Tasks: English Dictionary Word Search

**Input**: Design documents from `/specs/002-dictionary-search/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/dictionary.openapi.yaml, quickstart.md

**Tests**: REQUIRED (constitution + requested) — unit (normalizer/audio over checked-in MW
fixtures), contract (provider mocked), integration (cache-first vs real Postgres).

**Organization**: Grouped by user story (from spec.md), in priority order. The MW normalizer
produces definitions, suggestions, and audio, so it is foundational; stories differ mainly in
what the UI renders.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: different files, no incomplete-task dependency.
- **[Story]**: US1–US3 maps to the spec's user stories.

---

## Phase 1: Setup

- [x] T001 [P] Evolve `dictionarySearchResponseSchema` to `{ entries: z.array(dictionaryEntrySchema), suggestions: z.array(z.string()) }` in `packages/shared/src/dto.ts`
- [x] T002 [P] Capture Merriam-Webster Learner's fixtures (found multi-sense, multi-part-of-speech, not-found-with-suggestions, found-without-audio) into `apps/api/src/modules/dictionary/__fixtures__/`

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ CRITICAL**: shared building blocks every story depends on.

- [x] T003 [P] Implement the audio-URL builder (MW subdirectory rule → `media.merriam-webster.com/.../mp3/<subdir>/<file>.mp3`) in `apps/api/src/modules/dictionary/mw-audio.ts`
- [x] T004 [P] Unit test the audio-URL builder (bix/gg/number/letter subdir cases; absent audio) in `apps/api/src/modules/dictionary/mw-audio.test.ts`
- [x] T005 Implement the MW markup-strip helper and the normalizer (`MW JSON → { entries: DictionaryEntry[], suggestions: string[] }`: `shortdef` definitions, `vis` examples, `hwi.prs` pronunciation + audio, `ins`/`meta.stems` inflections, string-array → suggestions) in `apps/api/src/modules/dictionary/mw-normalize.ts` (depends on T003)
- [x] T006 [P] Unit test the normalizer over fixtures (found shape; multi-POS → multiple entries; markup stripped from examples; not-found → suggestions; no-audio → no `audioUrl`) in `apps/api/src/modules/dictionary/mw-normalize.test.ts` (depends on T002, T005)
- [x] T007 Implement the MW client (global `fetch` to the learners endpoint, key from config, `AbortSignal.timeout`, JSON array parse, typed network/timeout errors) in `apps/api/src/modules/dictionary/mw-client.ts`
- [x] T008 [P] Define dictionary errors (`ProviderUnavailableError` → 503) in `apps/api/src/modules/dictionary/dictionary.errors.ts`
- [x] T009 Implement the cache-first service (normalize query → `WordEntry` lookup → fresh? serve : call client → normalize → `upsert` → serve; serve cached entry on provider failure = stale-while-error) in `apps/api/src/modules/dictionary/dictionary.service.ts` (depends on T005, T007, T008)
- [x] T010 Implement `GET /dictionary/search` (authenticate guard, validate `q` via `dictionarySearchQuerySchema`, 200 `{ entries, suggestions }`, map `ProviderUnavailableError` → 503) in `apps/api/src/modules/dictionary/dictionary.routes.ts` and mount it in `apps/api/src/app.ts` (depends on T009)
- [x] T011 [P] Web `AppShell` (header: identity via `useMe` + logout via `useLogout`) in `apps/web/src/components/AppShell.tsx`
- [x] T012 [P] Web dictionary API client (`GET /dictionary/search`, `credentials: 'include'`) in `apps/web/src/features/dictionary/dictionary.api.ts`
- [x] T013 [P] Web `useDictionarySearch` hook (TanStack Query, fires on submit) in `apps/web/src/features/dictionary/useDictionarySearch.ts`
- [x] T014 Web `SearchPage` shell (labeled input + submit + loading/empty/error states) made the primary protected route (`/`) inside `AppShell`; update `apps/web/src/routes.tsx` and move identity/logout out of `HomePage` (depends on T011–T013)

**Checkpoint**: Foundation ready.

---

## Phase 3: User Story 1 - Look up a word and read its meaning (Priority: P1) 🎯 MVP

**Goal**: A signed-in learner searches a word and reads a clear entry.

**Independent Test**: Search "ephemeral" → 200 with an entry (definition + example + POS); a second lookup is served from cache.

### Tests

- [x] T015 [P] [US1] Contract test for `GET /dictionary/search` (200 found entry shape; 400 empty `q`; 401 unauthenticated) with the MW client mocked, in `apps/api/src/modules/dictionary/dictionary.contract.test.ts`
- [x] T016 [P] [US1] Integration test for cache-first behavior (two lookups → client called once; `WordEntry` row written; second served from cache) against real Postgres, in `apps/api/src/modules/dictionary/dictionary.integration.test.ts`

### Implementation

- [x] T017 [US1] `EntryView` component (headword, part of speech, definitions, examples, written pronunciation, inflections) in `apps/web/src/features/dictionary/EntryView.tsx`
- [x] T018 [P] [US1] Web test for `EntryView` rendering a found entry in `apps/web/src/features/dictionary/EntryView.test.tsx`
- [x] T019 [US1] Render `entries` in `SearchPage` via `EntryView`, with loading + error states
- [x] T020 [US1] Structured logging in the service/route: cache hit/miss + provider latency + outcome (never the key)

**Checkpoint**: Look-up + read works end-to-end.

---

## Phase 4: User Story 2 - Recover from a misspelled or unknown word (Priority: P2)

**Goal**: Not-found queries show a friendly message plus selectable suggestions.

**Independent Test**: Search "recieve" → 200 with empty `entries` + suggestions; clicking a suggestion loads that entry.

### Tests

- [x] T021 [P] [US2] Contract test for the not-found path (200 with empty `entries` + `suggestions`) with the MW client mocked, in `apps/api/src/modules/dictionary/dictionary-notfound.contract.test.ts`

### Implementation

- [x] T022 [US2] `Suggestions` component (renders provider suggestions as buttons; selecting one triggers a new search) in `apps/web/src/features/dictionary/Suggestions.tsx`
- [x] T023 [P] [US2] Web test for `Suggestions` (renders list; clicking invokes the search callback) in `apps/web/src/features/dictionary/Suggestions.test.tsx`
- [x] T024 [US2] Wire the not-found message + `Suggestions` into `SearchPage`

**Checkpoint**: Misspelling recovery works.

---

## Phase 5: User Story 3 - Hear how a word is pronounced (Priority: P3)

**Goal**: Play audio when an entry has it; never show a broken control when it doesn't.

**Independent Test**: An entry with `audioUrl` shows a working play control; one without shows none.

### Implementation

- [x] T025 [US3] Add an accessible audio control to `EntryView` (native `<audio>` for `audioUrl`; render nothing when absent) in `apps/web/src/features/dictionary/EntryView.tsx`
- [x] T026 [P] [US3] Extend `EntryView.test.tsx`: audio control present when `audioUrl` is set, absent otherwise

**Checkpoint**: Pronunciation playback works.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T027 [P] Benchmark the cached `GET /dictionary/search` path (p95 ≤ 200ms) and record in `specs/002-dictionary-search/benchmarks.md`
- [x] T028 [P] Accessibility pass on `SearchPage` / `EntryView` / `Suggestions` (labeled input, results landmark, keyboard nav, focus, labeled audio control)
- [x] T029 Make `MERRIAM_WEBSTER_API_KEY` required in production (fail fast) in `apps/api/src/config.ts`
- [x] T030 Verify dictionary-module coverage ≥ 80% line / ≥ 70% branch; fill gaps
- [x] T031 Run `specs/002-dictionary-search/quickstart.md` end-to-end (real key if available; otherwise the provider-mocked path)
- [x] T032 [P] Update `README.md` with the `/dictionary/search` endpoint and the `MERRIAM_WEBSTER_API_KEY` note
- [x] T033 Security check: confirm the key never appears in responses or logs and that audio URLs are keyless (record in a short review note)

---

## Dependencies & Execution Order

- **Setup (Phase 1)** → first. T001 (DTO) and T002 (fixtures) are independent.
- **Foundational (Phase 2)** → blocks all stories. Order inside: T003→T005→(T007,T009,T010); T004/T006/T008 parallel; web T011–T013 parallel, then T014.
- **Stories**: US1 (P1, MVP) → US2 (P2) → US3 (P3). All depend on Foundational; each is independently testable. US2/US3 build on the `SearchPage`/`EntryView` from US1 but don't change its behavior.
- **Polish (Phase 6)** → after the desired stories.

### Parallel opportunities

- Setup: T001 ∥ T002.
- Foundational: T004 ∥ T006 ∥ T008; web T011 ∥ T012 ∥ T013.
- Per story: `[P]` test/UI tasks run together; backend contract/integration tests run parallel to UI work.

---

## Implementation Strategy

### MVP (User Story 1)

Setup → Foundational → US1 (look up + read) → **validate**: a signed-in learner searches a word
and reads its entry, with cache-first repeat lookups. Demoable.

### Incremental delivery

US1 (read) → US2 (suggestions) → US3 (audio) → Polish. Each adds value without breaking prior stories.

---

## Notes

- `[P]` = different files, no incomplete-task dependency.
- Tests authored with implementation (constitution). Provider is mocked in tests; real Postgres
  for integration. Fixtures are committed so normalization is deterministic.
- No DB migration — reuses the existing `WordEntry` cache.
- Feature branch: `002-dictionary-search`.
