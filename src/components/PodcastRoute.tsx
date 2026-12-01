import type { Metadata } from "next";
import { notFound } from "next/navigation";
import MediaItemRoute, { mediaItemMetadata } from "@/components/MediaItemRoute";
import Nav from "@/components/Nav";
import PodcastBody from "@/components/PodcastBody";
import { blogsFromSanity } from "@/lib/blogsFromSanity";
import { pageMetadataFromSanity } from "@/lib/pageMetadata";
import { PODCAST_SLUG, podcastFromSanity, podcastPageOn, type PodcastTab } from "@/lib/podcast";
import { getBlogsPage, getPodcastPage, getSiteSettings } from "@/sanity/fetch";

// Shared by the three podcast routes (app/blogs/media/design-again-podcast:
// page.tsx = About, the main address since Dec 1; episodes/page.tsx;
// articles/page.tsx). The old …/about address 308s to the main one
// (next.config.ts). One client body renders all three tabs; switching tabs
// changes the address in place.
// Studio "Show podcast page" off (or no document): the main address is the
// podcast's "Coming Soon" popup over Media, as before Nov 30 (MediaItemRoute,
// the [talk] page), and Episodes / Articles are 404s.

async function loadPodcast() {
  const [doc, blogsPage] = await Promise.all([getPodcastPage(), getBlogsPage()]);
  return {
    on: podcastPageOn(doc),
    data: podcastFromSanity(doc, blogsFromSanity(blogsPage).mediaFeatured),
  };
}

/** Page title prefix. The main address (About; Episodes while About has no
 *  content) is the plain "Design Again Podcast — Words + Media — …". */
const TAB_TITLE: Record<PodcastTab, string | null> = {
  about: null,
  episodes: "Episodes",
  articles: "Articles",
};

/** The route at the main address (PODCAST_PATH). */
const MAIN_TAB: PodcastTab = "about";

export async function podcastMetadata(tab: PodcastTab): Promise<Metadata> {
  const [{ on, data }, site] = await Promise.all([loadPodcast(), getSiteSettings()]);
  if (!on) {
    if (tab !== MAIN_TAB) notFound();
    return mediaItemMetadata(PODCAST_SLUG);
  }
  const prefix = TAB_TITLE[tab] ? `${TAB_TITLE[tab]} — ` : "";
  return pageMetadataFromSanity(undefined, {
    title: `${prefix}${data.title} — Words + Media — Fas Lebbie, Ph.D.`,
    description: data.tagline || site?.siteDescription?.trim(),
    ogImage: site?.ogImage,
    ogImageAlt: site?.ogImageAlt,
  });
}

export default async function PodcastRoute({ tab }: { tab: PodcastTab }) {
  const { on, data } = await loadPodcast();
  if (!on) {
    if (tab !== MAIN_TAB) notFound();
    return <MediaItemRoute raw={PODCAST_SLUG} />;
  }
  // About is a tab only once it has content (Studio → Design Again Podcast);
  // until then the main address shows Episodes (PodcastBody falls back).
  return (
    <>
      <Nav dark />
      <PodcastBody data={data} initialTab={tab} />
    </>
  );
}
