import type { FastifyInstance } from "fastify";

/**
 * Liveness and readiness probes per the constitution's observability rule.
 * - `/health` is liveness: the process is running. No external dependencies.
 * - `/ready` is readiness: the service can serve traffic (database reachable).
 */
export function registerHealthRoutes(app: FastifyInstance): void {
  app.get("/health", () => ({ status: "ok" }));

  app.get("/ready", async (_request, reply) => {
    try {
      await app.prisma.$queryRaw`SELECT 1`;
      return { status: "ready" };
    } catch {
      return reply.code(503).send({ status: "unavailable" });
    }
  });
}
