import { createHash, randomBytes } from "node:crypto";

export const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;
export const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000;

export function createRawToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

export function tokenIsExpired(expiresAt: Date, now: Date): boolean {
  return expiresAt.getTime() <= now.getTime();
}

export function tokenIsUsed(usedAt: Date | null): boolean {
  return usedAt !== null;
}

export function tokenIsActive(expiresAt: Date, usedAt: Date | null, now: Date): boolean {
  return !tokenIsUsed(usedAt) && !tokenIsExpired(expiresAt, now);
}
