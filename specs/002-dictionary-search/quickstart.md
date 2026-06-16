# Quickstart: English Dictionary Word Search

How to run and verify the dictionary search feature locally.

## Prerequisites

```bash
pnpm install
cp .env.example .env          # then set MERRIAM_WEBSTER_API_KEY (get one at dictionaryapi.com)
pnpm db:up
pnpm db:migrate               # no new migration for this feature; ensures schema is current
pnpm dev                      # api on :3000, web on :5173
```

> Without a real `MERRIAM_WEBSTER_API_KEY`, first-time (uncached) lookups return a
> provider-unavailable error; the automated tests do not need a key (the provider is mocked).

## Verify the API (curl, signed in)

```bash
JAR=$(mktemp)
# sign in (auth feature)
curl -s -c "$JAR" -X POST http://localhost:3000/auth/signup \
  -H 'Content-Type: application/json' \
  -d '{"email":"sam@example.com","password":"correct horse"}' >/dev/null

# 1. Search a word -> 200 with entries
curl -s -b "$JAR" 'http://localhost:3000/dictionary/search?q=ephemeral' | jq '.entries[0] | {headword, functionalLabel, def: .senses[0].definition}'

# 2. Same word again -> served from cache (no provider call; check server logs for "cache hit")
curl -s -b "$JAR" 'http://localhost:3000/dictionary/search?q=Ephemeral%20' >/dev/null

# 3. Misspelling -> 200 with empty entries + suggestions
curl -s -b "$JAR" 'http://localhost:3000/dictionary/search?q=recieve' | jq '{entries: (.entries|length), suggestions}'

# 4. Empty query -> 400
curl -s -o /dev/null -w '%{http_code}\n' -b "$JAR" 'http://localhost:3000/dictionary/search?q='

# 5. Signed out -> 401
curl -s -o /dev/null -w '%{http_code}\n' 'http://localhost:3000/dictionary/search?q=ephemeral'
```

## Verify in the browser

1. Sign in, land on the search screen.
2. Search "ephemeral" → see definition(s), part of speech, example(s), pronunciation, and an
   audio control if available.
3. Search the same word again → appears instantly (served from cache).
4. Search "recieve" → a "not found" message with suggestions; click one → its entry loads.
5. (If audio present) play the pronunciation.

## Acceptance checks (map to spec)

- Cache-first (SC-002/003): step 2 logs a cache hit and makes no provider call.
- Key privacy (SC-004): grep the response/network — no `MERRIAM_WEBSTER_API_KEY` value appears;
  audio URLs point to `media.merriam-webster.com` with no key.
- Suggestions (SC-005): step 3 returns suggestions; the UI lets you reach the intended word.
- Resilience (SC-006): with the provider unreachable and no cache, the API returns a friendly
  503 and the UI shows an actionable message.

## Tests

```bash
pnpm --filter @lexibox/api test     # unit (normalizer/audio over fixtures) + contract + integration
pnpm --filter @lexibox/web test     # search UI
pnpm test                            # everything
```
