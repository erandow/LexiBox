# Implementation Plan: User Accounts & Authentication

**Branch**: `001-user-auth` | **Date**: 2026-06-16 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-user-auth/spec.md`

## Summary

Add email + password accounts to LexiBox so each learner's vocabulary is private and
synced to their account. Learners sign up, log in, stay logged in across visits and
devices, view their identity, and log out. The technical approach uses **server-side
opaque sessions** (random token, stored hashed in a `Session` table, delivered as an
httpOnly Secure cookie) rather than stateless JWTs, because the spec requires per-device
logout and revocation. Passwords are hashed with **argon2id**. Requests/responses are
validated against shared zod schemas at the Fastify boundary, and login is rate-limited.

## Technical Context

**Language/Version**: TypeScript 5.7 on Node.js 22 (ESM)
**Primary Dependencies**: Fastify 5, Prisma 6 (`@prisma/client`), zod (shared DTOs),
`argon2` (argon2id hashing), `@fastify/cookie`, `@fastify/rate-limit`,
`fastify-type-provider-zod` (boundary validation); frontend React 19 + Vite + TanStack
Query, adding `react-router-dom` for the login/signup/app routing split.
**Storage**: PostgreSQL via Prisma. Reuses the existing `User` model; adds a `Session` model.
**Testing**: Vitest. Unit (password, session token, email normalization), contract
(per endpoint, request/response schema), integration (real Postgres, full HTTP via
`app.inject`).
**Target Platform**: Linux server (API container) + browser PWA. Same-site cookie auth.
**Project Type**: Web application — `apps/web` (frontend) + `apps/api` (backend) + `packages/shared`.
**Performance Goals**: `/auth/me` and session validation p95 ≤ 50ms; `/auth/signup` and
`/auth/login` p95 ≤ 200ms (argon2id tuned to ~50–75ms, the dominant cost).
**Constraints**: Passwords never stored recoverably or logged; httpOnly + Secure +
SameSite cookies; no account enumeration (uniform invalid-credential response); session
revocable per device; 30-day sliding session lifetime.
**Scale/Scope**: Early-stage; design for thousands of accounts. Scope = 4 endpoints
(signup, login, logout, me) + a reusable `authenticate` guard for future features.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                    | Assessment                                                                                                                                                                                                | Status |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| I. Code Quality              | Small, named units (password / session / service / guard / routes). Linter+formatter already enforced in CI. New deps each justified in research.md.                                                      | PASS   |
| II. Testing (NON-NEGOTIABLE) | Tests authored with implementation: unit (hashing, token, normalize), contract (all 4 endpoints, schema-validated), integration (real Postgres, signup→login→me→logout). Target ≥80% line / ≥70% branch.  | PASS   |
| III. UX Consistency & a11y   | Accessible auth forms (labeled inputs, keyboard nav, focus mgmt, visible errors); actionable, generic-where-required error copy; loading states on submit.                                                | PASS   |
| IV. Performance              | Budgets declared above; argon2id params tuned and benchmarked; `/auth/me` is a single indexed session lookup. Benchmark checked in for auth paths.                                                        | PASS   |
| Security hygiene             | argon2id; httpOnly/Secure/SameSite cookie; session token stored hashed; rate-limited login; input validation; no enumeration; no secrets in repo. Auth code flagged for second reviewer per constitution. | PASS   |
| Observability                | Structured pino logs with request IDs (existing); auth events logged without PII/passwords; `/health`+`/ready` already present.                                                                           | PASS   |

**Result**: All gates PASS. No violations → Complexity Tracking table left empty.

## Project Structure

### Documentation (this feature)

```text
specs/001-user-auth/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output (auth.openapi.yaml)
└── tasks.md             # Phase 2 output (/speckit.tasks — NOT created here)
```

### Source Code (repository root)

```text
apps/api/src/
├── app.ts                      # register cookie, rate-limit, and auth module
├── plugins/
│   ├── cookie.ts               # @fastify/cookie registration
│   └── rate-limit.ts           # @fastify/rate-limit registration
└── modules/auth/
    ├── auth.routes.ts          # POST /auth/signup|login|logout, GET /auth/me
    ├── auth.service.ts         # createAccount, verifyCredentials, issue/revoke session
    ├── password.ts             # argon2id hash + verify
    ├── session.ts              # token generate/hash, cookie set/clear, lifetime
    ├── auth.guard.ts           # `authenticate` preHandler → request.user
    ├── auth.errors.ts          # typed auth errors (EmailInUse, InvalidCredentials, ...)
    └── *.test.ts               # unit + contract + integration tests

apps/web/src/
├── main.tsx                    # add router
├── routes.tsx                  # public (login/signup) vs protected (app) split
└── features/auth/
    ├── LoginPage.tsx, SignupPage.tsx
    ├── useAuth.ts              # TanStack Query: useMe/useLogin/useSignup/useLogout
    └── auth.api.ts             # fetch wrappers (credentials: 'include')

packages/shared/src/
└── dto.ts                      # reuse credentialsSchema/userSchema; add auth response DTOs

apps/api/prisma/schema.prisma   # add Session model (+ migration)
```

**Structure Decision**: Web-application layout (already scaffolded). Auth lives in a
self-contained `apps/api/src/modules/auth` module exposing one public surface (the four
routes + the reusable `authenticate` guard). The guard is the interface later features
(dictionary, cards, review, stats) depend on; nothing else reaches into auth internals.

## Complexity Tracking

> No constitution violations. Table intentionally empty.
