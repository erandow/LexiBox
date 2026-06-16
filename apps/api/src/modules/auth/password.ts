import argon2 from "argon2";

/**
 * argon2id parameters (OWASP minimums; see research.md). Tuned so a hash takes
 * roughly 50–75ms, keeping signup/login within the 200ms budget while remaining
 * brute-force resistant.
 */
const HASH_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;

export function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, HASH_OPTIONS);
}

/** Verify a password against a stored hash. Returns false (never throws) on any failure. */
export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}
