import BlogsRoute, { blogsTabMetadata } from "@/components/BlogsRoute";

// /blogs/media — Words + Media on its .media tab (was /blogs?view=media; no
// query strings since Dec 1 — Fas, Nov 20). A static folder, so "media" is
// never read as a blog post by /blogs/[slug]. Talks: /blogs/media/<talk>.

export const revalidate = 60;

export function generateMetadata() {
  return blogsTabMetadata();
}

export default function MediaIndexPage() {
  return <BlogsRoute tab="media" />;
}
