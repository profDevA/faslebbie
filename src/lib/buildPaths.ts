/**
 * Build addresses — clean paths, no query string (Fas doesn't like ?params;
 * Xian, Nov 20 — same rule as Teaching, lib/teachingPaths.ts):
 *   /build             .txt
 *   /build/img         .img (the gallery), Dec 1
 *   /build/<project>   that project's popup (Nov 20)
 * Old /build?view=… and /build?project=… links 308 here (app/build/page.tsx).
 */
export type BuildView = "txt" | "img";

export const BUILD_VIEWS = ["txt", "img"] as const;

export const BUILD_VIEW_PATHS: Record<BuildView, string> = {
  txt: "/build",
  img: "/build/img",
};

export function buildProjectPath(id: string): string {
  return `/build/${encodeURIComponent(id)}`;
}

/** The view an address shows; null for a project popup (keeps the view behind it). */
export function buildViewFromPath(pathname: string): BuildView | null {
  const p = pathname.replace(/\/$/, "");
  if (p === BUILD_VIEW_PATHS.txt) return "txt";
  if (p === BUILD_VIEW_PATHS.img) return "img";
  return null;
}
