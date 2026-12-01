import { permanentRedirect } from "next/navigation";
import BlogsRoute, { blogsTabMetadata } from "@/components/BlogsRoute";
import { BLOGS_TAB_PATHS, blogsTabFromView } from "@/lib/blogsPaths";

// Blogs & Media (Figma 2627-4448 / 2729-2736 / 308-4566). Three tabs —
// ".blogs" (writing list), ".publications" (articles, books, journals; was ".words"), ".media" (talks grid).
// Each tab has its own address since Dec 1 (no query strings — Fas, Nov 20):
// /blogs, /blogs/publications, /blogs/media. Old ?view= links 308 there.

export function generateMetadata() {
  return blogsTabMetadata();
}

export default async function BlogsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const { view } = await searchParams;
  if (view !== undefined) permanentRedirect(BLOGS_TAB_PATHS[blogsTabFromView(view)]);
  return <BlogsRoute tab="blogs" />;
}
