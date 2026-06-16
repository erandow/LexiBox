import { execSync } from "node:child_process";

/**
 * Vitest global setup: ensure the test database exists and is migrated before any
 * test runs. `prisma migrate deploy` creates the database if missing and applies
 * all migrations. Must use the same URL vitest injects as DATABASE_URL at runtime.
 */
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  "postgresql://lexibox:lexibox@localhost:5434/lexibox_test?schema=public";

export default function setup(): void {
  execSync("pnpm exec prisma migrate deploy", {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
  });
}
