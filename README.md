# LexiBox

Dictionary-backed vocabulary learning. Search a word, see a real Merriam-Webster
Learner's Dictionary entry with examples, save the ones you want to memorize, and
practice them daily with **FSRS** spaced repetition.

## Stack

- **apps/web** — React + Vite + TypeScript PWA (Tailwind, TanStack Query).
- **apps/api** — Fastify + TypeScript API (pino logging, Prisma).
- **packages/shared** — shared types, zod DTO schemas, and the FSRS wrapper.
- **PostgreSQL** via Docker, accessed with Prisma.

See the full design at the approved plan referenced in `CLAUDE.md`.

## Prerequisites

- Node ≥ 22, pnpm ≥ 10, Docker.

## Getting started

```bash
pnpm install
cp .env.example .env          # then fill in MERRIAM_WEBSTER_API_KEY + AUTH_SECRET
pnpm db:up                    # start Postgres
pnpm db:migrate               # apply Prisma schema
pnpm dev                      # run api + web together
```

- Web: http://localhost:5173
- API: http://localhost:3000 (health at `/health`, readiness at `/ready`)

## Scripts

| Command                       | What it does               |
| ----------------------------- | -------------------------- |
| `pnpm dev`                    | Run all apps in watch mode |
| `pnpm build`                  | Build all packages         |
| `pnpm lint` / `pnpm format`   | Lint / format the repo     |
| `pnpm typecheck`              | Type-check all packages    |
| `pnpm test`                   | Run all test suites        |
| `pnpm db:up` / `pnpm db:down` | Start / stop Postgres      |
| `pnpm db:migrate`             | Apply Prisma migrations    |

## Authentication

Email + password accounts (feature `001-user-auth`). Sessions are server-side opaque
tokens (stored hashed) delivered as an httpOnly, SameSite=Lax cookie; passwords are hashed
with argon2id. Set `AUTH_SECRET` in `.env` (already present for local dev).

| Method & path       | Purpose                                                        |
| ------------------- | -------------------------------------------------------------- |
| `POST /auth/signup` | Create an account, start a session (201)                       |
| `POST /auth/login`  | Sign in (200); generic 401 on bad credentials (no enumeration) |
| `POST /auth/logout` | End the current device's session (204, idempotent)             |
| `GET /auth/me`      | Return the signed-in account (200) or 401                      |

Sessions slide forward on use (30-day lifetime) and expired rows are swept hourly.
See `specs/001-user-auth/` for the spec, plan, contract, and benchmarks.

## Dictionary search

English word lookup (feature `002-dictionary-search`) backed by the Merriam-Webster Learner's
Dictionary. The API calls the provider server-side (the key never reaches the browser),
normalizes the markup-heavy payload, and caches results in `WordEntry` so repeat lookups are
instant and stay within provider quotas. Set `MERRIAM_WEBSTER_API_KEY` in `.env` (required in
production; without it, uncached lookups return a friendly "unavailable" error).

| Method & path                     | Purpose                                                                                                                                      |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /dictionary/search?q=<word>` | Search a word (requires a session). Returns `{ entries, suggestions }` — entries when found (one per part of speech), suggestions on a miss. |

See `specs/002-dictionary-search/` for the spec, plan, contract, and benchmarks.

## Project conventions

Development follows the LexiBox Constitution (`.specify/memory/constitution.md`):
testing is non-negotiable, performance budgets are declared per feature, and
non-trivial features flow through the Speckit pipeline
(`/speckit.specify` → `/speckit.plan` → `/speckit.tasks`).
