import { Prisma } from "@prisma/client";
import type { PrismaClient, User } from "@prisma/client";
import { EmailInUseError, InvalidCredentialsError } from "./auth.errors.js";
import { normalizeEmail } from "./email.js";
import { hashPassword, verifyPassword } from "./password.js";
import { generateSessionToken, hashSessionToken, sessionExpiry } from "./session.js";

export interface IssuedSession {
  token: string;
  expiresAt: Date;
}

export interface ResolvedSession {
  user: User;
  sessionId: string;
  expiresAt: Date;
}

export interface AuthService {
  createAccount(email: string, password: string): Promise<User>;
  verifyCredentials(email: string, password: string): Promise<User>;
  issueSession(userId: string, userAgent?: string): Promise<IssuedSession>;
  revokeSession(token: string): Promise<void>;
  getUserBySessionToken(token: string): Promise<ResolvedSession | null>;
  touchSession(sessionId: string): Promise<Date>;
  deleteExpiredSessions(): Promise<number>;
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export function createAuthService(prisma: PrismaClient): AuthService {
  return {
    async createAccount(email, password) {
      const normalized = normalizeEmail(email);
      const existing = await prisma.user.findUnique({ where: { email: normalized } });
      if (existing) throw new EmailInUseError();

      const passwordHash = await hashPassword(password);
      try {
        return await prisma.user.create({ data: { email: normalized, passwordHash } });
      } catch (error) {
        // Two concurrent signups for the same email can both pass the check above;
        // the unique constraint is the real guard.
        if (isUniqueViolation(error)) throw new EmailInUseError();
        throw error;
      }
    },

    async verifyCredentials(email, password) {
      const normalized = normalizeEmail(email);
      const user = await prisma.user.findUnique({ where: { email: normalized } });
      if (!user) {
        // Spend comparable time hashing so response timing does not reveal whether
        // the email exists (anti-enumeration, SC-007).
        await hashPassword(password);
        throw new InvalidCredentialsError();
      }
      const ok = await verifyPassword(user.passwordHash, password);
      if (!ok) throw new InvalidCredentialsError();
      return user;
    },

    async issueSession(userId, userAgent) {
      const token = generateSessionToken();
      const expiresAt = sessionExpiry(new Date());
      await prisma.session.create({
        data: {
          userId,
          tokenHash: hashSessionToken(token),
          userAgent: userAgent ?? null,
          expiresAt,
        },
      });
      return { token, expiresAt };
    },

    async revokeSession(token) {
      await prisma.session.deleteMany({ where: { tokenHash: hashSessionToken(token) } });
    },

    async getUserBySessionToken(token) {
      const session = await prisma.session.findUnique({
        where: { tokenHash: hashSessionToken(token) },
        include: { user: true },
      });
      if (!session) return null;
      if (session.expiresAt.getTime() <= Date.now()) {
        await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
        return null;
      }
      return { user: session.user, sessionId: session.id, expiresAt: session.expiresAt };
    },

    async touchSession(sessionId) {
      const now = new Date();
      const expiresAt = sessionExpiry(now);
      await prisma.session.update({
        where: { id: sessionId },
        data: { lastUsedAt: now, expiresAt },
      });
      return expiresAt;
    },

    async deleteExpiredSessions() {
      const { count } = await prisma.session.deleteMany({
        where: { expiresAt: { lt: new Date() } },
      });
      return count;
    },
  };
}
