import type { Metadata } from "next";
import { notFound } from "next/navigation";
import MediaItemRoute, { mediaItemMetadata } from "@/components/MediaItemRoute";
import Nav from "@/components/Nav";
import PodcastBody from "@/components/PodcastBody";
import { blogsFromSanity } from "@/lib/blogsFromSanity";
import { pageMetadataFromSanity } from "@/lib/pageMetadata";
import {
  PODCAST_SLUG,
  podcastFromSanity,
  podcastHasAbout,
  podcastPageOn,
  type PodcastTab,
} from "@/lib/podcast";
import { getBlogsPage, getPodcastPage, getSiteSettings } from "@/sanity/fetch";

// Shared by the three podcast routes (app/blogs/media/design-again-podcast:
// page.tsx = Episodes, articles/page.tsx, about/page.tsx). One client body
// renders all three tabs; switching tabs changes the address in place.
// Studio "Show podcast page" off (or no document): the Episodes address is
// the podcast's "Coming Soon" popup over Media, as before Nov 30
// (MediaItemRoute, the [talk] page), and Articles / About are 404s.

async function loadPodcast() {
  const [doc, blogsPage] = await Promise.all([getPodcastPage(), getBlogsPage()]);
  return {
    on: podcastPageOn(doc),
    data: podcastFromSanity(doc, blogsFromSanity(blogsPage).mediaFeatured),
  };
}

const TAB_TITLE: Record<PodcastTab, string | null> = {
  episodes: null,
  articles: "Articles",
  about: "About the show",
};

export async function podcastMetadata(tab: PodcastTab): Promise<Metadata> {
  const [{ on, data }, site] = await Promise.all([loadPodcast(), getSiteSettings()]);
  if (!on) {
    if (tab !== "episodes") notFound();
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
    if (tab !== "episodes") notFound();
    return <MediaItemRoute raw={PODCAST_SLUG} />;
  }
  // About is a tab only once it has content (Studio → Design Again Podcast).
  if (tab === "about" && !podcastHasAbout(data)) notFound();
  return (
    <>
      <Nav dark />
      <PodcastBody data={data} initialTab={tab} />
    </>
  );
}
