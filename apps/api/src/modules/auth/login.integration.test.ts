import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { prisma } from "../../prisma.js";
import { buildTestApp, extractSessionCookie, resetDatabase } from "../../test/helpers.js";

const CREDENTIALS = { email: "sam@example.com", password: "correct horse" };

describe("Login journey (integration)", () => {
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
    await app.inject({ method: "POST", url: "/auth/signup", payload: CREDENTIALS });
  });

  it("issues a working session that authenticates /auth/me", async () => {
    const login = await app.inject({ method: "POST", url: "/auth/login", payload: CREDENTIALS });
    expect(login.statusCode).toBe(200);

    const cookie = extractSessionCookie(login.headers["set-cookie"]);
    const me = await app.inject({
      method: "GET",
      url: "/auth/me",
      headers: { cookie: cookie ?? "" },
    });
    expect(me.statusCode).toBe(200);
    expect(me.json().user.email).toBe("sam@example.com");
  });

  it("creates an additional independent session on each login (multi-device)", async () => {
    const user = await prisma.user.findUniqueOrThrow({ where: { email: CREDENTIALS.email } });

    await app.inject({ method: "POST", url: "/auth/login", payload: CREDENTIALS });
    await app.inject({ method: "POST", url: "/auth/login", payload: CREDENTIALS });

    // One session from the signup in beforeEach + two from the logins above.
    const sessions = await prisma.session.findMany({ where: { userId: user.id } });
    expect(sessions).toHaveLength(3);
  });

  it("does not issue a session on a failed login", async () => {
    const user = await prisma.user.findUniqueOrThrow({ where: { email: CREDENTIALS.email } });
    const before = await prisma.session.count({ where: { userId: user.id } });

    const res = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { email: CREDENTIALS.email, password: "wrong password" },
    });
    expect(res.statusCode).toBe(401);

    const after = await prisma.session.count({ where: { userId: user.id } });
    expect(after).toBe(before);
  });
});
