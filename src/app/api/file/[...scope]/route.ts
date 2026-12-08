import type { NextRequest } from "next/server";
import { client } from "@/sanity/client";
import {
  ABOUT_FILE_QUERY,
  ACCESS_PASSWORD_QUERY,
  TEACHING_FILE_QUERY,
} from "@/sanity/queries";
import { aboutLinkLocked, lockedLinkFor } from "@/lib/protectedFiles";
import {
  fileCookieName,
  fileCookieSecret,
  verifyFileCookie,
  type FileScope,
} from "@/lib/fileAccess";

/**
 * Locked files, served by the server (D3, Dec 7):
 *   /api/file/about/cv | resume | <link _key>   (About → Links)
 *   /api/file/teaching/<_key>                   (Teaching → statements & materials)
 *
 * A locked item opens only with the matching HttpOnly unlock cookie from
 * `/api/access` (see `src/lib/fileAccess.ts`); without it the visitor goes
 * back to the page (302 /about or /teaching). The uploaded PDF is fetched
 * here and streamed back, so its cdn.sanity.io address never reaches the
 * browser; an item with only a Studio link (no upload) redirects to that
 * link once unlocked. Items that aren't locked redirect straight to the file.
 *
 * `?check=1` answers without the file: 204 = this browser may open it now,
 * 401 = show the password dialog (no / old / wrong cookie, or no password at
 * all). The About / Teaching pills ask this before opening, so a stale
 * "unlocked" flag in sessionStorage never bounces a visitor back silently.
 *
 * A locked item with no password at all (no own password and an empty Site
 * Settings Access password) stays locked: the route sends the visitor back
 * instead of serving the file to everyone (safer than the case-study gate,
 * which opens when no password is set).
 */
export const dynamic = "force-dynamic";

type FileItem = {
  label: string;
  pdfUrl: string;
  pdfMime: string;
  href: string;
  locked: boolean;
  /** Which unlock cookie opens it, and the password that cookie was made with. */
  scope: FileScope;
  ownPassword: string;
};

const noStore = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };

function plain(status: number, message: string) {
  return new Response(message, {
    status,
    headers: { ...noStore, "Content-Type": "text/plain; charset=utf-8" },
  });
}

/** Relative Location: right host behind nginx without trusting Host headers. */
function redirectTo(location: string) {
  return new Response(null, { status: 302, headers: { ...noStore, Location: location } });
}

/** A Studio link we're willing to redirect to (no javascript: etc.). */
function safeLink(href: string): string | null {
  const h = href.trim();
  if (!h) return null;
  if (/^(https?:|mailto:|tel:)/i.test(h)) return h;
  if (h.startsWith("/") && !h.startsWith("//")) return h;
  if (/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(h)) return `mailto:${h}`;
  return null;
}

