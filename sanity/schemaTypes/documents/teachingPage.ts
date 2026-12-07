import { defineField, defineType } from "sanity";
import { pageSeoField } from "../objects/pageSeo";
import { StudyPasswordInput } from "../../components/StudyPasswordInput";

// Singleton for the /teaching page: intro, sections, student works, exhibition.
export const teachingPage = defineType({
  name: "teachingPage",
  title: "Teaching Page",
  type: "document",
  groups: [
    { name: "prose", title: "Prose", default: true },
    { name: "students", title: "Student works" },
    { name: "exhibition", title: "Exhibition" },
    { name: "seo", title: "SEO" },
  ],
  fields: [
    defineField({ name: "intro", title: "Intro prose", type: "interactiveProse", group: "prose" }),
    defineField({
      name: "materials",
      title: "Teaching statement & materials",
      type: "array",
      group: "prose",
      description:
        "Links shown at the end of the Teaching text, in the same pills as About's CV / Resume (Fas, Nov 17: \"put my teaching statement and related materials in a place where people can access them\"). Add one item per link, e.g. \"Research Statement\" and \"Teaching Statement\": type the label, upload the PDF (or paste a link), and turn on \"Password protected\" to lock it like the CV / Resume (Fas QA Dec 6). Empty = nothing shown.",
      of: [
        {
          type: "object",
          name: "teachingMaterial",
          fields: [
            {
              name: "label",
              title: "Label",
              type: "string",
              description: "The pill text, e.g. Research Statement or Teaching Statement.",
              validation: (r) => r.required(),
            },
            {
              name: "pdf",
              title: "PDF",
              type: "file",
              options: { accept: "application/pdf" },
              description: "Preferred. When set, the site uses this file instead of the link below.",
            },
            { name: "href", title: "Or a link (URL)", type: "url", validation: (r) => r.uri({ scheme: ["http", "https", "mailto"] }) },
            {
              name: "passwordProtected",
              title: "Password protected",
              type: "boolean",
              initialValue: false,
              description:
                "Turn on to ask for a password before the file opens (same dialog as About's CV / Resume). Uses the own password below, or the Site Settings → Access password when that's empty.",
            },
            {
              name: "password",
              title: "Own password",
              type: "string",
              description:
                "Optional. Empty = the site Access password (Site Settings). Type a different one to give only this item its own password — the site password then won't open it.",
              hidden: ({ parent }) => !(parent as { passwordProtected?: boolean } | undefined)?.passwordProtected,
              components: { input: StudyPasswordInput },
            },
          ],
          preview: {
            select: {
              title: "label",
              href: "href",
              pdf: "pdf.asset.originalFilename",
              locked: "passwordProtected",
            },
            prepare: ({ title, href, pdf, locked }) => ({
              title: title || "Link",
              subtitle: [
                locked ? "Locked" : null,
                pdf ? `PDF: ${pdf}` : href || "No PDF or link — not shown",
              ]
                .filter(Boolean)
                .join(" · "),
            }),
          },
          validation: (Rule) =>
            Rule.custom((value: { href?: string; pdf?: { asset?: unknown } } | undefined) => {
              if (!value) return true;
              if (value.pdf?.asset || (value.href && value.href.trim())) return true;
              return "Add a PDF upload or a link.";
            }),
        },
      ],
    }),
    defineField({
      name: "sections",
      title: "Sections",
      type: "array",
      of: [{ type: "teachingSection" }],
      group: "prose",
    }),
    defineField({
      name: "students",
      title: "Student projects",
      type: "array",
      of: [{ type: "studentProject" }],
      group: "students",
    }),
    defineField({
      name: "studentsWorkIntro",
      title: "Student works intro",
      type: "text",
      rows: 5,
      description: "Intro paragraph on /teaching/students/[slug] detail pages.",
      group: "students",
    }),
    defineField({
      name: "exhibitionTitle",
      title: "Exhibition page title (SEO)",
      type: "string",
      description:
        "Browser tab title for /teaching/exhibition only. Not shown on the Student Works grid.",
      group: "exhibition",
    }),
    defineField({
      name: "exhibitionHeading",
      title: "Exhibition page heading",
      type: "string",
      initialValue: "My Student Exhibitions",
      group: "exhibition",
    }),
    defineField({
      name: "exhibitionIntro",
      title: "Exhibition page intro",
      type: "text",
      rows: 4,
      group: "exhibition",
    }),
    defineField({
      name: "exhibitionCta",
      title: "Exhibition page CTA",
      type: "string",
      initialValue: "See their case studies",
      group: "exhibition",
    }),
    defineField({
      name: "exhibitionTiles",
      title: "Exhibition tiles",
      type: "array",
      of: [{ type: "exhibitionTile" }],
      group: "exhibition",
    }),
    pageSeoField,
  ],
  preview: { prepare: () => ({ title: "Teaching Page" }) },
});
