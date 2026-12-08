import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { FILE_ROUTE_BASE } from "@/lib/protectedFiles";

/**
 * Server-side unlock cookies for locked files (D3, Dec 7).
 *
 * `/api/access` sets one HttpOnly cookie per scope after a correct password:
 *   - `site`            — the Site Settings Access password (CV / Resume /
 *                         Teaching items without their own password);
 *   - `cv`, `resume`    — About → "CV password" / "Resume password";
 *   - `teaching-<key>`  — a Teaching item's "Own password".
 * Value = `<expiry>.<HMAC-SHA256(secret, scope:password:expiry)>`, so a cookie
 * dies after 12 h, and changing that password in Studio cancels every cookie
 * made with the old one. The password itself is never in the cookie.
 *
 * Secret: server-only env `ACCESS_COOKIE_SECRET` (e.g. `openssl rand -hex 32`).
 * Without it no cookie is set and the file route answers 500 — the rest of
 * the site (case-study gates included) keeps working.
 */

export type FileScope = "site" | "cv" | "resume" | `teaching-${string}`;

export const FILE_COOKIE_MAX_AGE = 12 * 60 * 60; // seconds

export function fileCookieSecret(): string {
  return (process.env.ACCESS_COOKIE_SECRET ?? "").trim();
}

export function fileCookieName(scope: FileScope): string {
  return `fas_file_${scope}`;
}

function mac(secret: string, scope: FileScope, password: string, expiry: number) {
  return createHmac("sha256", secret)
    .update(`${scope}:${password}:${expiry}`)
    .digest("base64url");
}

/** Cookie value for a scope; null when the secret or the password is missing. */
export function signFileCookie(scope: FileScope, password: string): string | null {
  const secret = fileCookieSecret();
  if (!secret || !password) return null;
  const expiry = Math.floor(Date.now() / 1000) + FILE_COOKIE_MAX_AGE;
  return `${expiry}.${mac(secret, scope, password, expiry)}`;
}

/** True when `value` was made for this scope + current password and hasn't expired. */
export function verifyFileCookie(
  scope: FileScope,
  password: string,
  value: string | undefined,
): boolean {
  const secret = fileCookieSecret();
  if (!secret || !password || !value) return false;
  const dot = value.indexOf(".");
  if (dot <= 0) return false;
  const expiry = Number(value.slice(0, dot));
  if (!Number.isInteger(expiry) || expiry * 1000 <= Date.now()) return false;
  const got = Buffer.from(value.slice(dot + 1));
  const want = Buffer.from(mac(secret, scope, password, expiry));
  return got.length === want.length && timingSafeEqual(got, want);
}

/** Cookie options: HttpOnly, Secure in production, Lax, only sent to /api/file. */
export function fileCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: FILE_ROUTE_BASE,
    maxAge: FILE_COOKIE_MAX_AGE,
  };
}
