import type { FastifyReply, FastifyRequest } from "fastify";
import { AUTH_COOKIE_NAME } from "@lexibox/shared";
import type { User } from "@prisma/client";
import { UnauthorizedError } from "./auth.errors.js";
import type { AuthService } from "./auth.service.js";
import { setSessionCookie, shouldRefreshSession } from "./session.js";
import type { CookieSecurity } from "./session.js";

/**
 * Build a preHandler that authenticates a request from the session cookie and
 * attaches `request.user`. Throws `UnauthorizedError` (→ 401) when there is no
 * valid, unexpired session. On active use it slides the session forward (server
 * expiry + cookie Max-Age) at most once per refresh interval, so daily users stay
 * signed in indefinitely. This is the reusable guard future features depend on.
 */
export function createAuthenticate(authService: AuthService, cookieSecurity: CookieSecurity) {
  return async function authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const token = request.cookies[AUTH_COOKIE_NAME];
    if (!token) throw new UnauthorizedError();

    const resolved = await authService.getUserBySessionToken(token);
    if (!resolved) throw new UnauthorizedError();

    if (shouldRefreshSession(resolved.expiresAt, new Date())) {
      await authService.touchSession(resolved.sessionId);
      setSessionCookie(reply, token, cookieSecurity);
    }

    request.user = resolved.user;
  };
}

/** Return the authenticated user or throw — use inside guarded handlers for a typed user. */
export function requireUser(request: FastifyRequest): User {
  if (!request.user) throw new UnauthorizedError();
  return request.user;
}
