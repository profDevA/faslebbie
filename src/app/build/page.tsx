import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import Nav from "@/components/Nav";
import BuildBody from "@/components/BuildBody";
import { buildFromSanity } from "@/lib/buildFromSanity";
import { BUILD_VIEW_PATHS, buildProjectPath } from "@/lib/buildPaths";
import { pageMetadataFromSanity } from "@/lib/pageMetadata";
import { getBuildPage, getSiteSettings } from "@/sanity/fetch";

// Build / Play Ground page. Content is Sanity-driven (buildPage singleton).
// .txt here, .img at /build/img since Dec 1 (no query strings — Fas, Nov 20);
// old ?view= / ?project= links 308 to the clean address.

export async function generateMetadata(): Promise<Metadata> {
  const [page, site] = await Promise.all([getBuildPage(), getSiteSettings()]);
  return pageMetadataFromSanity(page?.seo, {
    title: "Build — Fas Lebbie, Ph.D.",
    description: site?.siteDescription?.trim(),
    ogImage: site?.ogImage,
    ogImageAlt: site?.ogImageAlt,
  });
}

export default async function BuildPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; project?: string }>;
}) {
  const params = await searchParams;
  // /build/<project> sends an unknown project back to /build.
  if (params.project) permanentRedirect(buildProjectPath(params.project));
  if (params.view === "img") permanentRedirect(BUILD_VIEW_PATHS.img);
  if (params.view !== undefined) permanentRedirect(BUILD_VIEW_PATHS.txt);
  const content = buildFromSanity(await getBuildPage());
  return (
    <>
      <Nav dark />
      <BuildBody content={content} initialView="txt" />
    </>
  );
}
