import type { PrismaClient, User } from "@prisma/client";
import type { AppConfig } from "./config.js";

declare module "fastify" {
  interface FastifyInstance {
    config: AppConfig;
    prisma: PrismaClient;
  }

  interface FastifyRequest {
    /** Set by the `authenticate` guard once a valid session is resolved. */
    user?: User;
  }
}
