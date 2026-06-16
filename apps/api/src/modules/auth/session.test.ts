import { describe, expect, it, vi } from "vitest";
import type { FastifyReply } from "fastify";
import { AUTH_COOKIE_NAME } from "@lexibox/shared";
import {
  clearSessionCookie,
  generateSessionToken,
  hashSessionToken,
  SESSION_TTL_MS,
  sessionExpiry,
  setSessionCookie,
} from "./session.js";

describe("session tokens", () => {
  it("generates distinct, non-trivial tokens", () => {
    const a = generateSessionToken();
    const b = generateSessionToken();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(32);
  });

  it("hashes tokens deterministically and irreversibly", () => {
    const token = generateSessionToken();
    expect(hashSessionToken(token)).toBe(hashSessionToken(token));
    expect(hashSessionToken(token)).not.toBe(token);
    expect(hashSessionToken(token)).toMatch(/^[0-9a-f]{64}$/);
  });

  it("computes a 30-day expiry", () => {
    const from = new Date("2026-06-16T00:00:00.000Z");
    expect(sessionExpiry(from).getTime() - from.getTime()).toBe(SESSION_TTL_MS);
  });
});

describe("session cookie", () => {
  function fakeReply() {
    return {
      setCookie: vi.fn().mockReturnThis(),
      clearCookie: vi.fn().mockReturnThis(),
    } as unknown as FastifyReply;
  }

  it("sets an httpOnly, SameSite=Lax cookie with the token", () => {
    const reply = fakeReply();
    setSessionCookie(reply, "the-token", { secure: true });

    expect(reply.setCookie).toHaveBeenCalledWith(
      AUTH_COOKIE_NAME,
      "the-token",
      expect.objectContaining({ httpOnly: true, secure: true, sameSite: "lax", path: "/" }),
    );
  });

  it("honors the secure flag for local development", () => {
    const reply = fakeReply();
    setSessionCookie(reply, "the-token", { secure: false });

    expect(reply.setCookie).toHaveBeenCalledWith(
      AUTH_COOKIE_NAME,
      "the-token",
      expect.objectContaining({ secure: false }),
    );
  });

  it("clears the session cookie on logout", () => {
    const reply = fakeReply();
    clearSessionCookie(reply, { secure: true });

    expect(reply.clearCookie).toHaveBeenCalledWith(
      AUTH_COOKIE_NAME,
      expect.objectContaining({ httpOnly: true, path: "/" }),
    );
  });
});
