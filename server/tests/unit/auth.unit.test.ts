import { describe, expect, it } from "vitest";
import { validateEnv } from "../../src/config/env.js";
import { hashPassword, verifyPassword } from "../../src/utils/password.js";
import { hashSessionToken } from "../../src/middleware/auth.js";

describe("Server Core Security (Unit)", () => {
  it("hashes and verifies passwords with Argon2id", async () => {
    const hash = await hashPassword("StrongPass#2026");
    expect(hash.startsWith("$argon2id$")).toBe(true);
    expect(await verifyPassword("StrongPass#2026", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);
  });

  it("hashes session tokens deterministically", () => {
    const h1 = hashSessionToken("abc123");
    const h2 = hashSessionToken("abc123");
    expect(h1).toBe(h2);
    expect(h1).not.toBe("abc123");
  });

  it("validates server environment variables via Zod", () => {
    expect(() =>
      validateEnv({
        DATABASE_URL: "postgresql://u:p@localhost:5432/taskledger_db",
        SESSION_SECRET: "a-very-secure-32-char-secret-key-123",
      })
    ).not.toThrow();

    expect(() =>
      validateEnv({
        DATABASE_URL: "invalid",
        SESSION_SECRET: "short",
      })
    ).toThrow("Invalid server environment configuration");
  });
});
