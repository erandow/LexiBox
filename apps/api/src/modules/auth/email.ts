/**
 * Normalize an email for storage and lookup: trim surrounding whitespace and
 * lowercase it, so `Sam@X.com ` and `sam@x.com` resolve to the same account (FR-002).
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
