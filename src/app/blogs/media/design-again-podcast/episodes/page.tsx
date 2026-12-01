import PodcastRoute, { podcastMetadata } from "@/components/PodcastRoute";

// /blogs/media/design-again-podcast/episodes — Episodes tab (Figma 1620:18102 /
// 1787:39214). Was the main address until Dec 1, when About took it.

export const revalidate = 60;

export function generateMetadata() {
  return podcastMetadata("episodes");
}

export default function PodcastEpisodesPage() {
  return <PodcastRoute tab="episodes" />;
}
