import type { CookieOptions, Response } from "express";
import config from "../config";

/**
 * Two httpOnly cookies carry the session:
 * - access  (10 min) → short-lived JWT proving who you are on every request
 * - refresh (7 days) → opaque random token, only exchangeable for a new pair
 *
 * httpOnly keeps both away from JavaScript (XSS); sameSite=lax blocks them on
 * cross-site POSTs (basic CSRF hardening); secure makes them HTTPS-only in prod.
 */
const base = (): CookieOptions => ({
  httpOnly: true,
  sameSite: "lax",
  secure: config.cookie.secure,
  path: "/",
});

export function setAuthCookies(res: Response, tokens: { accessToken: string; refreshToken: string }) {
  res.cookie(config.cookie.accessName, tokens.accessToken, {
    ...base(),
    maxAge: config.cookie.accessMaxAgeMs,
  });
  res.cookie(config.cookie.refreshName, tokens.refreshToken, {
    ...base(),
    maxAge: config.cookie.refreshMaxAgeMs,
  });
}

export function clearAuthCookies(res: Response) {
  res.clearCookie(config.cookie.accessName, base());
  res.clearCookie(config.cookie.refreshName, base());
}
