import fastifyCookie from "@fastify/cookie";
import type { FastifyInstance } from "fastify";

/**
 * Register cookie parsing. The session cookie carries an opaque random token
 * (already unguessable and stored hashed server-side), so it is not signed here.
 */
export async function registerCookie(app: FastifyInstance): Promise<void> {
  await app.register(fastifyCookie);
}
