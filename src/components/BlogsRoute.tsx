import type { Metadata } from "next";
import BlogsBody from "@/components/BlogsBody";
import Nav from "@/components/Nav";
import { blogsFromSanity } from "@/lib/blogsFromSanity";
import type { BlogsTab } from "@/lib/blogsPaths";
import { pageMetadataFromSanity } from "@/lib/pageMetadata";
import { getBlogsPage, getPodcastPageOn, getSiteSettings } from "@/sanity/fetch";

// Words + Media (Figma 2627-4448 / 2729-2736 / 308-4566) on one of its three
// tabs, each with its own address since Dec 1 (lib/blogsPaths.ts):
// app/blogs/page.tsx, app/blogs/publications/page.tsx, app/blogs/media/page.tsx.

// One title for all three tabs, as with ?view= before: switching tabs only
// swaps the address in place, so a per-tab title would go stale.
export async function blogsTabMetadata(): Promise<Metadata> {
  const [page, site] = await Promise.all([getBlogsPage(), getSiteSettings()]);
  return pageMetadataFromSanity(page?.seo, {
    title: "Words + Media — Fas Lebbie, Ph.D.",
    description:
      site?.siteDescription?.trim() ||
      "Writing, talks, podcasts, and interviews on design leadership, systems, and post-extractive design.",
    ogImage: site?.ogImage,
    ogImageAlt: site?.ogImageAlt,
  });
}

export default async function BlogsRoute({ tab }: { tab: BlogsTab }) {
  const [blogsPage, podcastPageOn] = await Promise.all([getBlogsPage(), getPodcastPageOn()]);
  const { posts, mediaFeatured, media, publications } = blogsFromSanity(blogsPage);
  return (
    <>
      <Nav dark />
      <BlogsBody
        posts={posts}
        mediaFeatured={mediaFeatured}
        media={media}
        publications={publications}
        initialTab={tab}
        podcastPageOn={podcastPageOn}
      />
    </>
  );
}
