import { describe, expect, it } from "vitest";
import { applyFailedLogin, isLocked, LOCKOUT_MS, MAX_FAILED_LOGINS } from "@/lib/auth/lockout";
import { passwordError, passwordIsValid } from "@/lib/auth/password";
import { sessionIsIdle, IDLE_MAX_AGE_SECONDS } from "@/lib/auth/session-lifetime";
import {
  createRawToken,
  hashToken,
  tokenIsActive,
  tokenIsExpired,
  tokenIsUsed,
} from "@/lib/auth/tokens";

describe("password rule", () => {
  it("requires 8 characters, a letter, and a number", () => {
    expect(passwordIsValid("abc")).toBe(false);
    expect(passwordError("abcdefgh")).toBe("Include at least one number.");
    expect(passwordError("12345678")).toBe("Include at least one letter.");
    expect(passwordIsValid("ChangeMe123!")).toBe(true);
  });
});

describe("lockout", () => {
  const now = new Date("2026-12-13T00:00:00.000Z");

  it("locks on the fifth failure and hides nothing about the password", () => {
    let state = { failedLoginCount: 0, lockedUntil: null as Date | null };
    for (let attempt = 1; attempt < MAX_FAILED_LOGINS; attempt += 1) {
      state = applyFailedLogin(state, now);
      expect(state.lockedUntil).toBeNull();
    }
    state = applyFailedLogin(state, now);
    expect(state.failedLoginCount).toBe(5);
    expect(state.lockedUntil?.getTime()).toBe(now.getTime() + LOCKOUT_MS);
    expect(isLocked(state.lockedUntil, now)).toBe(true);
    expect(isLocked(state.lockedUntil, new Date(now.getTime() + LOCKOUT_MS))).toBe(false);
  });

  it("starts a fresh count after a lock expires", () => {
    const locked = applyFailedLogin(
      { failedLoginCount: 4, lockedUntil: null },
      now,
    );
    const later = new Date(now.getTime() + LOCKOUT_MS + 1);
    const next = applyFailedLogin(locked, later);
    expect(next.failedLoginCount).toBe(1);
    expect(next.lockedUntil).toBeNull();
  });
});

describe("tokens", () => {
  it("hashes the raw token and treats used or expired tokens as inactive", () => {
    const raw = createRawToken();
    expect(raw).toHaveLength(43);
    expect(hashToken(raw)).toHaveLength(64);
    expect(hashToken(raw)).not.toBe(raw);

    const now = new Date("2026-12-13T00:00:00.000Z");
    const expiresAt = new Date(now.getTime() + 60_000);
    expect(tokenIsActive(expiresAt, null, now)).toBe(true);
    expect(tokenIsUsed(now)).toBe(true);
    expect(tokenIsExpired(expiresAt, new Date(expiresAt.getTime() + 1))).toBe(true);
    expect(tokenIsActive(expiresAt, now, now)).toBe(false);
  });
});

describe("session lifetime", () => {
  it("keeps a remembered session and expires an idle one after 24 hours", () => {
    const now = 1_000_000;
    expect(sessionIsIdle(true, now - IDLE_MAX_AGE_SECONDS * 1000 - 1, now)).toBe(false);
    expect(sessionIsIdle(false, now - IDLE_MAX_AGE_SECONDS * 1000, now)).toBe(false);
    expect(sessionIsIdle(false, now - IDLE_MAX_AGE_SECONDS * 1000 - 1, now)).toBe(true);
  });
});
