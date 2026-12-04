// Design Again podcast page (/blogs/media/design-again-podcast, Nov 30).
// Figma "Final Cleanup" 4O6ko9fovLnjtUJotdcgmx, page Media, green box
// 1659:38133: All episodes 1620:18102, Ep 10 more info 1657:31950 / playing
// 1657:32947, Articles 1630:23991, About 1657:34420, audio player 1657:33865.
// Dec 1 (Fas, Nov 30 podcast call): tabs About · Episodes · Articles, the page
// opens on About (1816:52283), one hero image, video uploads.
// Content: Studio → "Design Again Podcast" (podcastPage). The title and the
// tagline fallback come from Blogs & Media → Media → Design Again (featured).

import type { SanityPodcastPage } from "@/sanity/types";
import type { MediaFeatured } from "@/lib/blogs";

/** The page's fixed address (also the old /podcast redirect, next.config.ts).
 *  Fixed rather than built from the featured title, so a title edit in Studio
 *  never changes a shared link. */
export const PODCAST_SLUG = "design-again-podcast";
export const PODCAST_PATH = `/blogs/media/${PODCAST_SLUG}`;

/** Studio → Design Again Podcast → "Show podcast page" (Nov 30). Off, or no
 *  document yet = the site as before this page: the Media card opens the
 *  "Coming Soon" popup, PODCAST_PATH is that popup over Media, and the
 *  Episodes / Articles addresses are 404s. */
export function podcastPageOn(doc: SanityPodcastPage | null | undefined): boolean {
  return doc?.showPage === true;
}

export type PodcastTab = "about" | "episodes" | "articles";

/** Tab addresses (Dec 1, Fas: "The about will be the first thing"): the main
 *  address is About, Episodes moved to /episodes. The old /about address
 *  308s to the main one (next.config.ts). With no About content yet, the main
 *  address shows Episodes (PodcastBody). */
export const PODCAST_TAB_PATHS: Record<PodcastTab, string> = {
  about: PODCAST_PATH,
  episodes: `${PODCAST_PATH}/episodes`,
  articles: `${PODCAST_PATH}/articles`,
};

export function podcastTabFromPath(pathname: string | null | undefined): PodcastTab | null {
  const p = (pathname ?? "").replace(/\/$/, "");
  if (p === PODCAST_TAB_PATHS.episodes) return "episodes";
  if (p === PODCAST_TAB_PATHS.articles) return "articles";
  if (p === PODCAST_PATH) return "about";
  return null;
}

export type PodcastGuest = { name: string; role: string; photo?: string };

export type PodcastEpisode = {
  /** Stable key (Sanity _key, else the list position). */
  key: string;
  number?: number;
  title: string;
  kind: "video" | "audio";
  /** Free text, e.g. "52 min". */
  duration: string;
  guests: PodcastGuest[];
  about: string;
  /** YouTube / Vimeo watch or embed link (video episodes). */
  videoUrl?: string;
  /** Uploaded video (Studio "Audio or video file (upload)" holding a video/*
   *  file, Dec 1). Plays in a <video> when there's no YouTube / Vimeo link. */
  videoFile?: string;
  /** Uploaded audio file, else an external audio URL (audio episodes). */
  audioSrc?: string;
};

export type PodcastArticle = {
  key: string;
  title: string;
  excerpt: string;
  author: string;
  /** ISO date (YYYY-MM-DD). */
  date?: string;
  thumbnail?: string;
  url?: string;
};

export type PodcastHostLink = { key: string; label: string; url?: string };

export type PodcastHost = {
  key: string;
  label: string;
  name: string;
  role: string;
  photo?: string;
  bio: string;
  /** "More info" columns (Dec 2, Figma 1924:45251); empty = no column. */
  focus: string;
  background: string;
  connect: PodcastHostLink[];
};

/** A host has something for "More info" to open. */
export function hostHasMore(h: PodcastHost): boolean {
  return Boolean(h.bio || h.focus || h.background || h.connect.length);
}

export type PodcastSponsor = { key: string; name: string; logo?: string; url?: string };

export type PodcastData = {
  /** Breadcrumb / page title: the featured media title ("Design Again Podcast"). */
  title: string;
  /** One image: texture + wordmark (Fas, Nov 30: "It's just one image. Always."). */
  heroImage?: string;
  tagline: string;
  episodes: PodcastEpisode[];
  articles: PodcastArticle[];
  articlesEmpty: { title: string; body: string; followLabel: string; followUrl?: string };
  /** `video`: the looping clip in the red card (Dec 2); `image` is its still. */
  about: { title: string; image?: string; video?: string; paragraphs: string[] };
  patternImage?: string;
  hosts: PodcastHost[];
  showSponsors: boolean;
  sponsorsHeading: string;
  sponsors: PodcastSponsor[];
  closing: { heading: string; body: string; contactLabel: string; playLabel: string };
};

const t = (s: string | null | undefined) => s?.trim() ?? "";

/** An uploaded episode file is a video: Sanity's mimeType (video/…), else the
 *  file name's extension. */
