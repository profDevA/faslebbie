/**
 * Addresses of locked files (About CV / Resume, Teaching statements — D3,
 * Dec 7). A locked file's real address (cdn.sanity.io, or the Studio link)
 * never reaches the browser: the page links to `/api/file/...`, which checks
 * the HttpOnly unlock cookie set by `/api/access` and only then streams the
 * file (`src/app/api/file/[...scope]/route.ts`).
 */

import type { AboutLockedLink } from "@/lib/access";

/** Path the unlock cookies are limited to (sent only to the file route). */
export const FILE_ROUTE_BASE = "/api/file";

/** About link: `cv` / `resume` (by label), else the link's Studio `_key`. */
export function aboutFileHref(id: string): string {
  return `${FILE_ROUTE_BASE}/about/${encodeURIComponent(id)}`;
}

/** Teaching statement / material, by its Studio `_key`. */
export function teachingFileHref(key: string): string {
  return `${FILE_ROUTE_BASE}/teaching/${encodeURIComponent(key)}`;
}

/** Which About link a "CV password" / "Resume password" belongs to (by label). */
export function lockedLinkFor(label: string): AboutLockedLink | null {
  const l = label.trim();
  if (/^cv$/i.test(l)) return "cv";
  if (/^r[eé]sum[eé]$/i.test(l)) return "resume";
  return null;
}

/**
 * Whether an About link sits behind the password dialog: Studio's switch, or
 * — when it was never set — links labelled CV / Resume. Shared by the About
 * page (lib/aboutFromSanity) and the file route so both agree.
 */
export function aboutLinkLocked(
  label: string,
  passwordProtected: boolean | null | undefined,
): boolean {
  return passwordProtected ?? /^(cv|resume)$/i.test(label.trim());
}
