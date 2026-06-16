import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { prisma } from "../../prisma.js";
import { buildTestApp, extractSessionCookie, resetDatabase } from "../../test/helpers.js";

describe("Sign up journey (integration)", () => {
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

  it("persists a session and authenticates /auth/me", async () => {
    const signup = await app.inject({
      method: "POST",
      url: "/auth/signup",
      payload: { email: "sam@example.com", password: "correct horse" },
    });
    expect(signup.statusCode).toBe(201);

    const userId = signup.json().user.id;
    const sessions = await prisma.session.findMany({ where: { userId } });
    expect(sessions).toHaveLength(1);
    // The raw token must never be what we store.
    expect(sessions[0]?.tokenHash).toMatch(/^[0-9a-f]{64}$/);

    const cookie = extractSessionCookie(signup.headers["set-cookie"]);
    const me = await app.inject({
      method: "GET",
      url: "/auth/me",
      headers: { cookie: cookie ?? "" },
    });
    expect(me.statusCode).toBe(200);
    expect(me.json().user.email).toBe("sam@example.com");
  });

  it("stores the password only as an argon2 hash, never in plaintext", async () => {
    await app.inject({
      method: "POST",
      url: "/auth/signup",
      payload: { email: "sam@example.com", password: "correct horse" },
    });

    const user = await prisma.user.findUnique({ where: { email: "sam@example.com" } });
    expect(user?.passwordHash.startsWith("$argon2id$")).toBe(true);
    expect(user?.passwordHash).not.toContain("correct horse");
  });

  it("rejects /auth/me without a session (401)", async () => {
    const me = await app.inject({ method: "GET", url: "/auth/me" });
    expect(me.statusCode).toBe(401);
    expect(me.json().error.code).toBe("UNAUTHORIZED");
  });
});
