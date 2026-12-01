import type { Metadata } from "next";
import Nav from "@/components/Nav";
import BuildBody from "@/components/BuildBody";
import { buildFromSanity } from "@/lib/buildFromSanity";
import { pageMetadataFromSanity } from "@/lib/pageMetadata";
import { getBuildPage, getSiteSettings } from "@/sanity/fetch";

// /build/img — the Build page on its .img view (was /build?view=img; no query
// strings since Dec 1 — Fas, Nov 20). A static folder, so it wins over
// /build/[slug] (no project is called "img").

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const [page, site] = await Promise.all([getBuildPage(), getSiteSettings()]);
  return pageMetadataFromSanity(page?.seo, {
    title: "Build — Fas Lebbie, Ph.D.",
    description: site?.siteDescription?.trim(),
    ogImage: site?.ogImage,
    ogImageAlt: site?.ogImageAlt,
  });
}

export default async function BuildImgPage() {
  const content = buildFromSanity(await getBuildPage());
  return (
    <>
      <Nav dark />
      <BuildBody content={content} initialView="img" />
    </>
  );
}
