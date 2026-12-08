"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import BlogsWatermark from "@/components/BlogsWatermark";
import {
  ListFilterFrame,
  filterCounts,
  matchesFirst,
  useCategoryFilter,
} from "@/components/CategoryFilter";
import MediaBody from "@/components/MediaBody";
import MediaPopup from "@/components/MediaPopup";
import ViewToggle from "@/components/ViewToggle";
import WordsPublications from "@/components/WordsPublications";
import { useBlogListScrollFade } from "@/hooks/useBlogListScrollFade";
import { usePopupRoute } from "@/hooks/usePopupRoute";
import { mediaFeaturedSlug } from "@/lib/blogs";
import {
  BLOGS_TAB_PATHS,
  BLOGS_TABS as TABS,
  blogsTabFromPath,
  type BlogsTab as Tab,
} from "@/lib/blogsPaths";
import { STICKY_UNDER_NAV } from "@/lib/navLayout";
import { contentDrift, revealBlur, revealOpacity } from "@/lib/reveal";
import { useReveal } from "@/lib/useReveal";
import type { BlogPost, MediaFeatured, MediaItem, PublicationsData } from "@/lib/blogs";
import { BLOG_CATEGORIES } from "@/lib/blogCategories";

// ".words" is ".publications" since Nov 17 (Fas, Nov 16 evening: "change
// words to publication"). Each tab has its own address since Dec 1 (no query
// strings — Fas, Nov 20): /blogs, /blogs/publications, /blogs/media
// (lib/blogsPaths.ts); old ?view= links 308 there (app/blogs/page.tsx).

const postCategories = (p: BlogPost) => p.categories;

/** The ".blogs" list. Filter (Fas's Dec 6 QA, N9): the Work filter with the
 *  topics ticked in Studio ("Categories (filter)"); hidden until a post has
 *  one. Picked posts first, the rest dimmed, as on Work. */
function BlogsList({ posts }: { posts: BlogPost[] }) {
  const filter = useCategoryFilter();
  const counts = useMemo(() => filterCounts(posts, BLOG_CATEGORIES, postCategories), [posts]);
  const options = BLOG_CATEGORIES.filter((c) => counts[c] > 0);
  const on = options.length > 0;
  const rows = matchesFirst(posts, filter.active, postCategories);
  const dim = (dimmed: boolean) => (on ? (dimmed ? " list-filter-item list-filter-dim" : " list-filter-item") : "");
  // A new order (or the chip above the list) moves the posts without a
  // scroll: re-run the scroll fade so each post's size / fade fits its place.
  const reordered = `${filter.active}|${filter.showChip}`;
  useEffect(() => {
    window.dispatchEvent(new Event("scroll"));
  }, [reordered]);
  return (
    <ListFilterFrame filter={filter} options={options} counts={counts} label="Filter Blogs">
      {/* Mobile 16:2335 — 85px stack. Desktop keeps vh rhythm. */}
      <div className="flex w-full max-w-[700px] flex-col gap-[85px] pt-[52px] pb-[28vh] lg:gap-[12vh] lg:pt-[10vh] lg:pb-[32vh]">
        {rows.map(({ item: post, dimmed }) => (
          <article
            key={post.slug}
            data-blog-scroll-item
            className="flex flex-col items-center origin-center text-center will-change-[transform,opacity] transition-[transform,opacity] duration-[250ms] ease-out"
          >
            <p className={`reckless-prose text-[14px] font-normal leading-[1.19] text-black lg:text-[18px] lg:leading-[1.15]${dim(dimmed)}`}>
              {post.meta}
            </p>
            <Link
              href={`/blogs/${encodeURIComponent(post.slug)}`}
              data-cursor="hover"
              className={`mt-[21px] reckless-prose text-[24px] font-normal capitalize leading-[1.5] tracking-[-0.5px] text-accent underline decoration-1 underline-offset-[6px] lg:mt-7 lg:text-[42px] lg:leading-[1.37] lg:tracking-[-1.28px]${dim(dimmed)}`}
            >
              {post.title}
            </Link>
          </article>
        ))}
      </div>
    </ListFilterFrame>
  );
}

/** The tab in the address bar (a Back-restored page can differ from the route's). */
function tabInAddressBar(): Tab | null {
  if (typeof window === "undefined") return null;
  return blogsTabFromPath(window.location.pathname);
}

