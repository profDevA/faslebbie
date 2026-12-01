import type { MetadataRoute } from "next";

import { mediaFeaturedSlug } from "@/lib/blogs";
import { blogsFromSanity } from "@/lib/blogsFromSanity";
import { buildFromSanity } from "@/lib/buildFromSanity";
import {
  PODCAST_TAB_PATHS,
  podcastFromSanity,
  podcastHasAbout,
  podcastPageOn,
} from "@/lib/podcast";
import { teachingFromSanity } from "@/lib/teachingFromSanity";
import { STUDENT_PROJECTS_PATH, studentProjectPath } from "@/lib/teachingPaths";
import { researchSectionOrder } from "@/lib/research";
import { researchFromSanity } from "@/lib/researchFromSanity";
import { SITE_URL } from "@/lib/siteUrl";
import { getBlogsPage, getBuildPage, getPodcastPage, getResearchPage, getSitemapStudies, getTeachingPage } from "@/sanity/fetch";

// /sitemap.xml — every page and every popup address, so search engines can
// find them (Fas, Nov 16 evening: "there's no URL for them so no one can find
// them… Google SEO… they were failing"). Built from Sanity, so new case
// studies, blog posts and talks appear on their own (refreshed every 60 s).
//
// Left out on purpose:
//  - password-protected case studies (NDA work; only open studies are listed)
//  (Build projects and student projects are listed since Nov 20 —
//  /build/<project> and /teaching/student-projects/<student> are real pages.)
//  - ?view= variants of listing pages (same page)

export const revalidate = 60;

const url = (path: string) => `${SITE_URL}${path}`;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [studies, blogsPage, researchPage, buildPage, teachingPage, podcastPage] = await Promise.all([
    getSitemapStudies(),
    getBlogsPage(),
    getResearchPage(),
    getBuildPage(),
    getTeachingPage(),
    getPodcastPage(),
  ]);
  const blogs = blogsFromSanity(blogsPage);
  const research = researchFromSanity(researchPage);
  const buildProjects = buildFromSanity(buildPage).projects.map((p) => ({
    url: url(`/build/${encodeURIComponent(p.id)}`),
    changeFrequency: "yearly" as const,
    priority: 0.5,
  }));
  const studentProjects = [
    { url: url(STUDENT_PROJECTS_PATH), changeFrequency: "monthly" as const, priority: 0.6 },
    ...teachingFromSanity(teachingPage).students.map((s) => ({
      url: url(studentProjectPath(s.id)),
      changeFrequency: "yearly" as const,
      priority: 0.4,
    })),
  ];

  const pages: MetadataRoute.Sitemap = [
    { url: url("/"), changeFrequency: "monthly", priority: 1 },
    { url: url("/about"), changeFrequency: "monthly", priority: 0.9 },
    { url: url("/about/testimonials"), changeFrequency: "monthly", priority: 0.5 },
    { url: url("/work"), changeFrequency: "monthly", priority: 0.9 },
    { url: url("/build"), changeFrequency: "monthly", priority: 0.7 },
    { url: url("/approach"), changeFrequency: "monthly", priority: 0.8 },
    { url: url("/research"), changeFrequency: "monthly", priority: 0.8 },
    { url: url("/teaching"), changeFrequency: "monthly", priority: 0.8 },
    { url: url("/teaching/exhibition"), changeFrequency: "yearly", priority: 0.5 },
    { url: url("/blogs"), changeFrequency: "weekly", priority: 0.8 },
    // Words + Media tabs, own addresses since Dec 1 (were ?view=).
    { url: url("/blogs/publications"), changeFrequency: "monthly", priority: 0.6 },
    { url: url("/blogs/media"), changeFrequency: "monthly", priority: 0.6 },
  ];

  const researchSections = researchSectionOrder
    .filter((id) => research.sections[id])
    .map((id) => ({ url: url(`/research/${id}`), changeFrequency: "yearly" as const, priority: 0.6 }));

  // Each field note: /research/field-notes/<n> (Nov 18).
  const fieldNotes = research.sections["field-notes"];
  const notes =
    fieldNotes?.kind === "field-notes"
      ? fieldNotes.notes.map((_, i) => ({
          url: url(`/research/field-notes/${i + 1}`),
          changeFrequency: "yearly" as const,
          priority: 0.5,
        }))
      : [];

  const caseStudies = studies
    .filter((s) => !s.passwordProtected)
    .map((s) => ({
      url: url(`/work/${encodeURIComponent(s.slug)}`),
      lastModified: s._updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    }));

  const posts = blogs.posts.map((p) => ({
    url: url(`/blogs/${encodeURIComponent(p.slug)}`),
    changeFrequency: "yearly" as const,
    priority: 0.7,
  }));

  // Studio "Show podcast page" off: the featured podcast's "Coming Soon" popup
  // address (its title slug) is listed with the talks, as before Nov 30. On:
  // the podcast page's own addresses below instead.
  const podcastOn = podcastPageOn(podcastPage);
  const media = [
    ...(blogs.mediaFeatured && !podcastOn ? [mediaFeaturedSlug(blogs.mediaFeatured)] : []),
    ...blogs.media.map((m) => m.slug),
  ]
    .filter(Boolean)
    .map((slug) => ({
      url: url(`/blogs/media/${encodeURIComponent(slug)}`),
      changeFrequency: "yearly" as const,
      priority: 0.5,
    }));

  // Design Again podcast page (Nov 30), once switched on. Since Dec 1 the
  // main address is About (Episodes while About has no content, and then
  // …/episodes would only repeat it, so it's left out); Articles only once
  // it has items (empty = the "No articles yet" screen).
  const podcastData = podcastFromSanity(podcastPage, blogs.mediaFeatured);
  const podcast = podcastOn
    ? [
        { url: url(PODCAST_TAB_PATHS.about), changeFrequency: "weekly" as const, priority: 0.6 },
        ...(podcastHasAbout(podcastData)
          ? [{ url: url(PODCAST_TAB_PATHS.episodes), changeFrequency: "weekly" as const, priority: 0.6 }]
          : []),
        ...(podcastData.articles.length
          ? [{ url: url(PODCAST_TAB_PATHS.articles), changeFrequency: "monthly" as const, priority: 0.5 }]
          : []),
      ]
    : [];

  return [...pages, ...buildProjects, ...studentProjects, ...researchSections, ...notes, ...caseStudies, ...posts, ...podcast, ...media];
}
