import PodcastRoute, { podcastMetadata } from "@/components/PodcastRoute";

// /blogs/media/design-again-podcast/about — About the show (Figma 1657:34420).
// 404 until Studio has About text, an image or a host.

export const revalidate = 60;

export function generateMetadata() {
  return podcastMetadata("about");
}

export default function PodcastAboutPage() {
  return <PodcastRoute tab="about" />;
}
