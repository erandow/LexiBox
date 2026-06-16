import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { prisma } from "../../prisma.js";
import { buildTestApp, extractSessionCookie, resetDatabase } from "../../test/helpers.js";
import { createAuthService } from "./auth.service.js";
import { SESSION_TTL_MS } from "./session.js";

const CREDENTIALS = { email: "sam@example.com", password: "correct horse" };
const DAY_MS = 24 * 60 * 60 * 1000;

describe("Session lifecycle (integration)", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildTestApp();
    await app.ready();
  });
  afterAll(async () => {
    await app.close();
  });
  beforeEach(async () => {
    await resetDatabase();
  });

  async function signUp() {
    const res = await app.inject({ method: "POST", url: "/auth/signup", payload: CREDENTIALS });
    const cookie = extractSessionCookie(res.headers["set-cookie"]) ?? "";
    const userId = res.json().user.id as string;
    return { cookie, userId };
  }

  it("keeps the session valid across repeated requests", async () => {
    const { cookie } = await signUp();

    for (let i = 0; i < 3; i++) {
      const me = await app.inject({ method: "GET", url: "/auth/me", headers: { cookie } });
      expect(me.statusCode).toBe(200);
    }
  });

  it("rejects an expired session and cleans it up", async () => {
    const { cookie, userId } = await signUp();
    await prisma.session.updateMany({
      where: { userId },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    const me = await app.inject({ method: "GET", url: "/auth/me", headers: { cookie } });
    expect(me.statusCode).toBe(401);
    expect(await prisma.session.count({ where: { userId } })).toBe(0);
  });

  it("slides the expiry forward when the session is stale", async () => {
    const { cookie, userId } = await signUp();
    // Simulate a session last touched ~2 days ago (well past the 1-day refresh interval).
    const staleExpiry = new Date(Date.now() + SESSION_TTL_MS - 2 * DAY_MS);
    await prisma.session.updateMany({ where: { userId }, data: { expiresAt: staleExpiry } });

    const me = await app.inject({ method: "GET", url: "/auth/me", headers: { cookie } });
    expect(me.statusCode).toBe(200);

    const session = await prisma.session.findFirstOrThrow({ where: { userId } });
    expect(session.expiresAt.getTime()).toBeGreaterThan(staleExpiry.getTime());
  });

  it("does not slide a freshly issued session", async () => {
    const { cookie, userId } = await signUp();
    const before = await prisma.session.findFirstOrThrow({ where: { userId } });

    await app.inject({ method: "GET", url: "/auth/me", headers: { cookie } });

    const after = await prisma.session.findFirstOrThrow({ where: { userId } });
    expect(after.expiresAt.getTime()).toBe(before.expiresAt.getTime());
  });

  it("sweeps only expired sessions", async () => {
    const { userId } = await signUp(); // one live session
    await prisma.session.create({
      data: {
        userId,
        tokenHash: "expired-hash",
        expiresAt: new Date(Date.now() - 1000),
      },
    });

    const removed = await createAuthService(prisma).deleteExpiredSessions();

    expect(removed).toBe(1);
    const remaining = await prisma.session.findMany({ where: { userId } });
    expect(remaining).toHaveLength(1);
    expect(remaining[0]?.tokenHash).not.toBe("expired-hash");
  });
});
