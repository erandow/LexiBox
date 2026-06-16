# Phase 1 Data Model: User Accounts & Authentication

Two entities. `User` already exists in `apps/api/prisma/schema.prisma`; `Session` is new
and requires a migration.

## User (existing — reused)

| Field          | Type          | Notes                                                                   |
| -------------- | ------------- | ----------------------------------------------------------------------- |
| `id`           | string (cuid) | PK                                                                      |
| `email`        | string        | **Unique**, stored normalized (trimmed + lowercased) — the login handle |
| `passwordHash` | string        | argon2id encoded hash; never returned, never logged                     |
| `createdAt`    | datetime      | account creation                                                        |

Relationships: `User 1—* Session`, `User 1—* Card` (existing).

**Validation rules** (enforced before persistence):

- `email` must be a well-formed address (`credentialsSchema`), normalized lowercase.
- `password` (plaintext, never stored) must be 8–128 chars (`credentialsSchema`) before hashing.
- `email` uniqueness enforced by DB constraint; duplicate → `EmailInUse` (HTTP 409).

## Session (new)

Represents one authenticated sign-in on one device. Multiple rows per user allowed.

| Field        | Type          | Notes                                                                    |
| ------------ | ------------- | ------------------------------------------------------------------------ |
| `id`         | string (cuid) | PK                                                                       |
| `userId`     | string        | FK → `User.id`, `onDelete: Cascade`                                      |
| `tokenHash`  | string        | **Unique**. SHA-256 of the opaque session token. Raw token never stored. |
| `createdAt`  | datetime      | issue time                                                               |
| `expiresAt`  | datetime      | sliding 30-day expiry; cookie `Max-Age` mirrors this                     |
| `lastUsedAt` | datetime      | updated on authenticated use (drives sliding refresh)                    |
| `userAgent`  | string?       | optional, for "your devices" UX later; nullable                          |

Indexes: unique on `tokenHash` (lookup path); index on `userId` (list/revoke a user's sessions);
index on `expiresAt` (cleanup of expired sessions).

**State transitions**:

- _Created_ on successful signup or login.
- _Refreshed_ (`expiresAt`/`lastUsedAt` slid forward) on each authenticated request.
- _Revoked_ (row deleted) on logout of that device.
- _Expired_ when `expiresAt < now`; treated as no session and eligible for cleanup.

### Prisma model to add

```prisma
model Session {
  id         String   @id @default(cuid())
  userId     String
  tokenHash  String   @unique
  userAgent  String?
  createdAt  DateTime @default(now())
  lastUsedAt DateTime @default(now())
  expiresAt  DateTime

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([expiresAt])
}
```

Add the back-relation `sessions Session[]` to the existing `User` model. Generate a
migration named `add_session`.

## Mapping to functional requirements

| Requirement                                                                | Supported by                                                         |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| FR-001/002/003 account creation, unique case-insensitive email, validation | `User` + `credentialsSchema` + normalization                         |
| FR-004/005 non-recoverable, never-exposed password                         | `User.passwordHash` (argon2id), serialization excludes it            |
| FR-006/007 login + generic failure                                         | `verifyCredentials` over `User`, uniform error                       |
| FR-008/009/010 persistent, multi-device, expiring sessions                 | `Session` (one row per device, `expiresAt`)                          |
| FR-011 per-device logout                                                   | delete the current `Session` row only                                |
| FR-012 who-am-I                                                            | resolve `Session` → `User`, return `userSchema`                      |
| FR-013 per-account data isolation                                          | `authenticate` guard sets `request.user`; queries scoped by `userId` |
| FR-014 throttling                                                          | rate limiter (no schema needed)                                      |
