import { buildApp } from "../app.js";
import { loadConfig } from "../config.js";
import { prisma } from "../prisma.js";

/** Truncate all tables so each test starts from a clean slate. */
export async function resetDatabase(): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "Session", "User", "WordEntry", "Card", "ReviewLog" RESTART IDENTITY CASCADE',
  );
}

/** Build a test instance of the app (silent logger, test config). */
export function buildTestApp() {
  return buildApp({ config: loadConfig({ ...process.env, NODE_ENV: "test" }) });
}

/** Extract the session cookie value from a Set-Cookie header for reuse across requests. */
export function extractSessionCookie(setCookie: string | string[] | undefined): string | undefined {
  if (!setCookie) return undefined;
  const header = Array.isArray(setCookie) ? setCookie.join(";") : setCookie;
  const match = /lexibox_session=([^;]+)/.exec(header);
  return match ? `lexibox_session=${match[1]}` : undefined;
}