function isVideoFile(mimeType: string | null | undefined, url: string): boolean {
  const m = t(mimeType).toLowerCase();
  if (m) return m.startsWith("video/");
  return /\.(mp4|m4v|mov|webm|ogv)(\?|#|$)/i.test(url);
}

/** Blank lines separate paragraphs in the Studio text field. */
function paragraphs(text: string | null | undefined): string[] {
  return t(text)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/**
 * Sanity podcastPage → page data. No document (or empty fields) = empty lists,
 * so the page shows its empty states; nothing is invented here except the
 * Figma UI labels (empty-state and closing-band defaults).
 */
export function podcastFromSanity(
  doc: SanityPodcastPage | null | undefined,
  featured: MediaFeatured | null,
): PodcastData {
  const episodes: PodcastEpisode[] = (doc?.episodes ?? [])
    .map((e, i) => {
      // The one upload field takes audio or video (Dec 1); its file type
      // decides which player gets it.
      const file = t(e.audioFile);
      const fileIsVideo = Boolean(file) && isVideoFile(e.audioFileType, file);
      const videoFile = fileIsVideo ? file : undefined;
      const audioSrc = (fileIsVideo ? "" : file) || t(e.audioUrl) || undefined;
      const videoUrl = t(e.videoUrl) || undefined;
      return {
        key: e._key || `ep-${i}`,
        number: typeof e.number === "number" ? e.number : undefined,
        title: t(e.title),
        kind: e.kind === "video" ? ("video" as const) : ("audio" as const),
        duration: t(e.duration),
        guests: (e.guests ?? [])
          .map((g) => ({ name: t(g.name), role: t(g.role), photo: t(g.photo) || undefined }))
          .filter((g) => g.name || g.photo)
          .slice(0, 5),
        about: t(e.about),
        videoUrl,
        videoFile,
        audioSrc,
      };
    })
    .filter((e) => e.title);

  const articles: PodcastArticle[] = (doc?.articles ?? [])
    .map((a, i) => ({
      key: a._key || `article-${i}`,
      title: t(a.title),
      excerpt: t(a.excerpt),
      author: t(a.author),
      date: t(a.date) || undefined,
      thumbnail: t(a.thumbnail) || undefined,
      url: t(a.url) || undefined,
    }))
    .filter((a) => a.title);

  const hosts: PodcastHost[] = (doc?.hosts ?? [])
    .map((h, i) => ({
      key: h._key || `host-${i}`,
      label: t(h.label),
      name: t(h.name),
      role: t(h.role),
      photo: t(h.photo) || undefined,
      bio: t(h.bio),
      focus: t(h.focus),
      background: t(h.background),
      connect: (h.connect ?? [])
        .map((l, j) => ({ key: l._key || `link-${j}`, label: t(l.label), url: t(l.url) || undefined }))
        .filter((l) => l.label || l.url)
        .map((l) => ({ ...l, label: l.label || (l.url ?? "").replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "") })),
    }))
    .filter((h) => h.name);

  const sponsors: PodcastSponsor[] = (doc?.sponsors ?? [])
    .map((s, i) => ({
      key: s._key || `sponsor-${i}`,
      name: t(s.name),
      logo: t(s.logo) || undefined,
      url: t(s.url) || undefined,
    }))
    .filter((s) => s.logo || s.name);

  const followUrl = t(doc?.articlesEmpty?.followUrl) || undefined;

  return {
    title: featured?.title || "Design Again Podcast",
    heroImage: t(doc?.heroImage) || undefined,
    tagline: t(doc?.tagline) || featured?.listingBlurb || "",
    episodes,
    articles,
    articlesEmpty: {
      title: t(doc?.articlesEmpty?.title) || "No articles yet",
      // Figma 1447:46452's copy; the LinkedIn sentence only with its button.
      body:
        t(doc?.articlesEmpty?.body) ||
        (followUrl
          ? "Design Again essays will show up here as they're published. Follow along on LinkedIn to read the first edition when it lands."
          : "Design Again essays will show up here as they're published."),
      followLabel: t(doc?.articlesEmpty?.followLabel) || "Follow on LinkedIn",
      followUrl,
    },
    about: {
      title: t(doc?.about?.title) || "About",
      image: t(doc?.about?.image) || undefined,
      video: t(doc?.about?.video) || undefined,
      paragraphs: paragraphs(doc?.about?.body),
    },
    patternImage: t(doc?.patternImage) || undefined,
    hosts,
    showSponsors: doc?.showSponsors === true,
    sponsorsHeading: t(doc?.sponsorsHeading) || "Sponsors",
    sponsors,
    closing: {
      // Figma 1924:45122 "Become a sponsor" (Dec 2) when Studio is empty.
      heading: t(doc?.closing?.heading) || "Become a sponsor",
      body:
        t(doc?.closing?.body) ||
        "Design. Again? is looking for its first sponsors: partners who want to back honest conversations about how the world is designed. Guest pitches and topic ideas are welcome too.",
      contactLabel: t(doc?.closing?.contactLabel) || "Get in touch",
      playLabel: t(doc?.closing?.playLabel) || "Play latest episode",
    },
  };
}

/** About the show has something to show (text, image or hosts). */
export function podcastHasAbout(data: PodcastData): boolean {
  return Boolean(
    data.about.paragraphs.length || data.about.image || data.about.video || data.hosts.length,
  );
}

/** An episode the card can play: a video link, an uploaded video, or audio. */
export function episodeIsPlayable(e: PodcastEpisode): boolean {
  return Boolean(e.videoUrl || e.videoFile || e.audioSrc);
}

/** "Play latest episode": the highest episode number, else the first listed. */
export function latestPlayableEpisode(episodes: PodcastEpisode[]): PodcastEpisode | undefined {
  const playable = episodes.filter(episodeIsPlayable);
  if (!playable.length) return undefined;
  const numbered = playable.filter((e) => typeof e.number === "number");
  if (!numbered.length) return playable[0];
  return numbered.reduce((a, b) => ((b.number ?? 0) > (a.number ?? 0) ? b : a));
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-11-24" → "Nov 24, 2026" (no time zone shift). */
export function formatArticleDate(iso: string | undefined): string {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso ?? "";
  const month = MONTHS[Number(m[2]) - 1];
  return month ? `${month} ${Number(m[3])}, ${m[1]}` : iso ?? "";
}