export default function BlogsBody({
  posts,
  mediaFeatured,
  media,
  publications,
  initialTab = "blogs",
  initialMediaId = null,
  podcastPageOn = false,
}: {
  posts: BlogPost[];
  mediaFeatured: MediaFeatured | null;
  media: MediaItem[];
  publications: PublicationsData;
  /** The route's tab: /blogs, /blogs/publications, /blogs/media[/<talk>]. */
  initialTab?: Tab;
  /** /blogs/media/<slug> — opens on .media with that popup up (Nov 17). */
  initialMediaId?: string | null;
  /** Studio "Show podcast page" (Nov 30, read on the server). */
  podcastPageOn?: boolean;
}) {
  const [tab, setTabState] = useState<Tab>(() => tabInAddressBar() ?? initialTab);
  // The tab follows the address (Fas, Dec 6 QA X8, same fix as Teaching): nav
  // "Words + Media" while on /blogs/media can keep this component mounted and
  // only change the path, and Back / Forward change it too. usePathname
  // follows Next navigations and our own pushState / replaceState calls.
  const pathname = usePathname();
  const [syncedPath, setSyncedPath] = useState(pathname);
  if (pathname !== syncedPath) {
    setSyncedPath(pathname);
    const t = blogsTabFromPath(pathname);
    if (t && t !== tab) setTabState(t);
  }
  // A new tab opens at its top (toggle, nav, Back / Forward). Not on mount:
  // Back from a post keeps the list where it was.
  const shownTab = useRef(tab);
  useLayoutEffect(() => {
    if (shownTab.current === tab) return;
    shownTab.current = tab;
    window.scrollTo(0, 0);
  }, [tab]);
  // Switching tabs adds a history entry, so Back returns to the other tab
  // (was replaceState: Back left Words + Media).
  const setTab = (next: Tab) => {
    if (next === tab) return;
    setTabState(next);
    const path = BLOGS_TAB_PATHS[next];
    if (window.location.pathname !== path) window.history.pushState(null, "", path);
  };
  // Each media popup has an address: /blogs/media/<talk slug> (the featured
  // podcast uses its title slug). Closing returns to /blogs/media.
  // Podcast page on (Nov 30): the featured podcast is its own page
  // (/blogs/media/design-again-podcast, linked from its card), so it leaves
  // the carousel. Off: its "Coming Soon" popup is the carousel's first item.
  const popupFeatured = podcastPageOn ? null : mediaFeatured;
  const mediaIds = useMemo(
    () => [
      ...(popupFeatured ? [mediaFeaturedSlug(popupFeatured)] : []),
      ...media.map((m) => m.slug),
    ],
    [popupFeatured, media],
  );
  const {
    openId: openMediaId,
    open: openMedia,
    navigate: navigateMedia,
    close: closeMedia,
  } = usePopupRoute(BLOGS_TAB_PATHS.media, mediaIds, initialMediaId, BLOGS_TAB_PATHS.media);
  const openMediaCarousel = openMediaId ? mediaIds.indexOf(openMediaId) : null;
  const setOpenMediaCarousel = (i: number) => {
    const id = mediaIds[i];
    if (id) openMedia(id);
  };
  // A talk popup is always on .media (/blogs/media/<talk>), so keep .media behind it.
  const activeTab: Tab = openMediaId ? "media" : tab;
  // .media "See More" (Nov 24, phones / tablets since the Nov 24 evening
  // call): kept here so it survives a talk popup closing.
  const [mediaExpanded, setMediaExpanded] = useState(false);
  // Desktop .media with the podcast runs edge to edge: the podcast panel sits
  // flush with the window's left edge (Figma Final Cleanup 1392:16974). Its
  // bottom padding moves into the talks column (MediaBody), so the fixed panel
  // doesn't get pushed up in the last 64 px of scroll.
  const mediaEdgeToEdge =
    activeTab === "media" && (!!mediaFeatured || media.some((m) => m.featured));

  const { r, pin } = useReveal(true);
  const opacity = revealOpacity(r);
  const blurPx = revealBlur(r);
  const blur = blurPx ? `blur(${blurPx}px)` : undefined;

  useBlogListScrollFade(activeTab === "blogs");

  return (
    <div className="relative">
      {/* Figma 318:6052 / 308:4566 — large centered wordmark behind content. */}
      <BlogsWatermark />

      <div className={STICKY_UNDER_NAV}>
        {/* Toggle sits directly under the nav — same as Work/Build/Teaching (.txt/.img). */}
        <div
          style={{
            opacity,
            filter: blur,
            pointerEvents: r < 0.7 ? "none" : undefined,
          }}
          className="will-change-[opacity,filter]"
        >
          <ViewToggle
            views={TABS}
            value={activeTab}
            onChange={setTab}
            className="gap-8 sm:gap-12 lg:gap-[84px]"
          />
        </div>
        <main
          className={`relative z-10 mx-auto w-full max-w-[1440px] px-6 pb-12 pt-6 max-lg:pt-6 lg:pt-12 ${
            mediaEdgeToEdge ? "lg:max-w-none lg:px-0 lg:pb-0" : "lg:px-12 lg:pb-16"
          }`}
        >
          <div
            style={{
              opacity,
              filter: blur,
              transform: contentDrift(r),
              pointerEvents: r < 0.7 ? "none" : undefined,
            }}
            className="flex w-full flex-col items-center will-change-[opacity,filter,transform]"
          >
            {activeTab === "blogs" ? (
              <BlogsList posts={posts} />
            ) : activeTab === "publications" ? (
              /* Figma 2729:2736 — centered 1129px block, numbered rows. */
              <WordsPublications publications={publications} />
            ) : (
              /* Figma 1392:16974 (desktop, Final Cleanup) / 3330:17914 — Design Again panel + talk grid. */
              <MediaBody
                featured={mediaFeatured}
                talks={media}
                onOpenFeatured={
                  popupFeatured ? () => setOpenMediaCarousel(0) : undefined
                }
                onOpenTalk={(talkIndex) =>
                  setOpenMediaCarousel(
                    (popupFeatured ? 1 : 0) + talkIndex,
                  )
                }
                expanded={mediaExpanded}
                onExpandedChange={setMediaExpanded}
              />
            )}
          </div>
        </main>
      </div>
      {/* Pin scroll distance (desktop only) for the watermark recede. */}
      <div aria-hidden className="hidden lg:block" style={{ height: pin }} />

      <MediaPopup
        index={openMediaCarousel}
        featured={popupFeatured}
        talks={media}
        onNavigate={(i) => {
          const id = mediaIds[i];
          if (id) navigateMedia(id);
        }}
        onClose={closeMedia}
      />
    </div>
  );
}
