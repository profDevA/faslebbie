import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import BlogsBody from "@/components/BlogsBody";
import Nav from "@/components/Nav";
import { mediaFeaturedSlug } from "@/lib/blogs";
import { blogsFromSanity } from "@/lib/blogsFromSanity";
import { pageMetadataFromSanity } from "@/lib/pageMetadata";
import { PODCAST_PATH } from "@/lib/podcast";
import { getBlogsPage, getPodcastPageOn, getSiteSettings } from "@/sanity/fetch";

// /blogs/media/<slug> — the .media tab with that talk / podcast popup open, so
// each one has an address (Fas, Nov 16 evening). Opening a popup on /blogs
// puts this address in the bar (usePopupRoute in BlogsBody).
// Shared by app/blogs/media/[talk]/page.tsx and, while Studio "Show podcast
// page" is off, app/blogs/media/design-again-podcast/page.tsx (PodcastRoute),
// which then shows the podcast's "Coming Soon" popup as before Nov 30.

async function load(raw: string) {
  let id = raw;
  try {
    id = decodeURIComponent(raw);
  } catch {}
  const data = blogsFromSanity(await getBlogsPage());
  const featured =
    data.mediaFeatured && mediaFeaturedSlug(data.mediaFeatured) === id
      ? data.mediaFeatured
      : null;
  const talk = featured ? null : data.media.find((m) => m.slug === id) ?? null;
  return { id, data, featured, talk };
}

export async function mediaItemMetadata(raw: string): Promise<Metadata> {
  const [{ featured, talk }, site] = await Promise.all([load(raw), getSiteSettings()]);
  const title = featured?.title ?? talk?.title;
  const description = featured?.listingBlurb ?? talk?.description;
  return pageMetadataFromSanity(undefined, {
    title: `${title ?? "Media"} — Words + Media — Fas Lebbie, Ph.D.`,
    description: description?.trim() || site?.siteDescription?.trim(),
    ogImage: site?.ogImage,
    ogImageAlt: site?.ogImageAlt,
  });
}

export default async function MediaItemRoute({ raw }: { raw: string }) {
  const [{ id, data, featured, talk }, podcastPageOn] = await Promise.all([
    load(raw),
    getPodcastPageOn(),
  ]);
  // Podcast page on: the podcast is its own page (static route
  // design-again-podcast/, which wins over [talk]). Only an older title slug
  // of the featured item still lands here; send it to that page.
  if (featured && podcastPageOn) redirect(PODCAST_PATH);
  if (!featured && !talk) notFound();
  return (
    <>
      <Nav dark />
      <BlogsBody
        posts={data.posts}
        mediaFeatured={data.mediaFeatured}
        media={data.media}
        publications={data.publications}
        viewFromUrl="media"
        initialMediaId={id}
        podcastPageOn={podcastPageOn}
      />
    </>
  );
}
