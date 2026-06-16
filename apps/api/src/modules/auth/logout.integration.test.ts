import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { prisma } from "../../prisma.js";
import { buildTestApp, extractSessionCookie, resetDatabase } from "../../test/helpers.js";

const CREDENTIALS = { email: "sam@example.com", password: "correct horse" };

describe("Logout journey (integration)", () => {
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

  it("logging out one device leaves other devices signed in", async () => {
    await app.inject({ method: "POST", url: "/auth/signup", payload: CREDENTIALS });

    const loginA = await app.inject({ method: "POST", url: "/auth/login", payload: CREDENTIALS });
    const loginB = await app.inject({ method: "POST", url: "/auth/login", payload: CREDENTIALS });
    const cookieA = extractSessionCookie(loginA.headers["set-cookie"]) ?? "";
    const cookieB = extractSessionCookie(loginB.headers["set-cookie"]) ?? "";

    const user = await prisma.user.findUniqueOrThrow({ where: { email: CREDENTIALS.email } });
    expect(await prisma.session.count({ where: { userId: user.id } })).toBe(3); // signup + 2 logins

    const logout = await app.inject({
      method: "POST",
      url: "/auth/logout",
      headers: { cookie: cookieA },
    });
    expect(logout.statusCode).toBe(204);

    // Device A is signed out; device B remains valid.
    const meA = await app.inject({ method: "GET", url: "/auth/me", headers: { cookie: cookieA } });
    const meB = await app.inject({ method: "GET", url: "/auth/me", headers: { cookie: cookieB } });
    expect(meA.statusCode).toBe(401);
    expect(meB.statusCode).toBe(200);

    // Only device A's session row was removed.
    expect(await prisma.session.count({ where: { userId: user.id } })).toBe(2);
  });
});
