import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../app.js";
import { loadConfig } from "../../config.js";
import { prisma } from "../../prisma.js";
import { extractSessionCookie, resetDatabase } from "../../test/helpers.js";
import notFound from "./__fixtures__/not-found-recieve.json";
import { createDictionaryService } from "./dictionary.service.js";
import type { MwClient } from "./mw-client.js";

const CREDENTIALS = { email: "sam@example.com", password: "correct horse" };

describe("GET /dictionary/search — not found (contract)", () => {
  let app: FastifyInstance;

  const client: MwClient = {
    fetchRaw: (word) => Promise.resolve(word === "recieve" ? notFound : []),
  };

  beforeAll(async () => {
    app = await buildApp({
      config: loadConfig({ ...process.env, NODE_ENV: "test" }),
      dictionaryService: createDictionaryService(prisma, client),
    });
    await app.ready();
  });
  afterAll(async () => {
    await app.close();
  });
  beforeEach(async () => {
    await resetDatabase();
  });

  it("returns empty entries plus suggestions, and does not cache the miss", async () => {
    const signup = await app.inject({ method: "POST", url: "/auth/signup", payload: CREDENTIALS });
    const cookie = extractSessionCookie(signup.headers["set-cookie"]) ?? "";

    const res = await app.inject({
      method: "GET",
      url: "/dictionary/search?q=recieve",
      headers: { cookie },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.entries).toEqual([]);
    expect(body.suggestions).toEqual(["receive", "relieve", "reprieve", "retrieve"]);
    // Misses are not persisted.
    expect(await prisma.wordEntry.count()).toBe(0);
  });
});
