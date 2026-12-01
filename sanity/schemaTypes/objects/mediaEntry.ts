import { defineField, defineType } from "sanity";

// One media entry for Blogs & Media. Shows as a play-button card in the grid.
export const mediaEntry = defineType({
  name: "mediaEntry",
  title: "Media entry",
  type: "object",
  fields: [
    // Fas, Nov 24 call: "Anytime I can go on the back and select one, that
    // becomes the feature one" (Dec 1). One at a time (blogsPage `media`).
    defineField({
      name: "featured",
      title: "Feature on the Media page",
      type: "boolean",
      initialValue: false,
      description:
        "On = this talk takes the big panel on the left of Words + Media → .media, and the Design Again podcast moves into the grid as the first card. One talk at a time. All off = the podcast is featured.",
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "string",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "format",
      title: "Format",
      type: "string",
      options: {
        list: ["Podcast", "Talk", "Interview", "Panel"],
      },
      initialValue: "Podcast",
      validation: (r) => r.required(),
    }),
    // Platform · Year first: on desktop that line sits on top of the card,
    // underlined, with the title under it (Fas, Nov 24 evening: "update the
    // back end to reflect this change").
    defineField({ name: "platform", title: "Platform", type: "string", description: 'e.g. "Spotify", "MIT Media Lab".' }),
    defineField({ name: "year", title: "Year", type: "string" }),
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "thumb",
      title: "Thumbnail",
      type: "image",
      options: { hotspot: true },
      description:
        "Square thumbnail for the media grid. Without this the card shows as an empty play tile.",
    }),
    defineField({
      name: "video",
      title: "Embed URL",
      type: "url",
      description:
        "YouTube / Vimeo / Spotify URL (watch or embed link). Optional if a video file is uploaded. The file wins when both are set.",
    }),
    defineField({
      name: "videoFile",
      title: "Video file",
      type: "file",
      options: { accept: "video/*" },
      description:
        "Upload an mp4 (or similar) so the clip stays on this site even if the original URL is taken down.",
    }),
    defineField({ name: "source", title: "Source", type: "string", description: 'e.g. "The Design Leadership Podcast".' }),
    defineField({ name: "detail", title: "Detail line", type: "string", description: 'e.g. "Spotify • Episode 32 • 2024".' }),
    defineField({ name: "description", title: "Description", type: "text", rows: 4 }),
    defineField({
      name: "themes",
      title: "Themes",
      type: "array",
      of: [{ type: "string" }],
      options: { layout: "tags" },
    }),
  ],
  preview: {
    select: { title: "title", format: "format", featured: "featured", media: "thumb" },
    prepare: ({ title, format, featured, media }) => ({
      title,
      subtitle: featured ? `${format ?? ""} · Featured on the Media page` : format,
      media,
    }),
  },
});
