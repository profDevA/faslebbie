import { defineField, defineType } from "sanity";
import { pageSeoField } from "../objects/pageSeo";

// Singleton for the /blogs page: blog posts and media entries.
export const blogsPage = defineType({
  name: "blogsPage",
  title: "Blogs & Media Page",
  type: "document",
  groups: [
    { name: "blog", title: "Blog", default: true },
    { name: "words", title: "Publications" },
    { name: "media", title: "Media" },
    { name: "seo", title: "SEO" },
  ],
  fields: [
    defineField({
      name: "posts",
      title: "Blog posts",
      type: "array",
      of: [{ type: "blogPostItem" }],
      group: "blog",
    }),
    defineField({
      name: "currentProjects",
      title: "Articles & Papers",
      description: "Shown as \"Articles & Papers\" on .publications (Fas, Nov 18). Only the final (green) items from the collaboration doc.",
      type: "array",
      of: [{ type: "publicationItem" }],
      group: "words",
    }),
    defineField({
      name: "books",
      title: "Books",
      type: "array",
      of: [{ type: "publicationItem" }],
      group: "words",
    }),
    defineField({
      name: "journals",
      title: "Journals (not shown on the site since Nov 18)",
      description: "Fas, Nov 18: only Articles & Papers and Books. Kept for reference; nothing here appears on the site.",
      type: "array",
      of: [{ type: "publicationItem" }],
      group: "words",
    }),
    defineField({
      name: "mediaFeatured",
      title: "Design Again (featured)",
      type: "mediaFeatured",
      group: "media",
      description:
        "Hero podcast block at the top of `.media`. Talks use Media entries below. A talk switched to \"Feature on the Media page\" takes this panel; the podcast then shows as the first card in the grid.",
    }),
    defineField({
      name: "media",
      title: "Talks & videos",
      type: "array",
      of: [{ type: "mediaEntry" }],
      group: "media",
      // One featured talk at a time (Fas, Nov 24: "select one, that becomes
      // the feature one").
      validation: (r) =>
        r.custom((items) => {
          const n = (items as { featured?: boolean }[] | undefined)?.filter((m) => m?.featured).length ?? 0;
          return n > 1
            ? `${n} talks are set to "Feature on the Media page". Only one can be featured: switch the others off.`
            : true;
        }),
    }),
    pageSeoField,
  ],
  preview: { prepare: () => ({ title: "Blogs & Media Page" }) },
});
