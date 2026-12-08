import { NextResponse } from "next/server";
import { client } from "@/sanity/client";
import {
  ABOUT_LINK_PASSWORDS_QUERY,
  ACCESS_PASSWORD_QUERY,
  STUDY_ACCESS_PASSWORD_QUERY,
  TEACHING_MATERIAL_PASSWORD_QUERY,
} from "@/sanity/queries";
import {
  clientIp,
  recordWrongAttempt,
  retryAfterSeconds,
} from "@/lib/accessRateLimit";
import {
  fileCookieName,
  fileCookieOptions,
  signFileCookie,
  type FileScope,
} from "@/lib/fileAccess";

/**
 * Soft access gate (Fas 08/09). Checks the visitor's password against
 * Site Settings → Access password — or, when `slug` names a protected case
 * study with its own password (Studio → the study → "Own password", Fas
 * Nov 16 evening), or `link` names the About CV / Resume with its own
 * (Studio → About Page → Links → "CV password" / "Resume password", Fas
 * Nov 23), or `material` names a locked Teaching statement / material with
 * its own (Studio → Teaching Page → the item → "Own password", Fas QA Dec 6
 * N2), against that one only. Passwords never ship in page props — only this
 * server route reads them.
 *
 * D3 (Dec 7): a correct password also sets the HttpOnly unlock cookie the
 * file route checks (`site`, `cv`, `resume` or `teaching-<key>`, see
 * `src/lib/fileAccess.ts`); a study's own password sets none (no files).
 * Wrong passwords are limited per IP (`src/lib/accessRateLimit.ts`).
 */
export async function POST(req: Request) {
  const ip = clientIp(req);
  const wait = retryAfterSeconds(ip);
  if (wait > 0) {
    return NextResponse.json(
      { ok: false, error: "Too many attempts. Please try again in a few minutes." },
      { status: 429, headers: { "Retry-After": String(wait) } },
    );
  }

  let body: { password?: string; slug?: string; link?: string; material?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  let expected = "";
  let scope: "study" | "link" | "material" | "site" = "site";
  const link = body.link === "cv" || body.link === "resume" ? body.link : null;
  const material =
    typeof body.material === "string" && /^[\w-]{1,64}$/.test(body.material)
      ? body.material
      : null;
  try {
    const opts = { next: { revalidate: 30, tags: ["siteSettings"] } };
    const slug = typeof body.slug === "string" ? body.slug.trim() : "";
    const [site, study, about, teaching] = await Promise.all([
      client.fetch<{ accessPassword?: string | null }>(ACCESS_PASSWORD_QUERY, {}, opts),
      slug
        ? client.fetch<{ passwordProtected?: boolean; accessPassword?: string | null } | null>(
            STUDY_ACCESS_PASSWORD_QUERY,
            { slug },
            opts,
          )
        : Promise.resolve(null),
      link
        ? client.fetch<{ cvPassword?: string | null; resumePassword?: string | null } | null>(
            ABOUT_LINK_PASSWORDS_QUERY,
            {},
            { next: { revalidate: 30, tags: ["aboutPage"] } },
          )
        : Promise.resolve(null),
      material
        ? client.fetch<{ passwordProtected?: boolean; password?: string | null } | null>(
            TEACHING_MATERIAL_PASSWORD_QUERY,
            { key: material },
            { next: { revalidate: 30, tags: ["teachingPage"] } },
          )
        : Promise.resolve(null),
    ]);
    const own = study?.passwordProtected ? (study.accessPassword ?? "").trim() : "";
    const ownLink = (
      (link === "cv" ? about?.cvPassword : link === "resume" ? about?.resumePassword : "") ?? ""
    ).trim();
    const ownMaterial = teaching?.passwordProtected ? (teaching.password ?? "").trim() : "";
    if (own) {
      expected = own;
      scope = "study";
    } else if (ownLink) {
      expected = ownLink;
      scope = "link";
    } else if (ownMaterial) {
      expected = ownMaterial;
      scope = "material";
    } else {
      expected = (site?.accessPassword ?? "").trim();
    }
  } catch {
    return NextResponse.json(
      { error: "Could not check the password right now." },
      { status: 500 },
    );
  }

  if (!expected) {
    // A locked file (CV / Resume / Teaching item) with no password at all —
    // no own password and an empty Site Settings Access password — stays
    // locked (D3, Dec 7: safer than serving it to everyone). The file route
    // refuses it too, so the dialog says so instead of pretending it opened.
    if (link || material) {
      return NextResponse.json(
        { ok: false, error: "This file isn't available right now." },
        { status: 403 },
      );
    }
    // No password configured — don't block case studies (Fas still wiring Studio).
    return NextResponse.json({ ok: true, configured: false, scope });
  }

  if ((body.password ?? "").trim() === expected) {
    const res = NextResponse.json({ ok: true, configured: true, scope });
    const fileScope: FileScope | null =
      scope === "link" && link
        ? link
        : scope === "material" && material
          ? `teaching-${material}`
          : scope === "site"
            ? "site"
            : null;
    const value = fileScope ? signFileCookie(fileScope, expected) : null;
    if (fileScope && value) {
      res.cookies.set(fileCookieName(fileScope), value, fileCookieOptions());
    }
    return res;
  }

  recordWrongAttempt(ip);
  return NextResponse.json(
    { ok: false, error: "Incorrect password." },
    { status: 401 },
  );
}
