import type { PrismaClient } from "@prisma/client";
import type { FastifyBaseLogger } from "fastify";
import type { DictionaryEntry, DictionarySearchResponse } from "@lexibox/shared";
import { dictionaryEntrySchema, DICTIONARY_SOURCE } from "@lexibox/shared";
import { ProviderUnavailableError } from "./dictionary.errors.js";
import type { MwClient } from "./mw-client.js";
import { normalizeSearchResponse } from "./mw-normalize.js";

/** Cached dictionary entries are treated as fresh for 30 days (dictionary content is stable). */
const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export interface DictionaryService {
  search(query: string, log: FastifyBaseLogger): Promise<DictionarySearchResponse>;
}

function normalizeQuery(query: string): string {
  return query.trim().toLowerCase();
}

/** Parse cached JSON back into typed entries; returns null if it doesn't match the schema. */
function readCachedEntries(data: unknown): DictionaryEntry[] | null {
  const parsed = dictionaryEntrySchema.array().safeParse(data);
  return parsed.success ? parsed.data : null;
}

export function createDictionaryService(prisma: PrismaClient, client: MwClient): DictionaryService {
  return {
    async search(query, log) {
      const headword = normalizeQuery(query);
      const cached = await prisma.wordEntry.findUnique({ where: { headword } });
      const fresh = cached !== null && Date.now() - cached.fetchedAt.getTime() < CACHE_TTL_MS;

      if (cached && fresh) {
        const entries = readCachedEntries(cached.normalizedData);
        if (entries) {
          log.info({ headword, source: "cache" }, "dictionary lookup");
          return { entries, suggestions: [] };
        }
      }

      let normalized: DictionarySearchResponse;
      const startedAt = Date.now();
      try {
        normalized = normalizeSearchResponse(await client.fetchRaw(headword));
      } catch (error) {
        // Provider failed: serve a cached copy if we have one (stale-while-error).
        const stale = cached ? readCachedEntries(cached.normalizedData) : null;
        if (stale) {
          log.warn({ headword, source: "cache-stale" }, "dictionary provider failed; served cache");
          return { entries: stale, suggestions: [] };
        }
        log.error({ headword, error }, "dictionary provider unavailable");
        throw new ProviderUnavailableError();
      }

      log.info(
        {
          headword,
          source: "provider",
          ms: Date.now() - startedAt,
          found: normalized.entries.length > 0,
        },
        "dictionary lookup",
      );

      // Cache successful (found) results only.
      if (normalized.entries.length > 0) {
        const now = new Date();
        await prisma.wordEntry.upsert({
          where: { headword },
          create: {
            headword,
            source: DICTIONARY_SOURCE,
            normalizedData: normalized.entries,
            fetchedAt: now,
          },
          update: { source: DICTIONARY_SOURCE, normalizedData: normalized.entries, fetchedAt: now },
        });
      }

      return normalized;
    },
  };
}
