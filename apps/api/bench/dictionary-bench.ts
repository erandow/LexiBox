/**
 * Benchmark the cached `GET /dictionary/search` path (constitution: budgeted paths need a
 * checked-in benchmark). The provider is mocked, so this measures cache lookup + serialize.
 * Run: `pnpm --filter @lexibox/api bench:dict`. Budget: p95 <= 200ms.
 */
import { performance } from "node:perf_hooks";
import { buildApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { createDictionaryService } from "../src/modules/dictionary/dictionary.service.js";
import ephemeral from "../src/modules/dictionary/__fixtures__/found-ephemeral.json" with { type: "json" };
import { prisma } from "../src/prisma.js";

function summarize(samples: number[]): { mean: number; p95: number; max: number } {
  const sorted = [...samples].sort((a, b) => a - b);
  const mean = sorted.reduce((sum, value) => sum + value, 0) / sorted.length;
  const p95 = sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)] ?? 0;
  return { mean, p95, max: sorted.at(-1) ?? 0 };
}

const TRUNCATE =
  'TRUNCATE TABLE "Session", "User", "WordEntry", "Card", "ReviewLog" RESTART IDENTITY CASCADE';

async function main(): Promise<void> {
  const service = createDictionaryService(prisma, { fetchRaw: () => Promise.resolve(ephemeral) });
  const app = await buildApp({
    config: loadConfig({ ...process.env, NODE_ENV: "test" }),
    dictionaryService: service,
  });
  await app.ready();
  await prisma.$executeRawUnsafe(TRUNCATE);

  const signup = await app.inject({
    method: "POST",
    url: "/auth/signup",
    payload: { email: "bench@example.com", password: "correct horse" },
  });
  const setCookie = signup.headers["set-cookie"];
  const header = Array.isArray(setCookie) ? setCookie.join(";") : String(setCookie);
  const cookie = /lexibox_session=[^;]+/.exec(header)?.[0] ?? "";

  // Prime the cache + warm up.
  for (let i = 0; i < 21; i++) {
    await app.inject({ method: "GET", url: "/dictionary/search?q=ephemeral", headers: { cookie } });
  }

  const samples: number[] = [];
  for (let i = 0; i < 300; i++) {
    const start = performance.now();
    await app.inject({ method: "GET", url: "/dictionary/search?q=ephemeral", headers: { cookie } });
    samples.push(performance.now() - start);
  }
  const stats = summarize(samples);
  console.log(
    `GET /dictionary/search (cached)  mean=${stats.mean.toFixed(2)}ms  p95=${stats.p95.toFixed(2)}ms  max=${stats.max.toFixed(2)}ms`,
  );

  await prisma.$executeRawUnsafe(TRUNCATE);
  await app.close();
  await prisma.$disconnect();
}

void main();
