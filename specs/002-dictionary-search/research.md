# Phase 0 Research: English Dictionary Word Search

Resolves how to call, normalize, cache, and serve Merriam-Webster Learner's Dictionary data.
No `NEEDS CLARIFICATION` markers remain.

## 1. Provider endpoint & auth

- **Decision**: `GET https://www.dictionaryapi.com/api/v3/references/learners/json/{word}?key={KEY}`.
  Key is read from `MERRIAM_WEBSTER_API_KEY` (server config) and **never** leaves the server.
  Call with Node's global `fetch` and `AbortSignal.timeout(~4000ms)` — no new dependency.
- **Rationale**: Official Learner's endpoint; built-in fetch + abort covers timeout/resilience.
- **Alternatives**: `undici` directly (already transitive; global fetch is enough); `axios`
  (unneeded dependency). Rejected.

## 2. Response shape (found vs not-found)

The API returns a **JSON array**:

- **Found** → array of _entry objects_ (one per homograph / part of speech).
- **Not found** → array of **plain strings** (close-spelling suggestions); may be empty.

Detect not-found by: array is empty, or `typeof first === "string"`.

### Entry object fields we use

| MW field                 | Meaning                                                | Maps to                                       |
| ------------------------ | ------------------------------------------------------ | --------------------------------------------- |
| `meta.id`                | e.g. `"ephemeral:1"`                                   | de-dupe / headword fallback                   |
| `meta.stems`             | related/inflected forms                                | inflections (merge)                           |
| `hwi.hw`                 | headword with `*` syllable dots, e.g. `"e*phem*er*al"` | `headword` (strip `*`)                        |
| `hwi.prs[0].mw`          | written pronunciation, e.g. `"ɪ-ˈfɛm-rəl"`             | `pronunciation`                               |
| `hwi.prs[0].sound.audio` | audio base filename, e.g. `"ephem01"`                  | `audioUrl` (build, §4)                        |
| `fl`                     | functional label = part of speech, e.g. `"adjective"`  | `functionalLabel`                             |
| `shortdef[]`             | plain-text short definitions                           | `senses[].definition` (reliable, markup-free) |
| `def[].sseq…dt`          | rich defining text + examples                          | `senses[].examples` (from `vis`)              |
| `ins[].if`               | inflected forms (with `*`), e.g. plural/past           | inflections (merge, strip `*`)                |

### Markup tokens to strip

MW text (in `dt`/`vis`) embeds tokens we must remove or unwrap when surfacing text:
`{bc}` (→ ": "), `{it}…{/it}`, `{phrase}…{/phrase}`, `{dx}…{/dx}`, `{sx|word||}` (→ `word`),
`{a_link|word}` (→ `word`), `{d_link|word|id}` (→ `word`), `{wi}…{/wi}`, etc. A small
strip/unwrap utility handles the common tokens; unknown `{…}` tokens are dropped. **Note**:
`shortdef` is already plain text, so primary definitions need no stripping — only example
sentences pulled from `vis` do.

### Examples (`vis`) location

Within `def[].sseq` (a deeply nested sense sequence), sense objects carry `dt` arrays whose
elements are `["text", …]` or `["vis", [{ t: "example sentence", …}]]`. We walk `sseq`
recursively, collect `vis[].t` (stripped) as examples, aligned to their sense. To keep v1
simple and robust, examples are collected per entry and attached to the matching `shortdef`
sense by index where possible, else listed on the entry's first sense.

## 3. Normalized result

Produce `DictionaryEntry[]` (shared schema): each entry = `{ headword, functionalLabel,
pronunciation?, audioUrl?, inflections[], senses: [{definition, examples[]}], source }`.
`source = DICTIONARY_SOURCE` (`"merriam-webster-learners"`). Multiple MW entry objects → multiple
array items (e.g. noun + verb homographs). Not-found → `entries: []`, `suggestions: string[]`.

**Shared DTO change**: evolve `dictionarySearchResponseSchema` from `{ entry }` to
`{ entries: DictionaryEntry[], suggestions: string[] }` (back-compat not required — unused yet).

## 4. Audio URL construction

- **Decision**: `https://media.merriam-webster.com/audio/prons/en/us/mp3/{subdir}/{file}.mp3`
  where `file` = `prs.sound.audio` and `subdir` is by MW's rule:
  - starts with `bix` → `bix`; starts with `gg` → `gg`;
  - starts with a number or punctuation → `number`;
  - otherwise → the first character of `file`.
- **Rationale**: MW's documented audio path; URL is public/keyless, so it is safe to return to
  the client and play via a native `<audio>` element.
- Audio is included only when `sound.audio` exists; otherwise `audioUrl` is omitted.

## 5. Caching strategy

- **Decision**: cache-first on the **normalized headword** (trim + lowercase) in `WordEntry`
  (`headword` unique, `normalizedData` JSON = the `entries` array, `source`, `fetchedAt`).
  On search: normalize query → find `WordEntry` → if present and fresh, return it (no provider
  call); else call MW, normalize, `upsert`, return. **Freshness window: 30 days** (dictionary
  content is stable; configurable). Only successful (found) results are cached; misses are not
  persisted.
- **Resilience**: if the provider errors/times out and a cached entry exists (even past
  freshness), serve it (stale-while-error). If no cache, return a friendly provider-unavailable
  error.
- **Rationale**: meets SC-002/003 (instant, provider-independent repeat lookups) and FR-011
  (quota friendliness). Misses aren't cached to avoid serving stale suggestions and to keep it
  simple; rate limiting covers repeated typos.
- **Alternatives**: caching misses with a short TTL (added complexity, low value — rejected);
  in-memory cache (lost on restart, not shared — rejected in favor of the DB cache).

## 6. API surface & validation

- **Decision**: `GET /dictionary/search?q={word}`, guarded by `authenticate`. Validate `q`
  with the existing `dictionarySearchQuerySchema` (min 1, max 80) via `fastify-type-provider-zod`.
  Responses: 200 `{ entries, suggestions }` (found or not-found), 400 (invalid `q`), 401
  (unauthenticated), 502/503 (provider unavailable, no cache).
- **Rationale**: a single read endpoint; reuses the auth guard and zod boundary validation.

## 7. Testing & fixtures

- **Decision**: capture real MW JSON once into `__fixtures__/` (a found multi-sense word, a
  multi-part-of-speech word, a not-found-with-suggestions query, a word without audio). Unit
  tests run the **pure** normalizer + audio builder over fixtures (no network). Contract tests
  mock `mw-client` to return fixtures and assert HTTP shapes/status. Integration tests use real
  Postgres and a mocked client to prove cache-first (provider called once across two lookups;
  `WordEntry` row written).
- **Rationale**: constitution allows mocking the third-party provider but not our datastore;
  fixtures make normalization deterministic and regression-proof.
- **Note**: fixtures are committed; if a live key is available, a single opt-in smoke check
  (skipped without the key) can validate the real call without gating CI.

## Resolved scope reminders

- English only (MW Learner's). Saving-to-deck, review, and search history are separate features.
- A "memorize" affordance may appear on the entry, but its behavior is out of scope here.
- Offline viewing of cached words is a desirable side effect, not a hard requirement.
