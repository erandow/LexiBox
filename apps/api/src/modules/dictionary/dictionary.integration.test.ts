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

describe("Dictionary cache-first (integration)", () => {
  let app: FastifyInstance;
  const calls = { count: 0 };

  const client: MwClient = {
    fetchRaw: (word) => {
      calls.count += 1;
      return Promise.resolve(word === "ephemeral" ? ephemeral : []);
    },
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
    calls.count = 0;
  });

  async function signIn(): Promise<string> {
    const res = await app.inject({ method: "POST", url: "/auth/signup", payload: CREDENTIALS });
    return extractSessionCookie(res.headers["set-cookie"]) ?? "";
  }

  it("hits the provider once, then serves repeat lookups from the cache", async () => {
    const cookie = await signIn();

    const first = await app.inject({
      method: "GET",
      url: "/dictionary/search?q=ephemeral",
      headers: { cookie },
    });
    const second = await app.inject({
      method: "GET",
      url: "/dictionary/search?q=ephemeral",
      headers: { cookie },
    });

    expect(first.statusCode).toBe(200);
    expect(second.statusCode).toBe(200);
    expect(calls.count).toBe(1); // second served from cache
    expect(await prisma.wordEntry.count({ where: { headword: "ephemeral" } })).toBe(1);
  });
});
