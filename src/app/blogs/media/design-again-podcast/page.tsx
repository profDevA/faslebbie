import PodcastRoute, { podcastMetadata } from "@/components/PodcastRoute";

// /blogs/media/design-again-podcast — the Design Again podcast page. Opens on
// About since Dec 1 (Fas, Nov 30 podcast call: "The about will be the first
// thing"; Figma 1816:52283); Episodes while About has no content. A static
// folder, so it wins over /blogs/media/[talk]: the other talks keep their
// popups there.

export const revalidate = 60;

export function generateMetadata() {
  return podcastMetadata("about");
}

export default function PodcastAboutPage() {
  return <PodcastRoute tab="about" />;
}
