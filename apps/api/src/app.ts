import cors from "@fastify/cors";
import Fastify from "fastify";
import type { FastifyInstance } from "fastify";
import {
  hasZodFastifySchemaValidationErrors,
  serializerCompiler,
  validatorCompiler,
} from "fastify-type-provider-zod";
import { loadConfig } from "./config.js";
import type { AppConfig } from "./config.js";
import { AppError } from "./errors.js";
import { registerCookie } from "./plugins/cookie.js";
import { registerRateLimit } from "./plugins/rate-limit.js";
import { prisma } from "./prisma.js";
import { registerAuthRoutes } from "./modules/auth/auth.routes.js";
import { registerDictionaryRoutes } from "./modules/dictionary/dictionary.routes.js";
import type { DictionaryService } from "./modules/dictionary/dictionary.service.js";
import { registerHealthRoutes } from "./routes/health.js";

export interface BuildAppOptions {
  config?: AppConfig;
  /** Override the dictionary service (tests inject one with a mocked provider). */
  dictionaryService?: DictionaryService;
}

/**
 * Compose the Fastify application: logging, config + prisma decorators, zod
 * boundary validation, cookie + rate-limit plugins, a unified error handler, and
 * routes. Feature modules are registered here as they are built.
 */
export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const config = options.config ?? loadConfig();

  const app = Fastify({
    logger:
      config.NODE_ENV === "test"
        ? false
        : {
            level: "info",
            ...(config.NODE_ENV === "development" ? { transport: { target: "pino-pretty" } } : {}),
          },
  });

  // Validate requests and serialize responses against shared zod schemas.
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  app.decorate("config", config);
  app.decorate("prisma", prisma);

  await app.register(cors, {
    origin: config.CORS_ORIGIN.split(",").map((origin) => origin.trim()),
    credentials: true,
  });
  await registerCookie(app);
  await registerRateLimit(app);

  app.setErrorHandler((error, request, reply) => {
    if (hasZodFastifySchemaValidationErrors(error)) {
      return reply.code(400).send({
        error: { code: "VALIDATION_ERROR", message: "Request validation failed." },
      });
    }
    if (error instanceof AppError) {
      return reply.code(error.statusCode).send(error.toBody());
    }
    request.log.error(error);
    return reply.code(500).send({
      error: { code: "INTERNAL", message: "Something went wrong." },
    });
  });

  registerHealthRoutes(app);
  registerAuthRoutes(app);
  registerDictionaryRoutes(app, { service: options.dictionaryService });

  return app;
}
