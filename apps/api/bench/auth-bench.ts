/**
 * Repeatable performance benchmark for the auth hot paths (constitution: budgeted
 * paths must have checked-in benchmarks). Run: `pnpm --filter @lexibox/api bench`.
 *
 * Budgets: argon2id hash ~50-75ms (dominant signup/login cost, keeps them < 200ms);
 * GET /auth/me p95 <= 50ms (a single indexed session lookup).
 */
import { performance } from "node:perf_hooks";
import { buildApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { hashPassword } from "../src/modules/auth/password.js";
import { prisma } from "../src/prisma.js";

function summarize(samples: number[]): { mean: number; p95: number; max: number } {
  const sorted = [...samples].sort((a, b) => a - b);
  const mean = sorted.reduce((sum, value) => sum + value, 0) / sorted.length;
  const p95 = sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)] ?? 0;
  return { mean, p95, max: sorted.at(-1) ?? 0 };
}

async function main(): Promise<void> {
  const hashSamples: number[] = [];
  for (let i = 0; i < 20; i++) {
    const start = performance.now();
    await hashPassword("correct horse battery staple");
    hashSamples.push(performance.now() - start);
  }
  const hash = summarize(hashSamples);
  console.log(
    `argon2id hash   mean=${hash.mean.toFixed(1)}ms  p95=${hash.p95.toFixed(1)}ms  max=${hash.max.toFixed(1)}ms`,
  );

  const app = await buildApp({ config: loadConfig({ ...process.env, NODE_ENV: "test" }) });
  await app.ready();
  await prisma.$executeRawUnsafe('TRUNCATE TABLE "Session", "User" RESTART IDENTITY CASCADE');

  const signup = await app.inject({
    method: "POST",
    url: "/auth/signup",
    payload: { email: "bench@example.com", password: "correct horse" },
  });
  const setCookie = signup.headers["set-cookie"];
  const header = Array.isArray(setCookie) ? setCookie.join(";") : String(setCookie);
  const cookie = /lexibox_session=[^;]+/.exec(header)?.[0] ?? "";

  for (let i = 0; i < 20; i++) {
    await app.inject({ method: "GET", url: "/auth/me", headers: { cookie } });
  }
  const meSamples: number[] = [];
  for (let i = 0; i < 300; i++) {
    const start = performance.now();
    await app.inject({ method: "GET", url: "/auth/me", headers: { cookie } });
    meSamples.push(performance.now() - start);
  }
  const me = summarize(meSamples);
  console.log(
    `GET /auth/me    mean=${me.mean.toFixed(2)}ms  p95=${me.p95.toFixed(2)}ms  max=${me.max.toFixed(2)}ms`,
  );

  await prisma.$executeRawUnsafe('TRUNCATE TABLE "Session", "User" RESTART IDENTITY CASCADE');
  await app.close();
  await prisma.$disconnect();
}

void main();
