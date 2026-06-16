import { PrismaClient } from "@prisma/client";

/**
 * Single Prisma client for the process. Connections are lazy — the client does
 * not touch the database until the first query, so importing this is cheap and
 * safe in tests that never hit the DB.
 */
export const prisma = new PrismaClient();
