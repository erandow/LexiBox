import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildTestApp, extractSessionCookie, resetDatabase } from "../../test/helpers.js";

const CREDENTIALS = { email: "sam@example.com", password: "correct horse" };

describe("POST /auth/login (contract)", () => {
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

  it("signs in with correct credentials and sets a session cookie (200)", async () => {
    const res = await app.inject({ method: "POST", url: "/auth/login", payload: CREDENTIALS });

    expect(res.statusCode).toBe(200);
    expect(res.json().user.email).toBe("sam@example.com");
    expect(extractSessionCookie(res.headers["set-cookie"])).toBeDefined();
  });

  it("matches the account case-insensitively", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { email: "SAM@example.com", password: "correct horse" },
    });

    expect(res.statusCode).toBe(200);
  });

  it("rejects a malformed body (400)", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { email: "not-an-email", password: "correct horse" },
    });

    expect(res.statusCode).toBe(400);
  });

  it("returns an identical 401 for wrong password and unknown email (no enumeration)", async () => {
    const wrongPassword = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { email: "sam@example.com", password: "wrong password" },
    });
    const unknownEmail = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { email: "nobody@example.com", password: "correct horse" },
    });

    expect(wrongPassword.statusCode).toBe(401);
    expect(unknownEmail.statusCode).toBe(401);
    expect(wrongPassword.json()).toEqual(unknownEmail.json());
    expect(wrongPassword.json().error.code).toBe("INVALID_CREDENTIALS");
  });
});
