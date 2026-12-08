"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type WheelEvent,
} from "react";
import { createPortal } from "react-dom";
import { keepScrollbarSpace } from "@/lib/scrollbarSpace";
import { parseVideoEmbed } from "@/lib/blogEditorColors";
import { episodeIsPlayable, type PodcastEpisode } from "@/lib/podcast";

/**
 * The episode player dialog — Ade's Dec 3–4 frames (Figma Final Cleanup
 * 4O6ko9fovLnjtUJotdcgmx, page Media, the new row above the old frames):
 * desktop "Episodes playing" 2039:67503 (dialog 2039:67728, 1187 × 725),
 * tablet 2039:67973 (dialog 2039:68198, 645 wide; same as 2042:40375),
 * mobile 2039:68427 (dialog 2039:68652) + expanded 2039:68830.
 *
 * Cover art left (the hero image, scaled like the hero, with the tagline and
 * an "Ep:10" tag); right: "DESIGN AGAIN PODCAST · AUDIO", the title, "With
 * <guests>" + photos, the player (track, elapsed / length, ‹‹ ❚❚ ››),
 * "About this episode", "MORE EPISODES" (click = play that one), ✕.
 * Tablet / phones stack it (art on top). Phones: About + More episodes sit
 * behind "More info" (2039:68652 → 2039:68830).
 *
 * Not the site's PopupShell: Figma draws a centred card on a dark 74 % scrim
 * with no breadcrumb bar. Same behaviour as PopupShell otherwise: portal,
 * page scroll locked, Escape closes the topmost dialog, backdrop click closes.
 * An uploaded video plays in the art area; a YouTube / Vimeo link plays there
 * with the provider's controls (no player API, so the transport is hidden).
 */

type Media =
  | { kind: "audio" | "video"; src: string }
  | { kind: "embed"; src: string }
  | null;

/** What plays. Video episodes: YouTube / Vimeo link, else an uploaded video,
 *  else audio. Audio episodes: audio, else whichever video there is. */
export function episodeMedia(episode: PodcastEpisode): Media {
  const embed = episode.videoUrl ? parseVideoEmbed(episode.videoUrl) : null;
  const { videoFile, audioSrc } = episode;
  if (episode.kind === "video") {
    if (embed) return { kind: "embed", src: embed.src };
    if (videoFile) return { kind: "video", src: videoFile };
    return audioSrc ? { kind: "audio", src: audioSrc } : null;
  }
  if (audioSrc) return { kind: "audio", src: audioSrc };
  if (embed) return { kind: "embed", src: embed.src };
  return videoFile ? { kind: "video", src: videoFile } : null;
}

function withAutoplay(src: string): string {
  try {
    const u = new URL(src);
    u.searchParams.set("autoplay", "1");
    return u.toString();
  } catch {
    return src;
  }
}

function fmtTime(s: number): string {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const total = Math.floor(s);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

/** Figma "42 minutes": the file's length; Studio's Duration until it loads. */
function lengthLabel(duration: number, fallback: string): string {
  if (Number.isFinite(duration) && duration > 0) {
    if (duration < 60) return fmtTime(duration);
    const m = Math.round(duration / 60);
    return `${m} minute${m === 1 ? "" : "s"}`;
  }
  return fallback || "--:--";
}

const SKIP_SECONDS = 15;

/** Figma "fa7-solid:backward"; flipped for forward. */
function SkipIcon({ dir, className = "" }: { dir: 1 | -1; className?: string }) {
  return (
    <svg viewBox="0 0 25 25" aria-hidden className={`${className} ${dir === 1 ? "-scale-x-100" : ""}`} fill="currentColor">
      <path d="M9.23 4.18c.45-.43 1.12-.55 1.7-.31.57.25.95.81.95 1.44v5.32l6.73-6.45c.45-.44 1.12-.56 1.7-.31.57.25.94.81.94 1.44v14.37c0 .63-.37 1.19-.94 1.44-.58.24-1.25.12-1.7-.31l-6.73-6.45v5.32c0 .63-.38 1.19-.95 1.44-.58.24-1.25.12-1.7-.31l-7.5-7.19a1.56 1.56 0 0 1 0-2.26l7.5-7.18z" />
    </svg>
  );
}

function PauseBars({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 12.9 17.2" aria-hidden className={className} fill="currentColor">
      <path d="M0 0h4.3v17.2H0zM8.6 0h4.3v17.2H8.6z" />
    </svg>
  );
}

function PlayTriangle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 14 17" aria-hidden className={className} fill="currentColor">
      <path d="M0 0v17l14-8.5z" />
    </svg>
  );
}

