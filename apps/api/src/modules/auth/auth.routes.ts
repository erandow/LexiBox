import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import {
  AUTH_COOKIE_NAME,
  authResponseSchema,
  credentialsSchema,
  errorSchema,
} from "@lexibox/shared";
import { InvalidCredentialsError } from "./auth.errors.js";
import { createAuthenticate, requireUser } from "./auth.guard.js";
import { toUserDto } from "./auth.mapper.js";
import { createAuthService } from "./auth.service.js";
import { clearSessionCookie, setSessionCookie } from "./session.js";

/** Strict limit on credential endpoints to throttle brute-force attempts (FR-014). */
const CREDENTIAL_RATE_LIMIT = { max: 10, timeWindow: "1 minute" } as const;

export function registerAuthRoutes(app: FastifyInstance): void {
  const authService = createAuthService(app.prisma);
  const cookieSecurity = { secure: app.config.NODE_ENV === "production" };
  const authenticate = createAuthenticate(authService, cookieSecurity);
  // Expose the guard so other feature modules can protect their routes.
  app.decorate("authenticate", authenticate);
  const routes = app.withTypeProvider<ZodTypeProvider>();

  routes.post(
    "/auth/signup",
    {
      config: { rateLimit: CREDENTIAL_RATE_LIMIT },
      schema: {
        body: credentialsSchema,
        response: {
          201: authResponseSchema,
          400: errorSchema,
          409: errorSchema,
          429: errorSchema,
        },
      },
    },
    async (request, reply) => {
      const { email, password } = request.body;
      const user = await authService.createAccount(email, password);
      const { token } = await authService.issueSession(user.id, request.headers["user-agent"]);
      setSessionCookie(reply, token, cookieSecurity);
      request.log.info({ userId: user.id }, "account created");
      return reply.code(201).send({ user: toUserDto(user) });
    },
  );

  routes.post(
    "/auth/login",
    {
      config: { rateLimit: CREDENTIAL_RATE_LIMIT },
      schema: {
        body: credentialsSchema,
        response: {
          200: authResponseSchema,
          400: errorSchema,
          401: errorSchema,
          429: errorSchema,
        },
      },
    },
    async (request, reply) => {
      const { email, password } = request.body;
      try {
        const user = await authService.verifyCredentials(email, password);
        const { token } = await authService.issueSession(user.id, request.headers["user-agent"]);
        setSessionCookie(reply, token, cookieSecurity);
        request.log.info({ userId: user.id }, "login succeeded");
        return reply.code(200).send({ user: toUserDto(user) });
      } catch (error) {
        // Log generically — never the email — so failures can be monitored without
        // enabling account enumeration.
        if (error instanceof InvalidCredentialsError) request.log.warn("login failed");
        throw error;
      }
    },
  );

  routes.post("/auth/logout", async (request, reply) => {
    // Idempotent: revoke the current device's session if present, always clear the
    // cookie, and return 204 — even when there was no session.
    const token = request.cookies[AUTH_COOKIE_NAME];
    if (token) await authService.revokeSession(token);
    clearSessionCookie(reply, cookieSecurity);
    return reply.code(204).send();
  });

  routes.get(
    "/auth/me",
    {
      preHandler: authenticate,
      schema: {
        response: {
          200: authResponseSchema,
          401: errorSchema,
        },
      },
    },
    (request) => {
      return { user: toUserDto(requireUser(request)) };
    },
  );
}