function disposition(label: string) {
  const base = label.replace(/[\\/:*?"<>|\r\n]+/g, " ").trim() || "file";
  const ascii =
    base
      .normalize("NFKD")
      .replace(/[^\x20-\x7e]/g, "")
      .trim() || "file";
  return `inline; filename="${ascii}.pdf"; filename*=UTF-8''${encodeURIComponent(`${base}.pdf`)}`;
}

async function findAbout(id: string): Promise<FileItem | null> {
  const data = await client.fetch<{
    links?: {
      _key?: string;
      label?: string | null;
      href?: string | null;
      passwordProtected?: boolean | null;
      pdfUrl?: string | null;
      pdfMime?: string | null;
    }[];
    cvPassword?: string | null;
    resumePassword?: string | null;
  } | null>(ABOUT_FILE_QUERY, {}, { next: { revalidate: 30, tags: ["aboutPage"] } });
  const links = data?.links ?? [];
  // Same choice as lib/aboutFromSanity: CV / Resume by label, others by _key.
  const link =
    id === "cv" || id === "resume"
      ? links.find((l) => l.label && lockedLinkFor(l.label) === id)
      : links.find((l) => l._key === id && !(l.label && lockedLinkFor(l.label)));
  if (!link?.label) return null;
  const which = lockedLinkFor(link.label);
  const own = (
    (which === "cv" ? data?.cvPassword : which === "resume" ? data?.resumePassword : "") ?? ""
  ).trim();
  return {
    label: link.label.trim(),
    pdfUrl: link.pdfUrl ?? "",
    pdfMime: link.pdfMime ?? "",
    href: link.href ?? "",
    locked: aboutLinkLocked(link.label, link.passwordProtected),
    scope: which && own ? which : "site",
    ownPassword: which ? own : "",
  };
}

async function findTeaching(key: string): Promise<FileItem | null> {
  const m = await client.fetch<{
    label?: string | null;
    href?: string | null;
    passwordProtected?: boolean | null;
    password?: string | null;
    pdfUrl?: string | null;
    pdfMime?: string | null;
  } | null>(TEACHING_FILE_QUERY, { key }, { next: { revalidate: 30, tags: ["teachingPage"] } });
  if (!m?.label) return null;
  const locked = Boolean(m.passwordProtected);
  const own = locked ? (m.password ?? "").trim() : "";
  return {
    label: m.label.trim(),
    pdfUrl: m.pdfUrl ?? "",
    pdfMime: m.pdfMime ?? "",
    href: m.href ?? "",
    locked,
    scope: own ? `teaching-${key}` : "site",
    ownPassword: own,
  };
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ scope: string[] }> },
) {
  const parts = (await params).scope ?? [];
  const [area, id] = parts;
  const back = area === "about" ? "/about" : area === "teaching" ? "/teaching" : null;
  if (!back || parts.length !== 2 || !id || !/^[\w-]{1,64}$/.test(id)) {
    return plain(404, "Not found.");
  }

  let item: FileItem | null;
  try {
    item = area === "about" ? await findAbout(id) : await findTeaching(id);
  } catch {
    return plain(502, "Could not load the file right now.");
  }
  if (!item || (!item.pdfUrl && !safeLink(item.href))) return plain(404, "Not found.");

  const check = req.nextUrl.searchParams.get("check") === "1";

  // Not locked: nothing to protect — go straight to the file / link.
  if (!item.locked) return check ? new Response(null, { status: 204, headers: noStore }) : redirectTo(item.pdfUrl || safeLink(item.href)!);

  if (!fileCookieSecret()) {
    console.error("[api/file] ACCESS_COOKIE_SECRET is not set — locked files can't be served.");
    return plain(check ? 503 : 500, "This file can't be opened right now.");
  }

  let password = item.ownPassword;
  if (!password) {
    try {
      const site = await client.fetch<{ accessPassword?: string | null } | null>(
        ACCESS_PASSWORD_QUERY,
        {},
        { next: { revalidate: 30, tags: ["siteSettings"] } },
      );
      password = (site?.accessPassword ?? "").trim();
    } catch {
      return plain(502, "Could not load the file right now.");
    }
  }
  // No password at all → stays locked (see the note at the top).
  const cookie = req.cookies.get(fileCookieName(item.scope))?.value;
  if (!password || !verifyFileCookie(item.scope, password, cookie)) {
    return check ? plain(401, "Password needed.") : redirectTo(back);
  }
  if (check) return new Response(null, { status: 204, headers: noStore });

  if (!item.pdfUrl) return redirectTo(safeLink(item.href)!);

  const range = req.headers.get("range");
  let upstream: Response;
  try {
    upstream = await fetch(item.pdfUrl, {
      cache: "no-store",
      headers: {
        "accept-encoding": "identity",
        ...(range && /^bytes=[\d,\s-]+$/.test(range) ? { range } : {}),
      },
    });
  } catch {
    return plain(502, "Could not load the file right now.");
  }
  if (upstream.status === 416) {
    const cr = upstream.headers.get("content-range");
    return new Response(null, { status: 416, headers: { ...noStore, ...(cr ? { "Content-Range": cr } : {}) } });
  }
  if (!upstream.ok || !upstream.body) return plain(502, "Could not load the file right now.");

  const headers = new Headers({
    ...noStore,
    "Content-Type":
      item.pdfMime && item.pdfMime !== "application/octet-stream" ? item.pdfMime : "application/pdf",
    "Content-Disposition": disposition(item.label),
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
  });
  const encoded = upstream.headers.get("content-encoding");
  for (const h of ["content-length", "content-range", "accept-ranges", "last-modified", "etag"]) {
    const v = upstream.headers.get(h);
    if (v && !(h === "content-length" && encoded && encoded !== "identity")) headers.set(h, v);
  }
  return new Response(upstream.body, { status: upstream.status, headers });
}
