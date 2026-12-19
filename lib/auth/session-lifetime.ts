export const REMEMBER_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
export const IDLE_MAX_AGE_SECONDS = 24 * 60 * 60;
export const ACTIVITY_COOKIE = "smartlms.activity";

/**
 * Remember-me sessions last 30 days.
 * Other sessions expire after 24 hours without a request.
 * Auth.js always stamps the JWT expiry from maxAge, so the rolling 24 hours
 * is enforced with the httpOnly activity cookie in proxy.ts.
 */
export function sessionIsIdle(rememberMe: boolean, lastActiveMs: number, nowMs: number): boolean {
  if (rememberMe) {
    return false;
  }
  return nowMs - lastActiveMs > IDLE_MAX_AGE_SECONDS * 1000;
}

export function safeNextPath(value: string | null | undefined, fallback = "/dashboard"): string {
  if (!value) {
    return fallback;
  }
  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    value.includes("://") ||
    value.toLowerCase().includes("%2f")
  ) {
    return fallback;
  }
  return value;
}
