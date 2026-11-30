import PodcastRoute, { podcastMetadata } from "@/components/PodcastRoute";

// /blogs/media/design-again-podcast/articles — Articles tab (Figma 1630:23991).

export const revalidate = 60;

export function generateMetadata() {
  return podcastMetadata("articles");
}

export default function PodcastArticlesPage() {
  return <PodcastRoute tab="articles" />;
}
