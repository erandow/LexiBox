# Feature Specification: English Dictionary Word Search

**Feature Branch**: `002-dictionary-search`
**Created**: 2026-06-16
**Status**: Draft
**Input**: User description: "English dictionary word search for LexiBox. A signed-in learner types an English word and sees its dictionary entry (definitions, part of speech, examples, pronunciation incl. audio, inflections) from the Merriam-Webster Learner's Dictionary, to understand a new word before deciding whether to memorize it. Keep the provider API key private, handle not-found words with close suggestions, and avoid re-hitting the provider for repeated lookups. Searching/viewing only; saving to a deck and review are later features. Requires a signed-in user."

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Look up a word and read its meaning (Priority: P1)

A signed-in learner meets a new English word, types it into LexiBox, and immediately sees a
clear dictionary entry — its meaning(s), part of speech, example sentences, how it's
pronounced, and its common forms — so they can understand the word in context.

**Why this priority**: This is the core value of the feature and the entry point to the
whole product loop (look up → decide to memorize). Without it nothing else matters.

**Independent Test**: Sign in, search a known word (e.g. "ephemeral"), and confirm a
readable entry appears with at least one definition and an example sentence.

**Acceptance Scenarios**:

1. **Given** a signed-in learner, **When** they search a valid English word, **Then** they
   see its headword, part of speech, one or more definitions, and example sentences.
2. **Given** an entry that has a pronunciation, **When** it is displayed, **Then** the
   written pronunciation and (when available) a way to hear it are shown.
3. **Given** a word with inflected forms (e.g. plural, past tense), **When** the entry is
   shown, **Then** those common forms are listed.
4. **Given** a word with several distinct meanings, **When** the entry is shown, **Then**
   each meaning is presented clearly and separately.

---

### User Story 2 - Recover from a misspelled or unknown word (Priority: P2)

A learner mistypes a word or searches something not in the dictionary; instead of a dead
end, they get a friendly "not found" message and a list of close suggestions they can tap
to reach the word they meant.

**Why this priority**: Misspellings are common when capturing a newly-heard word; a dead
end breaks the core loop. Important, but the feature still delivers value without it.

**Independent Test**: Search a misspelled common word (e.g. "recieve") and confirm a
not-found message appears with at least one suggestion; selecting a suggestion shows that
word's entry.

**Acceptance Scenarios**:

1. **Given** a query with no exact match but with close candidates, **When** the search
   runs, **Then** a clear "not found" message and a list of suggested words are shown.
2. **Given** a suggestion list, **When** the learner selects a suggestion, **Then** a fresh
   lookup runs and that word's full entry is displayed.
3. **Given** a query with no match and no candidates, **When** the search runs, **Then** a
   plain "no results" message is shown without errors.

---

### User Story 3 - Hear how a word is pronounced (Priority: P3)

A learner plays the audio pronunciation of a word to learn how it sounds.

**Why this priority**: Valuable for learning, but secondary to reading the meaning; only
some entries include audio.

**Independent Test**: Search a word that has audio and confirm the learner can play it;
search a word without audio and confirm no broken player is shown.

**Acceptance Scenarios**:

1. **Given** an entry with an audio pronunciation, **When** the learner activates it,
   **Then** the pronunciation plays.
2. **Given** an entry without audio, **When** it is displayed, **Then** no audio control (or
   a clearly disabled one) is shown — never a broken control.

---

### Edge Cases

- **Empty or whitespace-only query**: rejected with a prompt to enter a word; no lookup runs.
- **Casing/whitespace variants**: "Run", "run ", and "RUN" resolve to the same entry.
- **Provider slow or unavailable**: the learner sees a friendly, actionable message;
  already-cached words remain viewable.
- **Provider quota/rate limit reached**: the app degrades gracefully (serves cache, shows a
  clear message) rather than failing hard.
- **Word with no examples / no audio / single sense**: the entry still renders cleanly with
  whatever data exists.
