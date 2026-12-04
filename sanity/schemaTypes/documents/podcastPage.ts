import { defineArrayMember, defineField, defineType } from "sanity";

// Singleton for the Design Again podcast page (Nov 30):
// /blogs/media/design-again-podcast (About, since Dec 1), …/episodes,
// …/articles (the old …/about address redirects to the main one).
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
    // One image (Fas, Nov 30 podcast call: "It's just one image. Always."):
    // the separate "Hero logo" field was removed Dec 1.
    defineField({
      name: "heroImage",
      title: "Hero image",
      type: "image",
      options: { hotspot: true },
      group: "hero",
      description:
        "One wide image with the \"design. again?\" wordmark in it (Figma 1355 × 581, at 2×: 2710 × 1162). Keep the wordmark centred in the top two-thirds: the page writes the tagline under it, in the bottom third. Phones show the middle of the image at full height (the wordmark stays whole). Empty = a plain dark-orange band with the podcast title as text.",
    }),
    defineField({
      name: "tagline",
      title: "Tagline",
      type: "text",
      rows: 3,
      group: "hero",
      description:
        "Under the wordmark. Empty = the listing blurb from Blogs & Media → Media → Design Again (featured).",
    }),

    // ── Episodes ────────────────────────────────────────────────────────
    defineField({
      name: "episodes",
      title: "Episodes",
      type: "array",
      group: "episodes",
      description:
        "Shown in this order (drag to reorder; Figma lists the newest first).",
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
              description:
                "1 to 5. The card lays them out by count (Figma). The player shows \"With <names>\" and small photos.",
              validation: (r) => r.max(5),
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
              description: "Shown under \"More info\" and in the player (\"About this episode\").",
            }),
            defineField({
              name: "videoUrl",
              title: "Video link (YouTube / Vimeo)",
              type: "url",
              description:
                "Video episodes: \"Play right now\" opens the player with this video in the artwork area (YouTube / Vimeo controls). No link? Upload the video file below.",
            }),
            defineField({
              name: "audioUrl",
              title: "Audio link",
              type: "url",
              description:
                "Audio episodes: a direct audio file link (e.g. the .mp3 from the podcast host). Preferred over an upload: Sanity bandwidth is pay-as-you-go.",
            }),
            // Audio or video since Dec 1 (Fas: "the audio file upload should
            // work also for video"); the player goes by the file's type.
            defineField({
              name: "audioFile",
              title: "Audio or video file (upload)",
              type: "file",
              options: { accept: "audio/*,video/*" },
              description:
                "Plays in the player that \"Play right now\" opens: audio behind the cover art, video in the artwork area (a YouTube / Vimeo link wins when both are set). No link and no file = no \"Play right now\" button. Prefer a YouTube / Vimeo link for video; uploads are served from Sanity and count toward bandwidth.",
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
        defineField({ name: "title", title: "Heading", type: "string", initialValue: "About" }),
        defineField({
          name: "image",
          title: "Image",
          type: "image",
          options: { hotspot: true },
          description:
            "The red card left of the text (Figma 569 × 402). With a video below, this is the still shown while the video loads.",
        }),
        // Dec 2 (Israel's final About, Figma 1924:45122): the red card holds
        // Fas's Nov 19 "design again podcast motion".
        defineField({
          name: "video",
          title: "Video (looping)",
          type: "file",
          options: { accept: "video/*" },
          description:
            "Optional. Plays silently on a loop in the red card, in place of the image (e.g. the \"design again podcast motion\", MP4 or WebM). Empty = the image.",
        }),
        defineField({ name: "body", title: "Text", type: "text", rows: 10, description: "Leave a blank line between paragraphs." }),
      ],
    }),
    defineField({
      name: "patternImage",
      title: "Background pattern (Sponsors logos band)",
      type: "image",
      group: "about",
      description:
        "The light \"design. again?\" wallpaper behind the sponsor logos (only while \"Show sponsors\" is on). The About block has a plain background since Dec 2.",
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
            defineField({
              name: "label",
              title: "Label",
              type: "string",
              initialValue: "Co-host",
              description: "Not shown since Dec 2: the hosts panel has one \"Hosts\" label.",
            }),
            defineField({ name: "name", title: "Name", type: "string", validation: (r) => r.required() }),
            defineField({ name: "role", title: "Role", type: "string" }),
            defineField({
              name: "photo",
              title: "Photo",
              type: "image",
              options: { hotspot: true },
              description: "A cut-out portrait (transparent background): the page puts it on the orange plate.",
            }),
            // Dec 2 (Figma 1924:45251): "More info" opens "About <name>" + the
            // bio + Focus / Background / Connect. Each empty field hides its
            // column; with none of them filled the button is hidden.
            defineField({
              name: "bio",
              title: "Bio",
              type: "text",
              rows: 5,
              description: "Shown under \"About <name>\" when a visitor clicks More info.",
            }),
            defineField({
              name: "focus",
              title: "Focus",
              type: "string",
              description: 'More info column, e.g. "Transition design · Design". Empty = no column.',
            }),
            defineField({
              name: "background",
              title: "Background",
              type: "string",
              description: 'More info column, e.g. "Ph.D., Carnegie Mellon University". Empty = no column.',
            }),
            defineField({
              name: "connect",
              title: "Connect (links)",
              type: "array",
              description: 'More info column, e.g. "faslebbie.com" and "LinkedIn". Empty = no column.',
              of: [
                defineArrayMember({
                  type: "object",
                  name: "podcastHostLink",
                  title: "Link",
                  fields: [
                    defineField({ name: "label", title: "Label", type: "string" }),
                    defineField({ name: "url", title: "Link", type: "url" }),
                  ],
                  preview: { select: { title: "label", subtitle: "url" } },
                }),
              ],
            }),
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
      title: "Become a sponsor band",
      type: "object",
      group: "about",
      description:
        "The band at the end of the About tab (Figma 1924:45122, Dec 2): heading, text and the orange button, which opens Contact.",
      fields: [
        defineField({ name: "heading", title: "Heading", type: "string", initialValue: "Become a sponsor" }),
        defineField({
          name: "body",
          title: "Text",
          type: "string",
          initialValue:
            "Design. Again? is looking for its first sponsors: partners who want to back honest conversations about how the world is designed. Guest pitches and topic ideas are welcome too.",
        }),
        defineField({ name: "contactLabel", title: "Contact button", type: "string", initialValue: "Get in touch" }),
        // The final design has no "Play latest episode" button (Dec 2).
        defineField({ name: "playLabel", title: "Play button", type: "string", hidden: true }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: "Design Again Podcast" }) },
});
