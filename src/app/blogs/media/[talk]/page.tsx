import type { Metadata } from "next";
import MediaItemRoute, { mediaItemMetadata } from "@/components/MediaItemRoute";

// /blogs/media/<slug> — the .media tab with that talk / podcast popup open, so
// each one has an address (Fas, Nov 16 evening). Opening a popup on /blogs
// puts this address in the bar (usePopupRoute in BlogsBody). The page itself
// is MediaItemRoute, shared with design-again-podcast/ while Studio "Show
// podcast page" is off (Nov 30).

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ talk: string }>;
}): Promise<Metadata> {
  const { talk: raw } = await params;
  return mediaItemMetadata(raw);
}

export default async function MediaItemPage({
  params,
}: {
  params: Promise<{ talk: string }>;
}) {
  const { talk: raw } = await params;
  return <MediaItemRoute raw={raw} />;
}
