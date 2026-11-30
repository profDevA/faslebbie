// Design Again podcast page (/blogs/media/design-again-podcast, Nov 30).
// Figma "Final Cleanup" 4O6ko9fovLnjtUJotdcgmx, page Media, green box
// 1659:38133: All episodes 1620:18102, Ep 10 more info 1657:31950 / playing
// 1657:32947, Articles 1630:23991, About 1657:34420, audio player 1657:33865.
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
 *  Articles / About addresses are 404s. */
export function podcastPageOn(doc: SanityPodcastPage | null | undefined): boolean {
  return doc?.showPage === true;
}

export type PodcastTab = "episodes" | "articles" | "about";

export const PODCAST_TAB_PATHS: Record<PodcastTab, string> = {
  episodes: PODCAST_PATH,
  articles: `${PODCAST_PATH}/articles`,
  about: `${PODCAST_PATH}/about`,
};

export function podcastTabFromPath(pathname: string | null | undefined): PodcastTab | null {
  const p = (pathname ?? "").replace(/\/$/, "");
  if (p === PODCAST_TAB_PATHS.articles) return "articles";
  if (p === PODCAST_TAB_PATHS.about) return "about";
  if (p === PODCAST_PATH) return "episodes";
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

export type PodcastHost = {
  key: string;
  label: string;
  name: string;
  role: string;
  photo?: string;
  bio: string;
};

export type PodcastSponsor = { key: string; name: string; logo?: string; url?: string };

export type PodcastData = {
  /** Breadcrumb / page title: the featured media title ("Design Again Podcast"). */
  title: string;
  heroImage?: string;
  heroLogo?: string;
  tagline: string;
  episodes: PodcastEpisode[];
  articles: PodcastArticle[];
  articlesEmpty: { title: string; body: string; followLabel: string; followUrl?: string };
  about: { title: string; image?: string; paragraphs: string[] };
  patternImage?: string;
  hosts: PodcastHost[];
  showSponsors: boolean;
  sponsorsHeading: string;
  sponsors: PodcastSponsor[];
  closing: { heading: string; body: string; contactLabel: string; playLabel: string };
};

const t = (s: string | null | undefined) => s?.trim() ?? "";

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
      const audioSrc = t(e.audioFile) || t(e.audioUrl) || undefined;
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
          .slice(0, 4),
        about: t(e.about),
        videoUrl,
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
    heroLogo: t(doc?.heroLogo) || undefined,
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
      title: t(doc?.about?.title) || "About the show",
      image: t(doc?.about?.image) || undefined,
      paragraphs: paragraphs(doc?.about?.body),
    },
    patternImage: t(doc?.patternImage) || undefined,
    hosts,
    showSponsors: doc?.showSponsors === true,
    sponsorsHeading: t(doc?.sponsorsHeading) || "Sponsors",
    sponsors,
    closing: {
      heading: t(doc?.closing?.heading) || "Have a story the show should hear?",
      body:
        t(doc?.closing?.body) ||
        "Pitch a guest, suggest a topic, or talk to us about sponsoring a season.",
      contactLabel: t(doc?.closing?.contactLabel) || "Get in touch",
      playLabel: t(doc?.closing?.playLabel) || "Play latest episode",
    },
  };
}

/** About the show has something to show (text, image or hosts). */
export function podcastHasAbout(data: PodcastData): boolean {
  return Boolean(data.about.paragraphs.length || data.about.image || data.hosts.length);
}

/** An episode the card can play: a video link, or audio. */
export function episodeIsPlayable(e: PodcastEpisode): boolean {
  return e.kind === "video" ? Boolean(e.videoUrl || e.audioSrc) : Boolean(e.audioSrc || e.videoUrl);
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