const TEXT_DARK = "text-[#3a3936]";
const TEXT_MUTED = "text-[#6e6658]";

/**
 * The art panel: desktop / tablet 581 × 725, phones 329 × 410.5 (Figma). The
 * hero image covers it scaled by height (like the hero on phones), so the
 * wordmark stays centred and whole; the tagline sits under it (desktop
 * 71.93 % = the hero's 71.97 %). Sizes in cqh so the type scales with it.
 */
function CoverArt({
  number,
  heroImage,
  tagline,
  media,
  title,
  mediaSlot,
}: {
  number?: number;
  heroImage?: string;
  tagline: string;
  media: Media;
  title: string;
  mediaSlot: ReactNode;
}) {
  const showsVideo = media?.kind === "video" || media?.kind === "embed";
  return (
    <div className="relative aspect-[329/410.5] w-full overflow-hidden bg-[#a8431a] [container-type:size] md:aspect-[581/725]">
      {showsVideo ? (
        <div className="absolute inset-0 flex items-center justify-center bg-black">
          {media.kind === "embed" ? (
            <iframe
              src={withAutoplay(media.src)}
              title={title}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              className="aspect-video w-full"
            />
          ) : (
            mediaSlot
          )}
        </div>
      ) : (
        <>
          {heroImage ? (
            <Image
              src={heroImage}
              alt=""
              fill
              sizes="(max-width: 768px) 90vw, 581px"
              className="object-cover"
            />
          ) : null}
          {tagline ? (
            <p className="absolute inset-x-0 top-[calc(68.96%+10px)] mx-auto w-[91%] text-center text-[13px] font-light leading-[18.4px] tracking-[-0.39px] text-white md:top-[71.93%] md:w-[94%] md:text-[length:3.1cqh] md:leading-[1.3] md:tracking-[-0.093cqh]">
              {tagline}
            </p>
          ) : null}
          {mediaSlot /* audio: no picture */}
        </>
      )}
      {typeof number === "number" ? (
        <span className="absolute left-[14.6px] top-[14.7px] bg-[#faf9f6] px-[7px] py-[3px] text-[11px] leading-none text-[#1c1c1c] md:left-[25.8px] md:top-[25.9px] md:px-[14.6px] md:py-[6.8px] md:text-[15.5px] md:leading-[19px]">
          Ep:{number}
        </span>
      ) : null}
    </div>
  );
}

/** The 5 px track (Figma #cdbfa6, elapsed #4a2a2a; 2.8 px on phones) with a
 *  taller hit area; click / drag or ← / → seeks. */
