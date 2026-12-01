/**
 * Words + Media addresses — clean paths, no query string (Fas doesn't like
 * ?params; Xian, Nov 20 — same rule as Teaching, lib/teachingPaths.ts):
 *   /blogs                .blogs (the writing list)
 *   /blogs/publications   .publications
 *   /blogs/media          .media (each talk popup: /blogs/media/<talk>)
 * Old /blogs?view=… links 308 here (app/blogs/page.tsx), Dec 1.
 */
export type BlogsTab = "blogs" | "publications" | "media";

export const BLOGS_TABS = ["blogs", "publications", "media"] as const;

export const BLOGS_TAB_PATHS: Record<BlogsTab, string> = {
  blogs: "/blogs",
  publications: "/blogs/publications",
  media: "/blogs/media",
};

/** An old `?view=` value → its tab (".words" is ".publications" since Nov 17). */
export function blogsTabFromView(view: string | null | undefined): BlogsTab {
  if (view === "media") return "media";
  if (view === "publications" || view === "words") return "publications";
  return "blogs";
}

/** The tab an address on this page shows; null for anything else (a post). */
export function blogsTabFromPath(pathname: string): BlogsTab | null {
  const p = pathname.replace(/\/$/, "");
  if (p === BLOGS_TAB_PATHS.blogs) return "blogs";
  if (p === BLOGS_TAB_PATHS.publications) return "publications";
  if (p === BLOGS_TAB_PATHS.media || p.startsWith(`${BLOGS_TAB_PATHS.media}/`)) return "media";
  return null;
}
