import { buildApp } from "./app.js";
import { loadConfig } from "./config.js";
import { createAuthService } from "./modules/auth/auth.service.js";
import { startExpiredSessionSweeper } from "./modules/auth/session-cleanup.js";
import { prisma } from "./prisma.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const app = await buildApp({ config });

  // Background sweep of expired session rows (timer is unref'd).
  startExpiredSessionSweeper(createAuthService(prisma), app.log);

  try {
    await app.listen({ port: config.API_PORT, host: "0.0.0.0" });
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

void main();
