import type { FastifyBaseLogger } from "fastify";
import type { AuthService } from "./auth.service.js";

/** Default sweep cadence for deleting expired sessions: hourly. */
export const SESSION_SWEEP_INTERVAL_MS = 60 * 60 * 1000;

/**
 * Periodically delete expired session rows. Returns a stop function. The timer is
 * unref'd so it never keeps the process alive on its own.
 */
export function startExpiredSessionSweeper(
  authService: AuthService,
  logger: FastifyBaseLogger,
  intervalMs: number = SESSION_SWEEP_INTERVAL_MS,
): () => void {
  const timer = setInterval(() => {
    authService
      .deleteExpiredSessions()
      .then((count) => {
        if (count > 0) logger.info({ count }, "swept expired sessions");
      })
      .catch((error: unknown) => {
        logger.error({ error }, "expired-session sweep failed");
      });
  }, intervalMs);

  timer.unref();
  return () => {
    clearInterval(timer);
  };
}
