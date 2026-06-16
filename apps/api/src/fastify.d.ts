import type { PrismaClient, User } from "@prisma/client";
import type { AppConfig } from "./config.js";

declare module "fastify" {
  interface FastifyInstance {
    config: AppConfig;
    prisma: PrismaClient;
    /** Auth guard (decorated by the auth module) — preHandler that requires a valid session. */
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }

  interface FastifyRequest {
    /** Set by the `authenticate` guard once a valid session is resolved. */
    user?: User;
  }
}
