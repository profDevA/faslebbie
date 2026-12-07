"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useMemo, useState } from "react";
import PagePortrait, { PORTRAIT_STICKY_TOP } from "@/components/PagePortrait";
import BuildContent from "@/components/BuildContent";
import BuildGallery from "@/components/BuildGallery";
import BuildProjectModal from "@/components/BuildProjectModal";
import BuildWatermark from "@/components/BuildWatermark";
import ViewToggle from "@/components/ViewToggle";
import type { BuildContentData } from "@/lib/buildFromSanity";
import {
  BUILD_VIEW_PATHS,
  BUILD_VIEWS,
  buildViewFromPath,
  type BuildView as View,
} from "@/lib/buildPaths";
import { LISTING_GRID, LISTING_SHELL, STICKY_UNDER_NAV } from "@/lib/navLayout";
import { contentDrift, portraitDrift, revealBlur, revealOpacity } from "@/lib/reveal";
import { useReveal } from "@/lib/useReveal";
import { useScrollTopOnMount } from "@/lib/useScrollTopOnMount";
import { usePopupRoute } from "@/hooks/usePopupRoute";

/** The view in the address bar (a Back-restored page can differ from the route's). */
function viewInAddressBar(): View | null {
  if (typeof window === "undefined") return null;
  return buildViewFromPath(window.location.pathname);
}

export default function BuildBody({
  content,
  initialView = "txt",
  initialProject = null,
}: {
  content: BuildContentData;
  /** The route's view: /build (.txt), /build/img (.img); a project popup opens on .txt. */
  initialView?: View;
  initialProject?: string | null;
}) {
  const intro = content.intro;
  const buildProjects = content.projects;

  useScrollTopOnMount();
  // Clean addresses since Dec 1 (no query strings — Fas, Nov 20; was
  // ?view=img): /build (.txt) and /build/img (.img).
  const [view, setViewState] = useState<View>(() => viewInAddressBar() ?? initialView);
  // The view follows the address (Fas, Dec 6 QA X8, same fix as Teaching):
  // nav "Build" while on /build/img can keep this component mounted and only
  // change the path, and Back / Forward change it too. usePathname follows
  // Next navigations and our own pushState / replaceState calls. A project
  // popup's address (/build/<project>) keeps the view behind it.
  const pathname = usePathname();
  const [syncedPath, setSyncedPath] = useState(pathname);
  if (pathname !== syncedPath) {
    setSyncedPath(pathname);
    const v = buildViewFromPath(pathname);
    if (v && v !== view) setViewState(v);
  }
  // A new view opens at its top (toggle, nav, Back / Forward).
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [view]);
  // Switching views adds a history entry, so Back returns to the other view
  // (was replaceState: Back left Build).
  const switchView = (next: View) => {
    if (next === view) return;
    setViewState(next);
    const path = BUILD_VIEW_PATHS[next];
    if (window.location.pathname !== path) window.history.pushState(null, "", path);
  };
  // Each project popup has an address, /build/<project> (Fas, Nov 19 QA: "I
  // don't see the URL changing for the build pages"): opening pushes it,
  // Previous / Next replace it, closing goes back to the view's address
  // (/build or /build/img), Back closes. Old /build?project=<id> links 308 to
  // /build/<id> (app/build/page.tsx).
  const projectIds = useMemo(() => buildProjects.map((p) => p.id), [buildProjects]);
  const { openId, open, navigate, close } = usePopupRoute(
    BUILD_VIEW_PATHS.txt,
    projectIds,
    initialProject && projectIds.includes(initialProject) ? initialProject : null,
    BUILD_VIEW_PATHS[view],
  );
  const { r, pin } = useReveal(view === "txt");

  const opacity = revealOpacity(r);
  const blurPx = revealBlur(r);
  const blur = blurPx ? `blur(${blurPx}px)` : undefined;

  const viewToggle = (
    <ViewToggle views={BUILD_VIEWS} value={view} onChange={switchView} />
  );

  return (
    <div className="relative">
      <BuildWatermark receded={view === "img"} />

      {view === "txt" ? (
        <>
          <div className={STICKY_UNDER_NAV}>
            <div
              style={{
                opacity,
                filter: blur,
                pointerEvents: r < 0.7 ? "none" : undefined,
              }}
              className="will-change-[opacity,filter]"
            >
              {viewToggle}
            </div>
            <main className={`relative z-10 ${LISTING_SHELL} ${LISTING_GRID} py-8 lg:py-16`}>
              <div
                className={`flex flex-col items-center lg:sticky lg:items-stretch lg:self-start ${PORTRAIT_STICKY_TOP}`}
              >
                <h1 className="sr-only">Build/Play Ground</h1>
                <PagePortrait
                  style={{ transform: portraitDrift(r) }}
                  className="relative z-10 will-change-transform"
                />
              </div>

              <div
                style={{
                  opacity,
                  filter: blur,
                  transform: contentDrift(r),
                  pointerEvents: r < 0.7 ? "none" : undefined,
                }}
                className="relative z-10 mt-4 will-change-[opacity,filter,transform] lg:mt-0"
              >
                <BuildContent
                  className="pb-24"
                  intro={intro}
                  onOpenProject={open}
                />
              </div>
            </main>
          </div>
          <div aria-hidden className="hidden lg:block" style={{ height: pin }} />
        </>
      ) : (
        <>
          {viewToggle}
          <main className="relative z-10 w-full pb-24 pt-6 max-lg:pt-6 lg:pt-12">
            <BuildGallery items={buildProjects} onOpen={open} />
          </main>
        </>
      )}

      <BuildProjectModal
        projects={buildProjects}
        openId={openId}
        onNavigate={navigate}
        onClose={close}
      />
    </div>
  );
}
