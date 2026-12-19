export const MAX_FAILED_LOGINS = 5;
export const LOCKOUT_MS = 15 * 60 * 1000;

export type LockoutState = {
  failedLoginCount: number;
  lockedUntil: Date | null;
};

export function isLocked(lockedUntil: Date | null, now: Date): boolean {
  return lockedUntil !== null && lockedUntil.getTime() > now.getTime();
}

/** Count a failed password check. At 5 failures, lock the account for 15 minutes. */
export function applyFailedLogin(state: LockoutState, now: Date): LockoutState {
  const lockExpired = state.lockedUntil !== null && state.lockedUntil.getTime() <= now.getTime();
  const baseCount = lockExpired ? 0 : state.failedLoginCount;
  const failedLoginCount = baseCount + 1;
  if (failedLoginCount >= MAX_FAILED_LOGINS) {
    return {
      failedLoginCount,
      lockedUntil: new Date(now.getTime() + LOCKOUT_MS),
    };
  }
  return { failedLoginCount, lockedUntil: null };
}
