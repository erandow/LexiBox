# Phase 0 Research: User Accounts & Authentication

All decisions below resolve the planning-time assumptions from the spec. No
`NEEDS CLARIFICATION` markers remain.

## 1. Session mechanism: server-side opaque sessions (not JWT)

- **Decision**: Issue a cryptographically random opaque token (256-bit) on login/signup.
  Store only a SHA-256 hash of it in a `Session` row; send the raw token to the client in
  an httpOnly, Secure, SameSite=Lax cookie.
- **Rationale**: The spec requires per-device logout (FR-011), independent multi-device
  sessions (FR-009), and expiry (FR-010). Server-side sessions make revocation trivial
  (delete the row) and multi-device natural (one row per device). Storing a hash means a
  database leak does not yield usable session tokens.
- **Alternatives considered**:
  - _Stateless JWT_: cannot be individually revoked without a denylist, which reintroduces
    server state — so it loses JWT's only real advantage while complicating per-device
    logout. Rejected.
  - _JWT access + refresh_: more moving parts than this feature needs at current scale.
    Rejected for now; the session abstraction can evolve later without changing callers.

## 2. Password hashing: argon2id

- **Decision**: `argon2` package, algorithm **argon2id**, params memoryCost=19456 KiB
  (~19 MiB), timeCost=2, parallelism=1 (OWASP minimums), tuned so a hash takes ~50–75ms.
- **Rationale**: argon2id is the current OWASP-recommended memory-hard KDF; native binding
  runs off the libuv threadpool (non-blocking). The cost fits the ≤200ms signup/login
  budget while remaining brute-force-resistant.
- **Alternatives considered**: bcrypt (acceptable, 72-byte input cap, less memory-hard) —
  fine fallback but argon2id preferred. scrypt — viable but argon2id is the modern default.

## 3. Cookie + CSRF posture

- **Decision**: httpOnly (blocks XSS token theft), Secure (HTTPS only), SameSite=Lax,
  `path=/`. CSRF is mitigated by SameSite=Lax plus JSON-only endpoints (state-changing auth
  routes require `Content-Type: application/json`, which a cross-site HTML form cannot send
  without a preflight). Production hosts web + api on the same registrable domain so the
  cookie is first-party; in dev, `localhost:5173 → localhost:3000` is same-site.
- **Rationale**: httpOnly cookies are safer than storing tokens in JS-readable storage for
  a PWA. Lax + JSON-only is a pragmatic CSRF defense for this scope; a dedicated CSRF token
  can be added later if cross-site embedding is ever needed.
- **Alternatives considered**: `Authorization: Bearer` header with token in localStorage —
  rejected (XSS-exposed). SameSite=Strict — slightly safer but breaks "click a link into
  the app and already be signed in"; Lax chosen for UX.

## 4. Session lifetime: 30-day sliding

- **Decision**: `expiresAt = now + 30 days` at issue; refreshed (slid forward) on
  authenticated use, capped so an active user effectively stays signed in (SC-002) while
  abandoned sessions expire. Cookie `Max-Age` mirrors the session expiry.
- **Rationale**: Matches "stay logged in across visits" without unbounded stale sessions.
- **Alternatives considered**: Absolute 30-day expiry (simpler, but forces re-login for
  active daily users at day 30) — rejected in favor of sliding.

## 5. Rate limiting / brute-force throttling

- **Decision**: `@fastify/rate-limit`. Global sane default; a stricter limit on
  `/auth/login` and `/auth/signup` keyed by client IP (e.g., ~10 attempts/min) returning
  HTTP 429. Failed-login throttling satisfies FR-014.
- **Rationale**: Off-the-shelf, well-maintained, configurable per route.
- **Alternatives considered**: Per-account lockout — risks denial-of-service against a
  known email; IP-based throttling preferred for this scope. Revisit with account-aware
  limits if abuse appears.

## 6. Boundary validation: fastify-type-provider-zod

- **Decision**: Validate request bodies and serialize responses through the shared zod
  schemas (`credentialsSchema`, `userSchema`, and new auth response DTOs) using
  `fastify-type-provider-zod`.
- **Rationale**: Single source of truth for the contract (shared with the client),
  automatic 400s on malformed input, and it doubles as the contract enforcement the
  constitution requires at API boundaries. Enables OpenAPI generation later.
- **Alternatives considered**: Manual `schema.parse()` in each handler (more boilerplate);
  Fastify JSON-schema (duplicate source of truth vs the zod DTOs). Rejected.

## 7. Email normalization & uniqueness

- **Decision**: Trim and lowercase email before storing/looking up; rely on the existing
  `User.email @unique` constraint. A duplicate signup returns HTTP 409 with a clear message
  (the one place we intentionally reveal an email is taken — distinct from login, which
  stays generic to prevent enumeration).
- **Rationale**: Case-insensitive identity matches user expectations (FR-002).

## 8. Testing & DB isolation strategy

- **Decision**: Unit tests for pure helpers. Contract + integration tests boot the real
  Fastify app via `app.inject` against a real Postgres (CI `postgres` service / local
  docker). Isolate tests by truncating the `User` and `Session` tables (cascade) between
  cases; run `prisma migrate deploy` against the test database in setup.
- **Rationale**: The constitution forbids mocking our own datastore in integration tests.
  Truncation keeps tests fast and deterministic without per-test containers.
- **Alternatives considered**: testcontainers-per-suite (heavier, CI already provides
  Postgres); transaction-rollback isolation (awkward across the request boundary). Rejected.

## Resolved scope reminders (from spec assumptions)

- Min password length 8 (already encoded in `credentialsSchema`); no other complexity rule.
- Out of scope: password reset, email verification, social/SSO login, MFA, profile/email
  changes, account deletion. These are future features.
