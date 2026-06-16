import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildTestApp, extractSessionCookie, resetDatabase } from "../../test/helpers.js";

describe("POST /auth/signup (contract)", () => {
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

  it("creates an account and sets a session cookie (201)", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/auth/signup",
      payload: { email: "sam@example.com", password: "correct horse" },
    });

    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.user.email).toBe("sam@example.com");
    expect(body.user).not.toHaveProperty("passwordHash");
    expect(extractSessionCookie(res.headers["set-cookie"])).toBeDefined();
  });

  it("rejects a malformed email (400)", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/auth/signup",
      payload: { email: "not-an-email", password: "correct horse" },
    });

    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects a too-short password (400)", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/auth/signup",
      payload: { email: "sam@example.com", password: "short" },
    });

    expect(res.statusCode).toBe(400);
  });

  it("rejects a duplicate email case-insensitively (409)", async () => {
    await app.inject({
      method: "POST",
      url: "/auth/signup",
      payload: { email: "sam@example.com", password: "correct horse" },
    });
    const res = await app.inject({
      method: "POST",
      url: "/auth/signup",
      payload: { email: "SAM@example.com", password: "correct horse" },
    });

    expect(res.statusCode).toBe(409);
    expect(res.json().error.code).toBe("EMAIL_IN_USE");
  });
});
