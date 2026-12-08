import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import BlogArticleLayout from "@/components/BlogArticleLayout";
import Nav from "@/components/Nav";
import PagerBar from "@/components/PagerBar";
import { blogsFromSanity } from "@/lib/blogsFromSanity";
import { pageMetadataFromSanity } from "@/lib/pageMetadata";
import { SITE_URL } from "@/lib/siteUrl";
import { hiResUrl } from "@/sanity/image";
import { getBlogsPage, getSiteSettings } from "@/sanity/fetch";

export const revalidate = 60;

/** The URL segment can arrive percent-encoded (e.g. a slug with ’), so compare
 *  the decoded value too — otherwise those posts 404. */
function findPost<T extends { slug: string }>(posts: T[], raw: string) {
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {}
  return posts.find((p) => p.slug === decoded || p.slug === raw);
}

export async function generateStaticParams() {
  const { posts } = blogsFromSanity(await getBlogsPage());
  // Prerender URL-safe slugs only: a Studio slug typed as a title ("Extractive
  // 2.0: The…") breaks the build on Windows (":" in the output path). Those
  // posts still render on request (dynamicParams defaults to true).
  return posts
    .filter((post) => /^[\w-]+$/.test(post.slug))
    .map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [blogsPage, site] = await Promise.all([getBlogsPage(), getSiteSettings()]);
  const { posts } = blogsFromSanity(blogsPage);
  const post = findPost(posts, slug);
  if (!post) return { title: "Blog — Fas Lebbie, Ph.D." };

  // Share image (sheet PAGE TRACKER audit rows 148 / 156): the post's cover,
  // else the site's share image. Without one, this page's openGraph replaced
  // the site's and posts shared with no picture.
  const cover = hiResUrl(post.cover?.trim(), 1200);
  return pageMetadataFromSanity(undefined, {
    title: `${post.title} — Fas Lebbie, Ph.D.`,
    description: post.description?.trim() || post.meta,
    ogImage: cover || site?.ogImage?.trim() || undefined,
    ogImageAlt: cover ? post.title : site?.ogImageAlt?.trim() || undefined,
  });
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [blogsPage, site] = await Promise.all([
    getBlogsPage(),
    getSiteSettings(),
  ]);
  const { posts } = blogsFromSanity(blogsPage);
  const post = findPost(posts, slug);
  if (!post) notFound();

  const defaultAuthorAvatar =
    site?.masterPortrait?.trim() || "/portrait-master.png";
  // Absolute: LinkedIn / X / Threads (and a pasted copy) need the full address.
  const shareUrl = `${SITE_URL}/blogs/${encodeURIComponent(post.slug)}`;
  // Previous / Next in the /blogs list order, wrapping like case studies.
  const i = posts.indexOf(post);
  const n = posts.length;
  const postHref = (p: (typeof posts)[number]) =>
    `/blogs/${encodeURIComponent(p.slug)}`;
  const prevHref = postHref(posts[(i - 1 + n) % n]);
  const nextHref = postHref(posts[(i + 1) % n]);

  return (
    <>
      <Nav dark />
      {/* 83 = the dark nav's 82 px bar + its 1 px bottom border; with 82 the
          page was 1 px taller than the window (second scrollbar, D2 R9). */}
      <main className="flex min-h-0 flex-1 flex-col bg-close max-lg:overflow-visible max-lg:[--blog-cover-peek:24svh] max-lg:[--blog-mobile-chrome:7rem] lg:max-h-[calc(100dvh-83px)] lg:overflow-hidden">
        <div className="flex h-14 shrink-0 items-center border-b border-black/15 bg-white px-6 sm:h-16 sm:px-8">
          <Link
            href="/blogs"
            className="font-grotesk text-[12px] font-light text-black underline underline-offset-2 sm:text-[16px]"
          >
            Blogs / {post.title}
          </Link>
        </div>
        <BlogArticleLayout
          post={post}
          shareUrl={shareUrl}
          defaultAuthorAvatar={defaultAuthorAvatar}
          className="grid w-full flex-1 grid-cols-1 max-lg:overflow-visible lg:min-h-0 lg:grid-cols-2 lg:overflow-hidden"
        />
        {n > 1 ? (
          <PagerBar
            prevHref={prevHref}
            nextHref={nextHref}
            dots={{ hrefs: posts.map(postHref), labels: posts.map((p) => p.title), active: i }}
          />
        ) : null}
      </main>
    </>
  );
}
