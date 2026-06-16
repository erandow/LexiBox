import { defineConfig } from "vitest/config";

/**
 * Integration tests run against a real Postgres (constitution: never mock our own
 * datastore). A dedicated `lexibox_test` database is used so tests never touch dev
 * data. CI overrides via TEST_DATABASE_URL.
 */
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  "postgresql://lexibox:lexibox@localhost:5434/lexibox_test?schema=public";

export default defineConfig({
  test: {
    environment: "node",
    globalSetup: ["./src/test/global-setup.ts"],
    env: { DATABASE_URL: TEST_DATABASE_URL },
    // Serialize DB access: one fork, no intra-file parallelism.
    pool: "forks",
    poolOptions: { forks: { singleFork: true } },
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: [
        "src/**/*.test.ts",
        "src/test/**",
        "src/server.ts", // process entrypoint, exercised via smoke/quickstart not unit tests
      ],
      thresholds: { lines: 80, branches: 70, functions: 80, statements: 80 },
    },
  },
});
