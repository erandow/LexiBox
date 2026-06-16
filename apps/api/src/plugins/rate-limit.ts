import fastifyRateLimit from "@fastify/rate-limit";
import type { FastifyInstance } from "fastify";

/**
 * Register rate limiting in opt-in mode: only routes that declare
 * `config.rateLimit` are limited (the auth routes set strict per-route limits to
 * throttle brute-force attempts, FR-014). The 429 body matches our error envelope.
 */
export async function registerRateLimit(app: FastifyInstance): Promise<void> {
  await app.register(fastifyRateLimit, {
    global: false,
    errorResponseBuilder: () => ({
      error: {
        code: "RATE_LIMITED",
        message: "Too many attempts. Please wait a moment and try again.",
      },
    }),
  });
}
