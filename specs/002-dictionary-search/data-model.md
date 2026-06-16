# Phase 1 Data Model: English Dictionary Word Search

No new tables. Reuses the existing `WordEntry` cache and the shared normalized shape.

## WordEntry (existing — reused as the dictionary cache)

| Field            | Type          | Notes                                                               |
| ---------------- | ------------- | ------------------------------------------------------------------- |
| `id`             | string (cuid) | PK                                                                  |
| `headword`       | string        | **Unique**, the normalized query (trim + lowercase) — the cache key |
| `source`         | string        | `"merriam-webster-learners"` (`DICTIONARY_SOURCE`)                  |
| `normalizedData` | JSON          | The normalized `DictionaryEntry[]` for this headword                |
| `fetchedAt`      | datetime      | When fetched from the provider; drives the 30-day freshness window  |

- No schema migration required.
- `cards` relation already exists (future feature); untouched here.
- Lookups are by `headword` (unique index). On a cache miss the row is created via `upsert`;
  on a refresh past freshness it is updated.

## Normalized shapes (shared, `packages/shared/src/dictionary.ts` — reused)

- **DictionarySense**: `{ definition: string, examples: string[] }`
- **DictionaryEntry**: `{ headword, functionalLabel?, pronunciation?, audioUrl?,
inflections: string[], senses: DictionarySense[], source: "merriam-webster-learners" }`

`normalizedData` stores `DictionaryEntry[]` (one element per MW homograph / part of speech).

### Validation / invariants

- `headword` stored normalized; equivalent queries (`"Run"`, `"run "`) map to one row (FR-007).
- `audioUrl`, when present, is a public keyless media URL (the MW key is never stored or served).
- A cached row always represents a **found** result; not-found responses are not persisted.

## Response DTO change (`packages/shared/src/dto.ts`)

Evolve the placeholder:

```ts
// before: { entry: DictionaryEntry }
export const dictionarySearchResponseSchema = z.object({
  entries: z.array(dictionaryEntrySchema), // empty when not found
  suggestions: z.array(z.string()), // provider close-spellings on a miss
});
```

## Mapping to functional requirements

| Requirement                                    | Supported by                                                    |
| ---------------------------------------------- | --------------------------------------------------------------- |
| FR-001/002 search returns a normalized entry   | route + `mw-normalize` → `DictionaryEntry[]`                    |
| FR-003 source is MW Learner's                  | `mw-client` endpoint; `source` field                            |
| FR-004 key never exposed                       | key in server config only; not in `normalizedData` or responses |
| FR-005/006 not-found + suggestions, selectable | `{ entries: [], suggestions }`; client re-queries               |
| FR-007 normalized queries                      | `headword` normalization (trim + lowercase)                     |
| FR-008/011 cache-first, quota-friendly         | `WordEntry` lookup before any provider call                     |
| FR-009 resilient to provider issues            | timeout + stale-while-error from cache                          |
| FR-010 auth required                           | `authenticate` guard on the route                               |
| FR-012 graceful invalid input                  | `dictionarySearchQuerySchema` (1–80 chars) → 400                |
