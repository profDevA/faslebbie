import PodcastRoute, { podcastMetadata } from "@/components/PodcastRoute";

// /blogs/media/design-again-podcast — the Design Again podcast page, Episodes
// tab (Nov 30; Figma Final Cleanup 1620:18102). A static folder, so it wins
// over /blogs/media/[talk]: the other talks keep their popups there.

export const revalidate = 60;

export function generateMetadata() {
  return podcastMetadata("episodes");
}

export default function PodcastEpisodesPage() {
  return <PodcastRoute tab="episodes" />;
}
