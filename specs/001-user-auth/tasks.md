# Tasks: User Accounts & Authentication

**Input**: Design documents from `/specs/001-user-auth/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/auth.openapi.yaml, quickstart.md

**Tests**: REQUIRED — the constitution makes testing non-negotiable and the user requested
tests authored with implementation. Each story includes contract + integration tests
(written first, must fail before implementation).

**Organization**: Grouped by user story (from spec.md), in priority order.

> **MVP slice status (implemented 2026-06-16)**: Phases 1–3 (T001–T026) are complete and
> verified — lint, format, typecheck, 26 tests (incl. real-Postgres integration), build all
> green, plus an end-to-end signup/me/duplicate/validation smoke test.
> Two intentional deviations: (1) `GET /auth/me` (US5) was pulled forward into this slice so
> the MVP is demoable and testable end-to-end; (2) the web auth client/hooks (T017/T018)
> currently implement only `signup` + `me` — `login`/`logout` fetchers and hooks are deferred
> to their own slices (US2/US4) to avoid unused code. US2–US5 (T027–T052) remain.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1–US5 maps to the spec's user stories

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Dependencies and app-level plumbing for auth.

- [x] T001 [P] Add API auth dependencies (`argon2`, `@fastify/cookie`, `@fastify/rate-limit`, `fastify-type-provider-zod`) to `apps/api/package.json` and run `pnpm install`
- [x] T002 [P] Add `react-router-dom` to `apps/web/package.json` and run `pnpm install`
- [x] T003 Register cookie and rate-limit plugins in `apps/api/src/plugins/cookie.ts` and `apps/api/src/plugins/rate-limit.ts`, and wire them into `apps/api/src/app.ts`
- [x] T004 Configure `fastify-type-provider-zod` (validator + serializer compilers, `withTypeProvider`) in `apps/api/src/app.ts` so routes validate/serialize against shared zod schemas

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared building blocks every auth story depends on.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [x] T005 Add `Session` model and `User.sessions` back-relation to `apps/api/prisma/schema.prisma`, create migration `add_session` (`pnpm db:migrate`), and regenerate the Prisma client
- [x] T006 [P] Add auth response DTOs (`authResponseSchema`, `errorSchema`) and `AUTH_COOKIE_NAME` constant to `packages/shared/src/dto.ts` (reuse existing `credentialsSchema`, `userSchema`)
- [x] T007 [P] Implement argon2id hash + verify in `apps/api/src/modules/auth/password.ts` (params from research.md: memoryCost 19456, timeCost 2, parallelism 1)
- [x] T008 [P] Unit test password hashing in `apps/api/src/modules/auth/password.test.ts` (hash ≠ plaintext; verify returns true for correct, false for wrong)
- [x] T009 [P] Implement session helpers (random token, SHA-256 hash, cookie set/clear with httpOnly+Secure+SameSite=Lax+Max-Age, 30-day lifetime) in `apps/api/src/modules/auth/session.ts`
- [x] T010 [P] Unit test session helpers in `apps/api/src/modules/auth/session.test.ts` (token uniqueness, hash determinism, cookie attributes)
- [x] T011 [P] Implement email normalization (trim + lowercase) with unit test in `apps/api/src/modules/auth/email.ts` and `apps/api/src/modules/auth/email.test.ts`
- [x] T012 [P] Define typed auth errors (`EmailInUseError`, `InvalidCredentialsError`, `UnauthorizedError`) in `apps/api/src/modules/auth/auth.errors.ts`
- [x] T013 Implement auth service scaffold (`createAccount`, `verifyCredentials`, `issueSession`, `revokeSession`, `getUserBySessionToken`) in `apps/api/src/modules/auth/auth.service.ts` (depends on T005, T007, T009, T011, T012)
- [x] T014 Implement `authenticate` guard (read cookie → resolve+validate session → set `request.user`; 401 on missing/expired) in `apps/api/src/modules/auth/auth.guard.ts` (depends on T009, T013)
- [x] T015 Create auth routes container + error-to-HTTP mapping and mount it in `apps/api/src/app.ts` via `apps/api/src/modules/auth/auth.routes.ts` (depends on T004)
- [x] T016 [P] Web: add router with public (login/signup) vs protected (app) layout in `apps/web/src/routes.tsx` and update `apps/web/src/main.tsx`
- [x] T017 [P] Web: auth API client (`signup`/`login`/`logout`/`me`, all with `credentials: 'include'`) in `apps/web/src/features/auth/auth.api.ts`
- [x] T018 [P] Web: `useAuth` hooks (`useMe`, `useSignup`, `useLogin`, `useLogout`) via TanStack Query in `apps/web/src/features/auth/useAuth.ts`

**Checkpoint**: Foundation ready — user stories can now proceed.

---

## Phase 3: User Story 1 - Sign up (Priority: P1) 🎯 MVP

**Goal**: A new learner creates an account with email + password and is signed in.

**Independent Test**: POST a new email/valid password → 201 + session cookie; `/auth/me` returns the user; duplicate email → 409; bad input → 400.

### Tests (write first, must fail)

- [x] T019 [P] [US1] Contract test for `POST /auth/signup` (201 + Set-Cookie, 400 validation, 409 duplicate) in `apps/api/src/modules/auth/signup.contract.test.ts`
- [x] T020 [P] [US1] Integration test (signup → session row created → `/auth/me` works) against real Postgres in `apps/api/src/modules/auth/signup.integration.test.ts`

### Implementation

- [x] T021 [US1] Implement `createAccount` (normalize email, enforce uniqueness → `EmailInUseError`, hash password, persist `User`) in `apps/api/src/modules/auth/auth.service.ts`
- [x] T022 [US1] Implement `POST /auth/signup` route (validate `credentialsSchema`, create account, issue session, set cookie, return 201 `authResponseSchema`; apply strict rate limit) in `apps/api/src/modules/auth/auth.routes.ts`
- [x] T023 [US1] Map `EmailInUseError` → 409 and validation failures → 400 with `errorSchema` body
- [x] T024 [P] [US1] Web `SignupPage` (accessible labeled form, `useSignup`, inline error + loading state) in `apps/web/src/features/auth/SignupPage.tsx`
- [x] T025 [P] [US1] Web component test for `SignupPage` in `apps/web/src/features/auth/SignupPage.test.tsx`
- [x] T026 [US1] Add structured logging for signup success/failure (no password, no PII beyond account id) in the signup route

**Checkpoint**: Sign-up is fully functional and independently testable.

---

## Phase 4: User Story 2 - Log in (Priority: P1)

**Goal**: A returning learner signs in with correct credentials; wrong credentials are rejected without revealing whether the email exists.

**Independent Test**: Correct credentials → 200 + cookie; wrong password and unknown email → identical 401.

### Tests (write first, must fail)

- [x] T027 [P] [US2] Contract test for `POST /auth/login` (200 + Set-Cookie, 400, 401 identical for unknown-email vs wrong-password) in `apps/api/src/modules/auth/login.contract.test.ts`
- [x] T028 [P] [US2] Integration test (login happy path + wrong password) in `apps/api/src/modules/auth/login.integration.test.ts`

### Implementation

- [x] T029 [US2] Implement `verifyCredentials` (lookup by normalized email, argon2 verify, uniform failure regardless of which part is wrong) in `apps/api/src/modules/auth/auth.service.ts`
- [x] T030 [US2] Implement `POST /auth/login` route (issue session, set cookie, 200; generic `InvalidCredentialsError` → 401; strict rate limit) in `apps/api/src/modules/auth/auth.routes.ts`
- [x] T031 [P] [US2] Web `LoginPage` (accessible form, `useLogin`, generic error + loading state) in `apps/web/src/features/auth/LoginPage.tsx`
- [x] T032 [P] [US2] Web component test for `LoginPage` in `apps/web/src/features/auth/LoginPage.test.tsx`
- [x] T033 [US2] Add structured logging for login success/failure without enabling enumeration (no "email not found" distinction)

**Checkpoint**: Sign-up + login both work independently.

---

## Phase 5: User Story 3 - Stay logged in across visits and devices (Priority: P2)

**Goal**: Sessions persist across visits, survive on multiple devices independently, and expire after their lifetime.

**Independent Test**: Session works across repeated requests; a second login yields a second independent session; an expired session is rejected.

### Tests (write first, must fail)

- [ ] T034 [P] [US3] Integration test (session persists across requests; two logins → two independent sessions; expired session → 401) in `apps/api/src/modules/auth/session.integration.test.ts`

### Implementation

- [ ] T035 [US3] Add sliding refresh (update `lastUsedAt`, extend `expiresAt`) on authenticated use in `apps/api/src/modules/auth/auth.guard.ts`
- [ ] T036 [US3] Ensure session cookie `Max-Age` mirrors the 30-day expiry on issue in `apps/api/src/modules/auth/session.ts`
- [ ] T037 [US3] Web: restore session on app load via `useMe` and redirect signed-out users to login in `apps/web/src/routes.tsx`

**Checkpoint**: Persistent, multi-device, expiring sessions verified.

---

## Phase 6: User Story 4 - Log out (Priority: P2)

**Goal**: A learner ends the current device's session without affecting other devices.

**Independent Test**: Logout on device A → A is signed out (cookie cleared, `/auth/me` 401); device B remains signed in; logout is idempotent (204 even with no session).

### Tests (write first, must fail)

- [ ] T038 [P] [US4] Contract test for `POST /auth/logout` (204, clears cookie, idempotent) in `apps/api/src/modules/auth/logout.contract.test.ts`
- [ ] T039 [P] [US4] Integration test (logout device A revokes only A's session; B still valid) in `apps/api/src/modules/auth/logout.integration.test.ts`

### Implementation

- [ ] T040 [US4] Implement `revokeSession` (delete the current session row only) in `apps/api/src/modules/auth/auth.service.ts`
- [ ] T041 [US4] Implement `POST /auth/logout` route (resolve session, revoke, clear cookie, 204; idempotent) in `apps/api/src/modules/auth/auth.routes.ts`
- [ ] T042 [P] [US4] Web logout control + `useLogout` (clears TanStack Query cache, redirects to login) in the app shell header `apps/web/src/features/auth/`

**Checkpoint**: Per-device logout works.

---

## Phase 7: User Story 5 - See who I am (Priority: P3)

**Goal**: A signed-in learner can fetch their identity; signed-out returns 401.

**Independent Test**: With a valid session, `GET /auth/me` → 200 user; without one → 401.

### Tests (write first, must fail)

- [ ] T043 [P] [US5] Contract test for `GET /auth/me` (200 authed, 401 unauthed) in `apps/api/src/modules/auth/me.contract.test.ts`

### Implementation

- [ ] T044 [US5] Implement `GET /auth/me` route using the `authenticate` guard, returning `authResponseSchema` in `apps/api/src/modules/auth/auth.routes.ts`
- [ ] T045 [US5] Web: display the signed-in identity in the app shell using `useMe` in `apps/web/src/features/auth/`

**Checkpoint**: All five stories independently functional.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [ ] T046 [P] Benchmark argon2id params (target hash ~50–75ms) and `/auth/me` (p95 ≤ 50ms); record results under `specs/001-user-auth/` per the constitution's performance rule
- [ ] T047 [P] Accessibility pass on login + signup forms (labels, keyboard nav, focus management, contrast) to meet WCAG 2.1 AA
- [ ] T048 Security review (httpOnly/Secure/SameSite cookie, no password/secret in logs, rate limits on login+signup, no account enumeration) — requires a second reviewer per the constitution
- [ ] T049 [P] Implement expired-session cleanup (periodic deletion of rows where `expiresAt < now`) in `apps/api/src/modules/auth/session.ts`
- [ ] T050 Verify auth module coverage ≥ 80% line / ≥ 70% branch (`pnpm --filter @lexibox/api test -- --coverage`); fill gaps
- [ ] T051 Run `specs/001-user-auth/quickstart.md` end-to-end and confirm every check passes
- [ ] T052 [P] Update `README.md` / `CLAUDE.md` notes for auth endpoints and required env (`AUTH_SECRET`)

---

## Dependencies & Execution Order

- **Setup (Phase 1)** → no deps; do first.
- **Foundational (Phase 2)** → depends on Setup; **blocks all stories**. Within it: T005 (DB) and T006 (DTOs) unblock T013; T013 unblocks T014/T015; web T016–T018 are independent of the backend chain.
- **User Stories (Phase 3–7)** → all depend on Foundational. US1 and US2 are both P1; US1 is the MVP. US3/US4/US5 build on the sessions issued by US1/US2 but are independently testable.
- **Polish (Phase 8)** → after the desired stories are complete.

### Within each story

- Tests written first and failing → service method → route → web UI → logging.

### Parallel opportunities

- Setup: T001 ∥ T002.
- Foundational: T006 ∥ T007 ∥ T009 ∥ T011 ∥ T012 (different files); web T016 ∥ T017 ∥ T018.
- Each story's `[P]` test tasks run together; web page tasks run parallel to backend route tasks.

---

## Parallel Example: User Story 1

```text
# Tests first (parallel):
T019 Contract test POST /auth/signup
T020 Integration test signup → /auth/me

# Then implementation; web in parallel with backend:
T021/T022/T023 (backend signup)   ∥   T024/T025 (SignupPage + test)
```

---

## Implementation Strategy

### MVP (User Story 1)

1. Phase 1 Setup → 2. Phase 2 Foundational → 3. Phase 3 US1 (sign up) → **validate** → demoable: a learner can create an account and is signed in.

### Incremental delivery

US1 (sign up) → US2 (login) → US3 (persistent/multi-device sessions) → US4 (logout) → US5 (who-am-I) → Polish. Each adds value without breaking the previous.

---

## Notes

- `[P]` = different files, no incomplete-task dependency.
- Tests must fail before implementing (constitution: tests authored with implementation).
- Auth touches security — T048 requires a second reviewer before merge.
- Commit after each task or logical group; the feature branch is `001-user-auth`.
