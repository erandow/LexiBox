# Auth Review: Accessibility & Security

Self-review for feature `001-user-auth`. **Note:** the constitution requires that auth /
security code get a **second human reviewer**. This document is the author's self-review and
does **not** satisfy that gate — T048 remains pending human sign-off before merge to `main`.

## Accessibility (T047) — WCAG 2.1 AA

Reviewed: `SignupPage.tsx`, `LoginPage.tsx`, `HomePage.tsx`.

| Check              | Status | Notes                                                                           |
| ------------------ | ------ | ------------------------------------------------------------------------------- |
| Labeled inputs     | ✅     | Every input has a `<label htmlFor>` bound to its `id`.                          |
| Keyboard operable  | ✅     | Native `<form>`/`<input>`/`<button>`; submit on Enter; no custom widgets.       |
| Visible focus      | ✅     | `focus:ring-2 focus:ring-sky-*` on inputs and buttons.                          |
| Error announcement | ✅     | Errors use `role="alert"`; password input sets `aria-describedby` to the error. |
| Autocomplete hints | ✅     | `email`, `new-password` (signup), `current-password` (login).                   |
| Color contrast     | ✅     | slate-100 on slate-900 and sky-500 button exceed 4.5:1 for text.                |
| Loading state      | ✅     | Buttons disable + relabel ("Creating account…", "Signing in…", "Signing out…"). |

Follow-ups (not blocking): consider moving focus to the error on failure, and an automated
axe check in CI when more UI lands.

## Security (T048) — pending human reviewer

| Control                                                | Status      | Where                                                                                 |
| ------------------------------------------------------ | ----------- | ------------------------------------------------------------------------------------- |
| Passwords hashed (argon2id), never reversible          | ✅          | `password.ts`                                                                         |
| Password never logged or returned                      | ✅          | `toUserDto` omits it; logs use only `userId`; verified by tests                       |
| Session token random (256-bit), stored only as SHA-256 | ✅          | `session.ts`, `auth.service.ts`                                                       |
| Cookie httpOnly + SameSite=Lax + Secure (prod)         | ✅          | `session.ts` (`secure` from `NODE_ENV`)                                               |
| No account enumeration (uniform 401 + timing)          | ✅          | `verifyCredentials` hashes even on unknown email; contract test asserts identical 401 |
| Brute-force throttling                                 | ✅          | `@fastify/rate-limit` on signup/login (10/min)                                        |
| Input validation at boundary                           | ✅          | zod schemas via `fastify-type-provider-zod`                                           |
| Per-device revocation on logout                        | ✅          | deletes only the current session row                                                  |
| Expired sessions rejected + swept                      | ✅          | guard rejects; hourly sweeper                                                         |
| No secrets in repo                                     | ✅          | `.env` gitignored; `AUTH_SECRET` via env                                              |
| CSRF posture                                           | ✅ (scoped) | SameSite=Lax + JSON-only endpoints; revisit if cross-site embedding is needed         |

**Open considerations for the human reviewer**

- `AUTH_SECRET` is defined but not yet used (opaque sessions don't need signing). Keep for
  future signed-cookie/JWT use, or drop — reviewer's call.
- Rate limit is IP-based; consider account-aware limits if abuse appears (noted in research.md).
- Production must run over HTTPS so the `Secure` cookie attribute takes effect.