function Track({
  current,
  duration,
  onSeek,
  label,
}: {
  current: number;
  duration: number;
  onSeek: (t: number) => void;
  label: string;
}) {
  const seekAt = (e: PointerEvent<HTMLDivElement>) => {
    if (!duration) return;
    const r = e.currentTarget.getBoundingClientRect();
    onSeek(((e.clientX - r.left) / r.width) * duration);
  };
  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") onSeek(current + 5);
    else if (e.key === "ArrowLeft") onSeek(current - 5);
    else return;
    e.preventDefault();
  };
  const pct = duration ? Math.min(100, (current / duration) * 100) : 0;
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(duration) || 0}
      aria-valuenow={Math.round(current)}
      aria-valuetext={`${fmtTime(current)} of ${fmtTime(duration)}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        seekAt(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) seekAt(e);
      }}
      onKeyDown={onKey}
      data-cursor="hover"
      className="-my-2 w-full cursor-pointer touch-none py-2"
    >
      <div className="relative h-[2.8px] bg-[#cdbfa6] md:h-[5.16px]">
        <div className="absolute inset-y-0 left-0 bg-[#4a2a2a]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** Figma "Audio playback" panel: #efe3cc, track, times, ‹‹ ❚❚ ››. */
function Transport({
  playing,
  current,
  duration,
  lengthFallback,
  title,
  onToggle,
  onSeek,
}: {
  playing: boolean;
  current: number;
  duration: number;
  lengthFallback: string;
  title: string;
  onToggle: () => void;
  onSeek: (t: number) => void;
}) {
  const ring =
    "flex shrink-0 items-center justify-center rounded-full border border-[#4a2a2a] text-[#4a2a2a] transition-colors hover:bg-[#4a2a2a]/10 size-[30px] md:size-[56.8px]";
  return (
    <div className="flex flex-col items-center gap-[11px] bg-[#efe3cc] p-[18.4px] md:block md:p-[23.2px]">
      <Track current={current} duration={duration} onSeek={onSeek} label={`Seek ${title}`} />
      <div
        className={`flex w-full items-center justify-between text-[11px] leading-none md:mt-[20px] md:text-[15.5px] md:leading-[19px] ${TEXT_MUTED}`}
      >
        <span>{fmtTime(current)}</span>
        <span>{lengthLabel(duration, lengthFallback)}</span>
      </div>
      <div className="flex items-center justify-center gap-[9.5px] md:mt-[14.5px] md:gap-[18px]">
        <button
          type="button"
          onClick={() => onSeek(current - SKIP_SECONDS)}
          aria-label={`Back ${SKIP_SECONDS} seconds`}
          data-cursor="hover"
          className={ring}
        >
          <SkipIcon dir={-1} className="size-[13px] md:size-[25px]" />
        </button>
        <button
          type="button"
          onClick={onToggle}
          aria-label={playing ? `Pause ${title}` : `Play ${title}`}
          data-cursor="hover"
          className="flex size-[40.7px] shrink-0 items-center justify-center rounded-full bg-[#4a2a2a] text-white transition-opacity hover:opacity-90 md:size-[77.4px]"
        >
          {playing ? (
            <PauseBars className="h-[9px] w-[6.8px] md:h-[17.2px] md:w-[12.9px]" />
          ) : (
            <PlayTriangle className="ml-[2px] h-[11px] w-[9px] md:ml-[3px] md:h-[20px] md:w-[16.5px]" />
          )}
        </button>
        <button
          type="button"
          onClick={() => onSeek(current + SKIP_SECONDS)}
          aria-label={`Forward ${SKIP_SECONDS} seconds`}
          data-cursor="hover"
          className={ring}
        >
          <SkipIcon dir={1} className="size-[13px] md:size-[25px]" />
        </button>
      </div>
    </div>
  );
}

/** One "MORE EPISODES" card (Figma button6 / "Related episode"): the cover,
 *  Ep, title, guests, ▷. The whole card plays that episode. */
function MoreEpisode({
  episode,
  heroImage,
  onSelect,
}: {
  episode: PodcastEpisode;
  heroImage?: string;
  onSelect: () => void;
}) {
  const guests = episode.guests.map((g) => g.name).filter(Boolean).join(", ");
  return (
    <button
      type="button"
      onClick={onSelect}
      data-cursor="hover"
      className="group flex w-full shrink-0 items-center gap-[11px] border-[0.75px] border-[#e4d9c3] bg-[#faf6ec] p-[11px] text-left md:w-[366px] md:snap-start md:gap-[17px] md:border-[0.8px] md:p-[12.8px]"
    >
      <span className="relative size-[29.4px] shrink-0 overflow-hidden bg-[#a8431a] md:size-14">
        {heroImage ? <Image src={heroImage} alt="" fill sizes="56px" className="object-cover" /> : null}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[3.7px] md:gap-[3px]">
        {typeof episode.number === "number" ? (
          <span className="text-[11px] leading-none text-[#c8705a] md:text-[12px] md:leading-[15px]">
            Ep:{episode.number}
          </span>
        ) : null}
        <span className={`text-[13.8px] leading-[18.4px] md:text-[15px] md:leading-[18px] ${TEXT_DARK}`}>
          {episode.title}
        </span>
        {guests ? (
          <span className="text-[11px] leading-[14.7px] text-[#8a7f6e] md:leading-[13px]">{guests}</span>
        ) : null}
      </span>
      <span
        aria-hidden
        className="flex size-[16.8px] shrink-0 items-center justify-center rounded-full bg-[#c8705a] text-white transition-colors group-hover:bg-[#4a2a2a] md:size-8"
      >
        <PlayTriangle className="ml-[1px] h-[6px] w-[5px] md:ml-[2px] md:h-[11px] md:w-[9px]" />
      </span>
    </button>
  );
}

/** Figma's chevron for the guest-strip arrows (3.81 px box, #171717). */
function GuestChevron({ dir }: { dir: 1 | -1 }) {
  return (
    <svg viewBox="0 0 3.80567 3.80567" aria-hidden className="size-[3.81px]" fill="none">
      <path
        d={dir === 1 ? "M1.42741 2.85379L2.37882 1.90238L1.42741 0.950959" : "M2.37827 2.85379L1.42686 1.90238L2.37827 0.950959"}
        stroke="#171717"
        strokeWidth="0.396424"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Version 2 strip geometry in Figma px (desktop / tablet): 30.6 px photos
// 4.35 apart in a 74.28 px window; phones are the same × 20 / 30.6.
const STRIP_PHOTO = 30.6;
const STRIP_GAP = 4.35;
const STRIP_WINDOW = 74.28;

/**
 * 3+ guests with photos: Ade's "version 2" (END DESIGN fr2xqA4MUG62WcbVFQ0xG9,
 * 163:30870, group 163:32422, 82 × 30.45; Xian picked it over version 1):
 * two photos and the next one peeking, with round ‹ › buttons (8.6 px,
 * white 80 %, Figma's 3.8 px chevron) over the left / right edges; no pager.
 * Desktop / tablet (md+) = Figma; phones scale the photos like the single
 * photo (30.6 → 20 px) and keep the buttons' Figma size, 24 px tap areas.
 * ‹ / › step one photo and stop when the last guest is fully in view (the
 * last step is shorter, no empty space); no wrap, the unavailable arrow
 * dims to 40 % (Figma shows both on the first position). Not the site's
 * SliderControls / SlideArrow: fixed 36 px circles and "slide" labels;
 * resizing them would change every other slider on the site.
 */
function GuestStrip({ guests }: { guests: PodcastEpisode["guests"] }) {
  const [at, setAt] = useState(0);
  const n = guests.length;
  const step = STRIP_PHOTO + STRIP_GAP;
  const maxShift = Math.max(0, n * STRIP_PHOTO + (n - 1) * STRIP_GAP - STRIP_WINDOW);
  const last = Math.ceil(maxShift / step - 1e-6);
  const shift = Math.min(at * step, maxShift);
  const arrow = (dir: 1 | -1) => {
    const end = dir === 1 ? at >= last : at <= 0;
    return (
      <button
        type="button"
        onClick={() => {
          if (!end) setAt(at + dir);
        }}
        aria-label={dir === 1 ? "Next guest" : "Previous guest"}
        aria-disabled={end}
        data-cursor="hover"
        className={`absolute top-[6.9px] flex size-[8.6px] items-center justify-center rounded-full bg-white/80 transition-opacity before:absolute before:-inset-[7.7px] before:content-[''] hover:opacity-70 aria-disabled:cursor-default aria-disabled:opacity-40 md:top-[12.69px] ${dir === 1 ? "right-0" : "left-0"}`}
      >
        <GuestChevron dir={dir} />
      </button>
    );
  };
  return (
    <div role="group" aria-label="Guests" className="relative h-5 w-[53.6px] shrink-0 md:h-[30.45px] md:w-[82px]">
      <div className="absolute inset-y-0 left-[2.31px] w-[48.55px] overflow-hidden md:left-[3.54px] md:w-[74.28px]">
        <div
          className="flex gap-[2.84px] transition-transform duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] [--s:0.6536] motion-reduce:transition-none md:gap-[4.35px] md:[--s:1]"
          style={{ transform: `translateX(calc(var(--s) * ${-shift.toFixed(2)}px))` }}
        >
          {guests.map((g, i) => (
            <span key={`${g.name}-${i}`} className="relative size-5 shrink-0 overflow-hidden bg-[#e1dcc8] md:size-[30.6px]">
              <Image src={g.photo!} alt="" fill sizes="31px" className="object-cover" />
            </span>
          ))}
        </div>
      </div>
      {arrow(-1)}
      {arrow(1)}
    </div>
  );
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])';

export default function PodcastPlayerDialog({
  episode,
  episodes,
  showTitle,
  heroImage,
  tagline,
  onSelect,
  onClose,
}: {
  episode: PodcastEpisode;
  /** Every episode (the page order); More episodes = the playable others. */
  episodes: PodcastEpisode[];
  /** "Design Again Podcast" (the label reads "DESIGN AGAIN PODCAST · AUDIO"). */
  showTitle: string;
  heroImage?: string;
  tagline: string;
  onSelect: (key: string) => void;
  onClose: () => void;
}) {
  // Only ever opened by a click (playingKey starts empty), so it never
  // renders on the server and can portal straight away.
  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLMediaElement | null>(null);
  const titleId = `podcast-player-${episode.key}-title`;

  const media = episodeMedia(episode);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  // Phones: About + More episodes behind "More info" (Figma 2039:68652).
  const [moreOpen, setMoreOpen] = useState(false);

  // A new episode (More episodes) starts from the top, collapsed on phones.
  const [shownKey, setShownKey] = useState(episode.key);
  if (shownKey !== episode.key) {
    setShownKey(episode.key);
    setPlaying(false);
    setCurrent(0);
    setDuration(0);
    setMoreOpen(false);
  }

  // Page scroll locked; Escape closes the topmost dialog (as PopupShell).
  useEffect(() => {
    const releaseScrollbar = keepScrollbarSpace();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const dialogs = document.querySelectorAll('[role="dialog"]');
      if (dialogs[dialogs.length - 1] !== overlayRef.current) return;
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      releaseScrollbar();
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  // Focus moves into the dialog on open and on each episode switch.
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    panel.focus({ preventScroll: true });
    // A new episode starts at the top of the dialog.
    panel.scrollTop = 0;
    const details = panel.querySelector<HTMLElement>("[data-player-details]");
    if (details) details.scrollTop = 0;
  }, [episode.key]);

  // Opened by a click ("Play right now" / a More episodes card), so the
  // browser lets it start; if it still refuses, the button shows ▶.
  useEffect(() => {
    mediaRef.current?.play().catch(() => setPlaying(false));
  }, [episode.key]);

  const toggle = useCallback(() => {
    const m = mediaRef.current;
    if (!m) return;
    if (m.paused) m.play().catch(() => {});
    else m.pause();
  }, []);

  const seek = useCallback((t: number) => {
    const m = mediaRef.current;
    if (!m || !Number.isFinite(m.duration)) return;
    m.currentTime = Math.max(0, Math.min(m.duration, t));
  }, []);

  // Focus trap: Tab / Shift+Tab cycle inside the dialog.
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab" || !panelRef.current) return;
    const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (el) => el.offsetParent !== null || el === document.activeElement,
    );
    if (!items.length) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === panelRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  // More episodes: the playable others, starting after this one (Ep10 open
  // shows Ep9 … Ep5 in Figma), wrapping round.
  const at = episodes.findIndex((e) => e.key === episode.key);
  const others = [...episodes.slice(at + 1), ...episodes.slice(0, Math.max(0, at))].filter(
    (e) => e.key !== episode.key && episodeIsPlayable(e),
  );

  // Desktop row scrolls sideways; a mouse wheel scrolls it too.
  const onRowWheel = (e: WheelEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || el.scrollWidth <= el.clientWidth) return;
    const atStart = el.scrollLeft <= 0 && e.deltaY < 0;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 && e.deltaY > 0;
    if (atStart || atEnd) return;
    el.scrollLeft += e.deltaY;
  };

  const mediaEvents = {
    onPlay: () => setPlaying(true),
    onPause: () => setPlaying(false),
    onEnded: () => setPlaying(false),
    onTimeUpdate: (e: { currentTarget: HTMLMediaElement }) => setCurrent(e.currentTarget.currentTime),
    onLoadedMetadata: (e: { currentTarget: HTMLMediaElement }) => setDuration(e.currentTarget.duration),
    onDurationChange: (e: { currentTarget: HTMLMediaElement }) => setDuration(e.currentTarget.duration),
  };

  const mediaEl =
    media?.kind === "video" ? (
      <video
        key={`${episode.key}-${media.src}`}
        ref={(el) => {
          mediaRef.current = el;
        }}
        src={media.src}
        aria-label={episode.title}
        playsInline
        preload="metadata"
        onClick={toggle}
        {...mediaEvents}
        className="size-full object-contain"
      />
    ) : media?.kind === "audio" ? (
      <audio
        key={`${episode.key}-${media.src}`}
        ref={(el) => {
          mediaRef.current = el;
        }}
        src={media.src}
        preload="metadata"
        {...mediaEvents}
      />
    ) : null;

  const kindLabel = media?.kind === "audio" ? "Audio" : media ? "Video" : episode.kind === "video" ? "Video" : "Audio";
  const guestNames = episode.guests.map((g) => g.name).filter(Boolean);
  const withPhotos = episode.guests.filter((g) => g.photo);

  const about = episode.about ? (
    <div className="flex flex-col gap-[7.4px] md:mt-[27.6px] md:gap-[13px]">
      <h3 className={`text-[13.8px] leading-[23px] md:text-[19.35px] md:leading-[23px] ${TEXT_DARK}`}>
        About this episode
      </h3>
      <p className={`text-[14.4px] leading-[21.1px] md:text-[15.7px] md:leading-[19px] ${TEXT_DARK}`}>
        {episode.about}
      </p>
    </div>
  ) : null;

  const more = others.length ? (
    <div className="flex flex-col gap-[11px] md:mt-[39px]">
      <h3 className={`text-[12px] uppercase leading-[14px] md:text-[13px] md:leading-[16px] ${TEXT_DARK}`}>
        More episodes
      </h3>
      <div
        // New episode = the row starts from its first card again.
        key={episode.key}
        onWheel={onRowWheel}
        className="flex flex-col gap-[11px] md:snap-x md:flex-row md:items-start md:gap-[19px] md:overflow-x-auto md:[scrollbar-width:none] lg:-mr-[37px] lg:pr-[37px] md:[&::-webkit-scrollbar]:hidden"
      >
        {others.map((e) => (
          <MoreEpisode key={e.key} episode={e} heroImage={heroImage} onSelect={() => onSelect(e.key)} />
        ))}
      </div>
    </div>
  ) : null;

  return createPortal(
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-100 flex items-center justify-center animate-[panel-in_0.2s_ease-out]"
    >
      <button
        type="button"
        aria-label="Close player"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-pointer bg-black/74"
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="reckless-prose relative max-h-[calc(100dvh-40px)] w-[calc(100vw-61px)] overflow-y-auto overscroll-contain bg-[#f6efdf] outline-none md:w-[min(645px,calc(100vw-48px))] md:p-8 lg:grid lg:w-[min(1187px,calc(100vw-48px),calc((100dvh-40px)*1.6372))] lg:grid-cols-[581fr_606fr] lg:overflow-hidden lg:p-0"
      >
        <CoverArt
          number={episode.number}
          heroImage={heroImage}
          tagline={tagline}
          media={media}
          title={episode.title}
          mediaSlot={mediaEl}
        />

        <div className="relative">
          <div data-player-details className="flex flex-col gap-[22px] px-[18.4px] pb-[22px] pt-[22px] md:block md:px-[23.5px] md:pb-0 md:pt-8 lg:absolute lg:inset-0 lg:overflow-y-auto lg:[scrollbar-width:none] lg:[&::-webkit-scrollbar]:hidden lg:pb-8 lg:pl-[33px] lg:pr-[37px] lg:pt-[36px]">
            <div className="flex items-center justify-between gap-4 md:block">
              <p className="text-[11px] uppercase leading-[13px] text-[#c8705a] md:pt-[11.35px] md:text-[15.5px] md:leading-[19px]">
                {showTitle} · {kindLabel}
              </p>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close player"
                data-cursor="hover"
                className={`-m-3.5 flex size-11 shrink-0 items-center justify-center text-[16px] leading-none transition-opacity hover:opacity-60 md:absolute md:right-[13px] md:top-[25px] md:m-0 md:text-[25.8px] lg:right-[29px] lg:top-[29px] ${TEXT_DARK}`}
              >
                ✕
              </button>
            </div>

            <h2
              id={titleId}
              className={`text-[25.7px] leading-[31.2px] md:mt-[26px] md:max-w-[422px] md:text-[41.3px] md:leading-[46.2px] ${TEXT_DARK}`}
            >
              {episode.title}
            </h2>

            {guestNames.length || withPhotos.length ? (
              <div
                // 3+ photos (Figma version 2, 163:30870): the strip sits at
                // y 158 (30.45 tall), "With" at y 162, the player stays at
                // y 210.66 → 5.5 above, 10.2 below. Its right edge lines up
                // with the player (x 524), not the 1-guest photo's 495.
                className={`flex items-center justify-between gap-3 ${withPhotos.length >= 3 ? "md:mt-[5.5px] md:max-w-[524px] md:pb-[10.2px]" : "md:mt-[8.5px] md:max-w-[495px]"}`}
              >
                <p className={`min-w-0 text-[11px] leading-[14px] md:text-[18px] md:leading-[22px] ${TEXT_MUTED}`}>
                  {guestNames.length ? `With ${guestNames.join(", ")}` : null}
                </p>
                {withPhotos.length >= 3 ? (
                  <GuestStrip key={episode.key} guests={withPhotos} />
                ) : withPhotos.length ? (
                  <span className="flex shrink-0 gap-1">
                    {withPhotos.map((g, i) => (
                      <span key={`${g.name}-${i}`} className="relative size-5 overflow-hidden bg-[#e1dcc8] md:size-[38px]">
                        <Image src={g.photo!} alt="" fill sizes="38px" className="object-cover" />
                      </span>
                    ))}
                  </span>
                ) : null}
              </div>
            ) : null}

            {media && media.kind !== "embed" ? (
              <div className="md:mt-3 md:max-w-[524px]">
                <Transport
                  playing={playing}
                  current={current}
                  duration={duration}
                  lengthFallback={episode.duration}
                  title={episode.title}
                  onToggle={toggle}
                  onSeek={seek}
                />
              </div>
            ) : null}

            {about || more ? (
              <button
                type="button"
                onClick={() => setMoreOpen((o) => !o)}
                aria-expanded={moreOpen}
                data-cursor="hover"
                className={`self-center text-[13.8px] leading-none text-[#1c1c1c] underline decoration-1 underline-offset-[3px] md:hidden ${moreOpen ? "hidden" : ""}`}
              >
                More info
              </button>
            ) : null}

            <div className={`flex-col gap-[22px] md:flex md:gap-0 ${moreOpen ? "flex" : "hidden"}`}>
              {about ? <div className="md:max-w-[494px]">{about}</div> : null}
              {more}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
