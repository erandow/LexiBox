import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../app.js";
import { loadConfig } from "../../config.js";
import { prisma } from "../../prisma.js";
import { extractSessionCookie, resetDatabase } from "../../test/helpers.js";
import ephemeral from "./__fixtures__/found-ephemeral.json";
import { createDictionaryService } from "./dictionary.service.js";
import type { MwClient } from "./mw-client.js";

const CREDENTIALS = { email: "sam@example.com", password: "correct horse" };

/** Mock provider that returns fixtures by word; everything else is "not found". */
function fakeClient(map: Record<string, unknown>): MwClient {
  return { fetchRaw: (word) => Promise.resolve(map[word] ?? []) };
}

describe("GET /dictionary/search (contract)", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    const service = createDictionaryService(prisma, fakeClient({ ephemeral }));
    app = await buildApp({
      config: loadConfig({ ...process.env, NODE_ENV: "test" }),
      dictionaryService: service,
    });
    await app.ready();
  });
  afterAll(async () => {
    await app.close();
  });
  beforeEach(async () => {
    await resetDatabase();
  });

  async function signIn(): Promise<string> {
    const res = await app.inject({ method: "POST", url: "/auth/signup", payload: CREDENTIALS });
    return extractSessionCookie(res.headers["set-cookie"]) ?? "";
  }

  it("returns a normalized entry for a found word (200)", async () => {
    const cookie = await signIn();
    const res = await app.inject({
      method: "GET",
      url: "/dictionary/search?q=ephemeral",
      headers: { cookie },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.entries).toHaveLength(1);
    expect(body.entries[0].headword).toBe("ephemeral");
    expect(body.entries[0].senses[0].definition).toBe("lasting a very short time");
    expect(body.suggestions).toEqual([]);
  });

  it("normalizes the query (trailing space, casing) to the same entry", async () => {
    const cookie = await signIn();
    const res = await app.inject({
      method: "GET",
      url: "/dictionary/search?q=" + encodeURIComponent("  Ephemeral "),
      headers: { cookie },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().entries[0].headword).toBe("ephemeral");
  });

  it("rejects an empty query (400)", async () => {
    const cookie = await signIn();
    const res = await app.inject({
      method: "GET",
      url: "/dictionary/search?q=",
      headers: { cookie },
    });
    expect(res.statusCode).toBe(400);
  });

  it("requires authentication (401)", async () => {
    const res = await app.inject({ method: "GET", url: "/dictionary/search?q=ephemeral" });
    expect(res.statusCode).toBe(401);
    expect(res.json().error.code).toBe("UNAUTHORIZED");
  });
});
