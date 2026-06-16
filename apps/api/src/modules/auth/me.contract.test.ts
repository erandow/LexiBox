import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildTestApp, extractSessionCookie, resetDatabase } from "../../test/helpers.js";

const CREDENTIALS = { email: "sam@example.com", password: "correct horse" };

describe("GET /auth/me (contract)", () => {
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

  it("returns the authenticated user (200) without exposing the password hash", async () => {
    const signup = await app.inject({ method: "POST", url: "/auth/signup", payload: CREDENTIALS });
    const cookie = extractSessionCookie(signup.headers["set-cookie"]) ?? "";

    const res = await app.inject({ method: "GET", url: "/auth/me", headers: { cookie } });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.user.email).toBe("sam@example.com");
    expect(body.user.id).toEqual(expect.any(String));
    expect(body.user).not.toHaveProperty("passwordHash");
  });

  it("returns 401 with a generic error when not authenticated", async () => {
    const res = await app.inject({ method: "GET", url: "/auth/me" });

    expect(res.statusCode).toBe(401);
    expect(res.json().error.code).toBe("UNAUTHORIZED");
  });

  it("returns 401 for a malformed/unknown session cookie", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/auth/me",
      headers: { cookie: "lexibox_session=not-a-real-token" },
    });

    expect(res.statusCode).toBe(401);
  });
});