- **Unauthenticated request**: dictionary search is rejected for signed-out users.
- **Very long or non-alphabetic input**: handled gracefully as "no results" or a validation
  prompt, never an error page.
- **API key exposure**: the provider key never appears in anything the browser can see.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: A signed-in learner MUST be able to search for an English word by typing it.
- **FR-002**: The system MUST return a normalized entry containing: headword, part(s) of
  speech, one or more definitions, example sentences (when available), written pronunciation
  (when available), audio pronunciation (when available), and common inflected forms.
- **FR-003**: The system MUST source entries from the Merriam-Webster Learner's Dictionary.
- **FR-004**: The provider API key MUST remain server-side and MUST never be exposed to the
  client or appear in any client-visible payload.
- **FR-005**: For a query with no exact match, the system MUST show a clear "not found"
  message and MUST present provider-supplied close suggestions when any are returned.
- **FR-006**: Selecting a suggestion MUST perform a fresh lookup for that word.
- **FR-007**: The system MUST normalize queries (trim surrounding whitespace, treat case
  insensitively) so equivalent queries resolve to the same entry.
- **FR-008**: Repeated lookups of the same word MUST be served from a cache without
  re-contacting the provider while the cached entry is still considered fresh.
- **FR-009**: The system MUST remain responsive when the provider is slow or unavailable —
  surfacing an actionable message and continuing to serve already-cached words.
- **FR-010**: Dictionary search MUST require authentication; requests without a valid session
  MUST be rejected.
- **FR-011**: The system MUST reduce provider calls via caching so external quota/rate limits
  are respected, and MUST degrade gracefully (serve cache + clear message) when limited.
- **FR-012**: The system MUST handle empty, overly long, or non-alphabetic queries
  gracefully (validation prompt or "no results"), never an error page.

### Key Entities _(include if feature involves data)_

- **Dictionary Entry (normalized)**: The source-agnostic shape shown to the learner —
  headword, part(s) of speech, senses (each a definition plus example sentences),
  pronunciation (written form and optional audio reference), inflected forms, and the source.
- **Cached Word**: A stored normalized entry keyed by the normalized headword, with the time
  it was fetched, so repeated lookups are served locally and stay within provider quotas.
  (Shared across all learners — dictionary content is not user-specific.)

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A learner can go from typing a word to reading its definition in under 2
  seconds for a first-time lookup under normal conditions.
- **SC-002**: A previously-looked-up word appears near-instantly (well under 1 second) and
  remains viewable even when the dictionary provider is unreachable.
- **SC-003**: 100% of lookups for an already-cached, still-fresh word succeed without
  contacting the provider.
- **SC-004**: The provider API key appears in 0 client-visible responses or network payloads.
- **SC-005**: For a misspelled common word, when the provider returns candidates, the learner
  is offered at least one suggestion and can reach the intended entry in a single selection.
- **SC-006**: When the provider is unavailable or rate-limited, the learner sees an
  actionable message (never a blank screen or raw error) 100% of the time.
- **SC-007**: Signed-out attempts to search are rejected 100% of the time.

## Assumptions

- English only, via the Merriam-Webster Learner's Dictionary. Other languages/dictionaries
  are out of scope for this feature.
- Cached dictionary entries are treated as fresh for a long window (dictionary content is
  stable); the exact freshness period is a planning detail and does not change scope.
- Suggestions come only from what the provider returns on a miss; LexiBox does not build its
  own spell-checker in this feature.
- Audio and example sentences are shown only when the provider supplies them.
- **Out of scope (separate, later features)**: saving a word to the study deck, the daily
  spaced-repetition review, and search history/favorites. A "memorize" affordance may appear
  on the entry, but its saving behavior belongs to the cards feature.
- Full offline support is out of scope here; viewing already-cached words while offline is a
  desirable side effect of caching but is not a hard requirement of this feature.
- Builds on existing authentication (feature `001-user-auth`): the signed-in session gates
  access to search.
