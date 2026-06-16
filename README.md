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

## Project conventions

Development follows the LexiBox Constitution (`.specify/memory/constitution.md`):
testing is non-negotiable, performance budgets are declared per feature, and
non-trivial features flow through the Speckit pipeline
(`/speckit.specify` → `/speckit.plan` → `/speckit.tasks`).
