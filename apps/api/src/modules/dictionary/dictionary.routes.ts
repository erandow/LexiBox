import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import {
  dictionarySearchQuerySchema,
  dictionarySearchResponseSchema,
  errorSchema,
} from "@lexibox/shared";
import { createDictionaryService } from "./dictionary.service.js";
import type { DictionaryService } from "./dictionary.service.js";
import { createMwClient } from "./mw-client.js";

export interface DictionaryRoutesOptions {
  /** Override the service in tests (e.g. with a mocked MW client). */
  service?: DictionaryService;
}

export function registerDictionaryRoutes(
  app: FastifyInstance,
  options: DictionaryRoutesOptions = {},
): void {
  const service =
    options.service ??
    createDictionaryService(app.prisma, createMwClient(app.config.MERRIAM_WEBSTER_API_KEY ?? ""));
  const routes = app.withTypeProvider<ZodTypeProvider>();

  routes.get(
    "/dictionary/search",
    {
      preHandler: app.authenticate,
      schema: {
        querystring: dictionarySearchQuerySchema,
        response: {
          200: dictionarySearchResponseSchema,
          400: errorSchema,
          401: errorSchema,
          503: errorSchema,
        },
      },
    },
    (request) => service.search(request.query.q, request.log),
  );
}
