import { createHash, randomBytes } from "node:crypto";
import type { FastifyReply } from "fastify";
import { AUTH_COOKIE_NAME } from "@lexibox/shared";

/** Sliding session lifetime: 30 days (SC-002). */
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

/** Generate a 256-bit opaque session token (base64url). Sent to the client, never stored. */
export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

/** SHA-256 of the token (hex). This is what we persist, so a DB leak yields no usable tokens. */
export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Expiry for a session issued/refreshed at `from`. */
export function sessionExpiry(from: Date): Date {
  return new Date(from.getTime() + SESSION_TTL_MS);
}

export interface CookieSecurity {
  /** Send the Secure attribute (true in production / HTTPS). */
  secure: boolean;
}

function cookieOptions(security: CookieSecurity) {
  return {
    httpOnly: true,
    secure: security.secure,
    sameSite: "lax",
    path: "/",
  } as const;
}

export function setSessionCookie(
  reply: FastifyReply,
  token: string,
  security: CookieSecurity,
): void {
  reply.setCookie(AUTH_COOKIE_NAME, token, {
    ...cookieOptions(security),
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export function clearSessionCookie(reply: FastifyReply, security: CookieSecurity): void {
  reply.clearCookie(AUTH_COOKIE_NAME, cookieOptions(security));
}
