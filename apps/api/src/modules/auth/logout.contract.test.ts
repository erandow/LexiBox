import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildTestApp, extractSessionCookie, resetDatabase } from "../../test/helpers.js";

const CREDENTIALS = { email: "sam@example.com", password: "correct horse" };

describe("POST /auth/logout (contract)", () => {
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

  it("ends the session and clears the cookie (204)", async () => {
    const signup = await app.inject({ method: "POST", url: "/auth/signup", payload: CREDENTIALS });
    const cookie = extractSessionCookie(signup.headers["set-cookie"]) ?? "";

    const res = await app.inject({ method: "POST", url: "/auth/logout", headers: { cookie } });

    expect(res.statusCode).toBe(204);
    const setCookie = res.headers["set-cookie"];
    const header = Array.isArray(setCookie) ? setCookie.join(";") : (setCookie ?? "");
    expect(header).toMatch(/lexibox_session=;/);

    const me = await app.inject({ method: "GET", url: "/auth/me", headers: { cookie } });
    expect(me.statusCode).toBe(401);
  });

  it("is idempotent when there is no session (204)", async () => {
    const res = await app.inject({ method: "POST", url: "/auth/logout" });
    expect(res.statusCode).toBe(204);
  });
});
