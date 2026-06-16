# Quickstart: User Accounts & Authentication

How to run and verify the auth feature locally once implemented.

## Prerequisites

```bash
pnpm install
cp .env.example .env          # AUTH_SECRET is set; MERRIAM_WEBSTER_API_KEY not needed for auth
pnpm db:up                    # start Postgres (host port 5434)
pnpm db:migrate               # applies the add_session migration
```

## Run

```bash
pnpm dev                      # api on :3000, web on :5173
```

## Verify the API (curl, cookie jar)

```bash
JAR=$(mktemp)

# 1. Sign up -> 201 + Set-Cookie
curl -i -c "$JAR" -X POST http://localhost:3000/auth/signup \
  -H 'Content-Type: application/json' \
  -d '{"email":"sam@example.com","password":"correct horse"}'

# 2. Who am I -> 200 with the user
curl -s -b "$JAR" http://localhost:3000/auth/me

# 3. Duplicate signup -> 409 EMAIL_IN_USE
curl -s -X POST http://localhost:3000/auth/signup \
  -H 'Content-Type: application/json' \
  -d '{"email":"SAM@example.com","password":"correct horse"}'

# 4. Wrong password -> 401 INVALID_CREDENTIALS (same as unknown email).
#    Use a valid-length (>=8) password so it reaches the credential check rather
#    than tripping 400 validation first.
curl -s -X POST http://localhost:3000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"sam@example.com","password":"wrong password"}'

# 5. Logout -> 204, cookie cleared
curl -i -b "$JAR" -c "$JAR" -X POST http://localhost:3000/auth/logout

# 6. me after logout -> 401
curl -s -b "$JAR" http://localhost:3000/auth/me
```

## Verify in the browser (PWA)

1. Open http://localhost:5173 → redirected to the login page when signed out.
2. Sign up; land in the (empty) app, signed in.
3. Reload the tab → still signed in (session cookie persists).
4. Open a second browser/profile, log in → both stay signed in independently.
5. Log out in one → that one returns to login; the other remains signed in.

## Acceptance checks (map to spec)

- Multi-device independence (SC-003): steps 4–5 above.
- No enumeration (SC-007): step 4 response is byte-identical to an unknown-email login.
- Password safety (SC-004): inspect the `User` row — `passwordHash` is an argon2id string,
  and grep server logs to confirm no plaintext password appears.

## Tests

```bash
pnpm --filter @lexibox/api test     # unit + contract + integration (needs Postgres up)
pnpm --filter @lexibox/web test     # auth UI component tests
pnpm test                            # everything
```
