import BlogsRoute, { blogsTabMetadata } from "@/components/BlogsRoute";

// /blogs/publications — Words + Media on its .publications tab (was
// /blogs?view=publications / ?view=words; no query strings since Dec 1 —
// Fas, Nov 20). A static folder, so it wins over /blogs/[slug].

export const revalidate = 60;

export function generateMetadata() {
  return blogsTabMetadata();
}

export default function PublicationsPage() {
  return <BlogsRoute tab="publications" />;
}
