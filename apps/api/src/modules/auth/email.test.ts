import { describe, expect, it } from "vitest";
import { normalizeEmail } from "./email.js";

describe("normalizeEmail", () => {
  it("trims whitespace and lowercases", () => {
    expect(normalizeEmail("  Sam@Example.COM ")).toBe("sam@example.com");
  });

  it("is idempotent", () => {
    const once = normalizeEmail("Sam@Example.com");
    expect(normalizeEmail(once)).toBe(once);
  });
});
