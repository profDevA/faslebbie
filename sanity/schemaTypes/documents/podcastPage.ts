import { defineArrayMember, defineField, defineType } from "sanity";

// Singleton for the Design Again podcast page (Nov 30):
// /blogs/media/design-again-podcast (Episodes), …/articles, …/about.
// Figma "Final Cleanup" → Media → green box (All episodes 1620:18102,
// Articles 1630:23991, About 1657:34420). The page title ("Design Again
// Podcast") and the tagline fallback stay in Blogs & Media → Media → Design
// Again (featured), which also feeds the card on the Media tab.
export const podcastPage = defineType({
  name: "podcastPage",
  title: "Design Again Podcast",
  type: "document",
  groups: [
    { name: "hero", title: "Hero", default: true },
    { name: "episodes", title: "Episodes" },
    { name: "articles", title: "Articles" },
    { name: "about", title: "About the show" },
  ],
  fields: [
    // ── Switch (Nov 30) ─────────────────────────────────────────────────
    defineField({
      name: "showPage",
      title: "Show podcast page",
      type: "boolean",
      group: "hero",
      initialValue: false,
      description:
        "Off: the site keeps the 'Coming Soon' popup (as before). On: the Media card opens this page. Turn on once episodes are filled in.",
    }),

    // ── Hero ────────────────────────────────────────────────────────────
    defineField({
      name: "heroImage",
      title: "Hero background",
      type: "image",
      options: { hotspot: true },
      group: "hero",
      description:
        "The wide orange texture behind the hero (Figma 1355 × 581), with no logo or text — the page adds \"Featured\", the logo and the tagline on top. Phones crop it around the hotspot. Empty = a plain dark-orange band.",
    }),
    defineField({
      name: "heroLogo",
      title: "Hero logo",
      type: "image",
      group: "hero",
      description:
        "The white \"design. again?\" wordmark (transparent PNG at 2× or SVG). Empty = the podcast title as text.",
    }),
    defineField({
      name: "tagline",
      title: "Tagline",
      type: "text",
      rows: 3,
      group: "hero",
      description:
        "Under the logo. Empty = the listing blurb from Blogs & Media → Media → Design Again (featured).",
    }),

    // ── Episodes ────────────────────────────────────────────────────────
    defineField({
      name: "episodes",
      title: "Episodes",
      type: "array",
      group: "episodes",
      description:
        "Shown in this order (drag to reorder; Figma lists the newest first). \"Play latest episode\" opens the one with the highest number.",
      of: [
        defineArrayMember({
          type: "object",
          name: "podcastEpisode",
          title: "Episode",
          fields: [
            defineField({ name: "number", title: "Episode number", type: "number", description: "Shown as \"Ep:10\"." }),
            defineField({ name: "title", title: "Title", type: "string", validation: (r) => r.required() }),
            defineField({
              name: "kind",
              title: "Type",
              type: "string",
              options: {
                list: [
                  { title: "Video", value: "video" },
                  { title: "Audio", value: "audio" },
                ],
                layout: "radio",
                direction: "horizontal",
              },
              initialValue: "audio",
            }),
            defineField({ name: "duration", title: "Duration", type: "string", description: 'e.g. "52 min".' }),
            defineField({
              name: "guests",
              title: "Guests",
              type: "array",
              description: "1 to 4. The card lays them out by count (Figma).",
              validation: (r) => r.max(4),
              of: [
                defineArrayMember({
                  type: "object",
                  name: "podcastGuest",
                  title: "Guest",
                  fields: [
                    defineField({ name: "name", title: "Name", type: "string" }),
                    defineField({ name: "role", title: "Role", type: "string" }),
                    defineField({ name: "photo", title: "Photo", type: "image", options: { hotspot: true } }),
                  ],
                  preview: { select: { title: "name", subtitle: "role", media: "photo" } },
                }),
              ],
            }),
            defineField({
              name: "about",
              title: "About this episode",
              type: "text",
              rows: 4,
              description: "Shown under \"More info\".",
            }),
            defineField({
              name: "videoUrl",
              title: "Video link (YouTube / Vimeo)",
              type: "url",
              description: "Video episodes: \"Play right now\" opens this in the card.",
            }),
            defineField({
              name: "audioUrl",
              title: "Audio link",
              type: "url",
              description:
                "Audio episodes: a direct audio file link (e.g. the .mp3 from the podcast host). Preferred over an upload: Sanity bandwidth is pay-as-you-go.",
            }),
            defineField({
              name: "audioFile",
              title: "Audio file (upload)",
              type: "file",
              options: { accept: "audio/*" },
              description: "Used when there's no audio link.",
            }),
          ],
          preview: {
            select: { number: "number", title: "title", kind: "kind", media: "guests.0.photo" },
            prepare: ({ number, title, kind, media }) => ({
              title: `${typeof number === "number" ? `Ep:${number} · ` : ""}${title ?? "Untitled"}`,
              subtitle: kind === "video" ? "Video" : "Audio",
              media,
            }),
          },
        }),
      ],
    }),

    // ── Articles ────────────────────────────────────────────────────────
    defineField({
      name: "articles",
      title: "Articles",
      type: "array",
      group: "articles",
      of: [
        defineArrayMember({
          type: "object",
          name: "podcastArticle",
          title: "Article",
          fields: [
            defineField({ name: "title", title: "Title", type: "string", validation: (r) => r.required() }),
            defineField({ name: "excerpt", title: "Excerpt", type: "text", rows: 3 }),
            defineField({ name: "author", title: "Author", type: "string" }),
            defineField({ name: "date", title: "Date", type: "date" }),
            defineField({ name: "thumbnail", title: "Thumbnail", type: "image", options: { hotspot: true } }),
            defineField({ name: "url", title: "Link (Read article)", type: "url" }),
          ],
          preview: { select: { title: "title", subtitle: "author", media: "thumbnail" } },
        }),
      ],
    }),
    defineField({
      name: "articlesEmpty",
      title: "No articles yet (empty state)",
      type: "object",
      group: "articles",
      description: "Shown on the Articles tab while the list above is empty (Figma 1447:46452).",
      options: { collapsible: true, collapsed: true },
      fields: [
        defineField({ name: "title", title: "Heading", type: "string", initialValue: "No articles yet" }),
        defineField({ name: "body", title: "Text", type: "text", rows: 3 }),
        defineField({ name: "followLabel", title: "Button label", type: "string", initialValue: "Follow on LinkedIn" }),
        defineField({ name: "followUrl", title: "Button link", type: "url", description: "Empty = no button." }),
      ],
    }),

    // ── About the show ──────────────────────────────────────────────────
    defineField({
      name: "about",
      title: "About the show",
      type: "object",
      group: "about",
      description: "The About tab shows once this, or a host, has content.",
      fields: [
        defineField({ name: "title", title: "Heading", type: "string", initialValue: "About the show" }),
        defineField({ name: "image", title: "Image", type: "image", options: { hotspot: true } }),
        defineField({ name: "body", title: "Text", type: "text", rows: 10, description: "Leave a blank line between paragraphs." }),
      ],
    }),
    defineField({
      name: "patternImage",
      title: "Background pattern (About + Sponsors bands)",
      type: "image",
      group: "about",
      description: "The light \"design. again?\" wallpaper (Figma). Empty = plain light background.",
    }),
    defineField({
      name: "hosts",
      title: "Hosts",
      type: "array",
      group: "about",
      of: [
        defineArrayMember({
          type: "object",
          name: "podcastHost",
          title: "Host",
          fields: [
            defineField({ name: "label", title: "Label", type: "string", initialValue: "Co-host" }),
            defineField({ name: "name", title: "Name", type: "string", validation: (r) => r.required() }),
            defineField({ name: "role", title: "Role", type: "string" }),
            defineField({ name: "photo", title: "Photo", type: "image", options: { hotspot: true } }),
            defineField({ name: "bio", title: "Bio", type: "text", rows: 5 }),
          ],
          preview: { select: { title: "name", subtitle: "role", media: "photo" } },
        }),
      ],
    }),
    defineField({
      name: "showSponsors",
      title: "Show sponsors",
      type: "boolean",
      group: "about",
      initialValue: false,
      description: "Off = no sponsors band. The logos in the Figma are template placeholders.",
    }),
    defineField({
      name: "sponsorsHeading",
      title: "Sponsors heading",
      type: "string",
      group: "about",
      initialValue: "Sponsors",
    }),
    defineField({
      name: "sponsors",
      title: "Sponsors",
      type: "array",
      group: "about",
      of: [
        defineArrayMember({
          type: "object",
          name: "podcastSponsor",
          title: "Sponsor",
          fields: [
            defineField({ name: "name", title: "Name", type: "string" }),
            defineField({ name: "logo", title: "Logo", type: "image" }),
            defineField({ name: "url", title: "Link", type: "url" }),
          ],
          preview: { select: { title: "name", media: "logo" } },
        }),
      ],
    }),
    defineField({
      name: "closing",
      title: "Closing band",
      type: "object",
      group: "about",
      description:
        "The dark band at the end of the About tab. \"Get in touch\" opens Contact; \"Play latest episode\" opens the newest episode's player.",
      fields: [
        defineField({ name: "heading", title: "Heading", type: "string", initialValue: "Have a story the show should hear?" }),
        defineField({
          name: "body",
          title: "Text",
          type: "string",
          initialValue: "Pitch a guest, suggest a topic, or talk to us about sponsoring a season.",
        }),
        defineField({ name: "contactLabel", title: "Contact button", type: "string", initialValue: "Get in touch" }),
        defineField({ name: "playLabel", title: "Play button", type: "string", initialValue: "Play latest episode" }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: "Design Again Podcast" }) },
});
