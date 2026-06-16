# Dictionary Review: Accessibility & Security

Self-review for feature `002-dictionary-search`.

## Accessibility (T028) — WCAG 2.1 AA

Reviewed: `SearchPage.tsx`, `EntryView.tsx`, `Suggestions.tsx`, `AppShell.tsx`.

| Check                  | Status | Notes                                                                                               |
| ---------------------- | ------ | --------------------------------------------------------------------------------------------------- |
| Labeled search input   | ✅     | `<label htmlFor="word-search" class="sr-only">` + `role="search"` form.                             |
| Keyboard operable      | ✅     | Native form/input/buttons; submit on Enter; suggestions are real `<button>`s.                       |
| Results landmark       | ✅     | Results wrapped in `<section aria-label="Results">`.                                                |
| Headings               | ✅     | Each entry uses an `<h2>` headword.                                                                 |
| Audio control labeled  | ✅     | `<audio aria-label="Pronunciation of <word>">`; omitted entirely when no audio (no broken control). |
| Visible focus          | ✅     | `focus:ring-2` on input, buttons, and suggestions.                                                  |
| Error + loading states | ✅     | `role="alert"` on errors; "Searching…" while fetching.                                              |

Follow-ups (not blocking): announce result counts via a live region; move focus to results
after a search.

## Security (T033)

| Control                           | Status | Where                                                                                                                             |
| --------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Provider API key server-side only | ✅     | `MERRIAM_WEBSTER_API_KEY` read in `mw-client.ts`; required in production (`config.ts`).                                           |
| Key never in responses            | ✅     | Normalized output contains only definitions/examples/pronunciation/audio; the key is never placed in `normalizedData` or any DTO. |
| Key never in logs                 | ✅     | Service logs `headword` + cache source + latency only — never the URL or key.                                                     |
| Audio URLs are keyless            | ✅     | `mw-audio.ts` builds `media.merriam-webster.com/...` URLs with no key; safe to send to the client.                                |
| Search requires auth              | ✅     | Route uses the shared `authenticate` guard (401 when signed out).                                                                 |
| Input validated                   | ✅     | `dictionarySearchQuerySchema` (1–80 chars) → 400 on empty/oversized.                                                              |
| Quota friendliness                | ✅     | Cache-first; the provider is hit only on a cache miss.                                                                            |

**Open considerations**

- Cached dictionary content is shared across users (not user-specific) — intended.
- Misses are not cached; repeated typos re-hit the provider. Acceptable at current scale; add a
  short-TTL negative cache if quota pressure appears.
