"use client";

import Image from "next/image";
import { Fragment, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { parseVideoEmbed } from "@/lib/blogEditorColors";
import { episodeIsPlayable, type PodcastEpisode, type PodcastGuest } from "@/lib/podcast";

// Episode cards (Figma Final Cleanup 1620:18102; Ep 10 more info 1657:31950,
// playing 1657:32947, audio player 1657:33865). Desktop = two cards per row
// at the 1440 sizes; phones = one column, laid out like the earlier mobile
// frame 1447:46889 in the final look (no mobile Figma for the final version).

/** Figma "PLAY RIGHT NOW" icon (outlined triangle). */
function PlayIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 10.28 13.0872" aria-hidden className={className} fill="currentColor">
      <path d="M0 13.0872V0L10.28 6.54361L0 13.0872ZM1.61014 10.1396L7.26636 6.54361L1.61014 2.94763V10.1396Z" />
    </svg>
  );
}

function CloseIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth="1.4">
      <path d="M3 3l10 10M13 3L3 13" />
    </svg>
  );
}

function fmtTime(s: number): string {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const total = Math.floor(s);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

/** Figma 1657:33865 — "EPISODE PLAYER": play / pause, progress, time. */
function AudioPlayer({ src, title }: { src: string; title: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);

  // Opened by "Play right now" (a click), so the browser lets it start.
  useEffect(() => {
    audioRef.current?.play().catch(() => {});
  }, []);

  const toggle = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => {});
    else a.pause();
  };

  const seekTo = (t: number) => {
    const a = audioRef.current;
    if (!a || !duration) return;
    a.currentTime = Math.max(0, Math.min(duration, t));
  };

  const onTrackPointer = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    seekTo(((e.clientX - r.left) / r.width) * duration);
  };

  const onTrackKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") seekTo(current + 5);
    else if (e.key === "ArrowLeft") seekTo(current - 5);
    else return;
    e.preventDefault();
  };

  const pct = duration ? Math.min(100, (current / duration) * 100) : 0;

  return (
    <div className="mt-[3px] flex items-center gap-4">
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? `Pause ${title}` : `Play ${title}`}
        data-cursor="hover"
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#3f191b] text-white transition-opacity hover:opacity-90"
      >
        {playing ? (
          <svg viewBox="0 0 14 16" aria-hidden className="h-4 w-3.5" fill="currentColor">
            <rect x="1" y="1" width="4" height="14" rx="0.5" />
            <rect x="9" y="1" width="4" height="14" rx="0.5" />
          </svg>
        ) : (
          <svg viewBox="0 0 16 18" aria-hidden className="ml-0.5 h-[18px] w-4" fill="currentColor">
            <path d="M1 1.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L2.5.64A1 1 0 0 0 1 1.5z" />
          </svg>
        )}
      </button>
      <div className="min-w-0 flex-1">
        {/* 4 px track (Figma); the hit area is taller so it's easy to tap. */}
        <div
          role="slider"
          tabIndex={0}
          aria-label={`Seek ${title}`}
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(current)}
          aria-valuetext={`${fmtTime(current)} of ${fmtTime(duration)}`}
          onPointerDown={onTrackPointer}
          onKeyDown={onTrackKey}
          data-cursor="hover"
          className="-my-2 cursor-pointer py-2"
        >
          <div className="relative h-1 overflow-hidden rounded-[2px] bg-[#b7aa8c]">
            <div className="absolute inset-y-0 left-0 rounded-[2px] bg-[#a8401a]" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <p className="mt-[9px] whitespace-pre text-[11px] leading-[1.5] text-[#625f59]">
          {`${fmtTime(current)}  /  ${duration ? fmtTime(duration) : "--:--"}`}
        </p>
      </div>
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
      />
    </div>
  );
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

/** An uploaded video (Studio "Audio or video file (upload)", Dec 1): the
 *  browser's own controls, in the same 16:9 box as a YouTube / Vimeo embed
 *  (other shapes letterbox on black). Opened by "Play right now" (a click),
 *  so the browser lets it start. */
function VideoFilePlayer({ src, title }: { src: string; title: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    videoRef.current?.play().catch(() => {});
  }, []);
  return (
    <div className="mt-3 aspect-video w-full overflow-hidden rounded-[4px] bg-black">
      <video
        ref={videoRef}
        src={src}
        title={title}
        aria-label={title}
        controls
        playsInline
        preload="metadata"
        className="size-full object-contain"
      />
    </div>
  );
}

/**
 * The inline player (Close player hides it). Video episodes: the YouTube /
 * Vimeo link, else an uploaded video, else audio. Audio episodes: the audio,
 * else whichever video there is. An upload counts as video by its file type
 * (podcastFromSanity), whatever the episode's Type says.
 */
function EpisodePlayer({ episode }: { episode: PodcastEpisode }) {
  const embed = episode.videoUrl ? parseVideoEmbed(episode.videoUrl) : null;
  const { videoFile, audioSrc } = episode;
  const media: { kind: "embed" | "file" | "audio"; src: string } | null =
    episode.kind === "video"
      ? embed
        ? { kind: "embed", src: embed.src }
        : videoFile
          ? { kind: "file", src: videoFile }
          : audioSrc
            ? { kind: "audio", src: audioSrc }
            : null
      : audioSrc
        ? { kind: "audio", src: audioSrc }
        : embed
          ? { kind: "embed", src: embed.src }
          : videoFile
            ? { kind: "file", src: videoFile }
            : null;

  return (
    <div className="rounded-[8px] bg-[#e8dfc7] px-4 pb-4 pt-3 lg:px-5 lg:pb-5">
      <p className="text-[10px] font-bold uppercase leading-[1.5] text-[#3f191b]">Episode player</p>
      {media?.kind === "embed" ? (
        <div className="mt-3 aspect-video w-full overflow-hidden rounded-[4px] bg-black">
          <iframe
            src={withAutoplay(media.src)}
            title={episode.title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            className="size-full"
          />
        </div>
      ) : media?.kind === "file" ? (
        <VideoFilePlayer src={media.src} title={episode.title} />
      ) : media?.kind === "audio" ? (
        <AudioPlayer src={media.src} title={episode.title} />
      ) : null}
    </div>
  );
}

/** Names right-aligned under each photo (Figma). Size by guest count. */
function Guest({
  guest,
  aspect,
  count,
  sizes,
}: {
  guest: PodcastGuest;
  aspect: string;
  count: number;
  sizes: string;
}) {
  const name =
    count <= 2
      ? "text-[15px] lg:text-[20px] lg:tracking-[0.2px]"
      : count === 3
        ? "text-[13px] lg:text-[18px]"
        : "text-[12px] font-medium lg:text-[16px]";
  const role =
    count <= 2 ? "text-[11px] lg:text-[14px]" : count === 3 ? "text-[10px] lg:text-[12px]" : "text-[10px] lg:text-[13px]";
  return (
    <figure className="flex w-full flex-col">
      <div className={`relative w-full overflow-hidden bg-[#e1dcc8] ${aspect}`}>
        {guest.photo ? (
          <Image src={guest.photo} alt={guest.name} fill sizes={sizes} className="object-cover" />
        ) : null}
      </div>
      <figcaption
        className={`flex flex-col items-end text-right text-[#1f1c06] ${
          count === 1 ? "mt-2 lg:mt-[18px]" : count === 2 ? "mt-2 lg:mt-[13px]" : "mt-1.5 lg:mt-2"
        }`}
      >
        {guest.name ? <span className={`leading-tight ${name}`}>{guest.name}</span> : null}
        {guest.role ? (
          <span className={`mt-0.5 font-light leading-tight ${role}`}>{guest.role}</span>
        ) : null}
      </figcaption>
    </figure>
  );
}

const TITLE =
  "text-[24px] font-light leading-[1.05] tracking-[0.5px] text-[#1f1c06] lg:text-[39.5px] lg:leading-none lg:tracking-[1px]";

/**
 * Guests by count (Figma 1620:18102): 1 = one large photo; 2 = two columns,
 * the right one lower; 3 = one left, two right, the title under the left
 * guest; 4 = two and two, the right column lower. Offsets are the 1440
 * positions as a share of the column width, so they scale with the card.
 */
function Guests({
  guests,
  title,
  titleId,
}: {
  guests: PodcastGuest[];
  title: string;
  titleId: string;
}) {
  const n = guests.length;
  const sizes = "(max-width: 1024px) 45vw, 260px";
  if (n === 1) {
    return (
      <div className="mt-3 w-[73.4%] lg:mt-[18px]">
        <Guest guest={guests[0]!} count={1} aspect="aspect-[409/316]" sizes="(max-width: 1024px) 70vw, 420px" />
      </div>
    );
  }
  if (n === 2) {
    return (
      <div className="mt-3 grid grid-cols-[228fr_245fr] gap-x-[15%] lg:mt-[18px]">
        <Guest guest={guests[0]!} count={2} aspect="aspect-[228/226]" sizes={sizes} />
        <div className="pt-[35.5%]">
          <Guest guest={guests[1]!} count={2} aspect="aspect-[245/243]" sizes={sizes} />
        </div>
      </div>
    );
  }
  if (n === 3) {
    return (
      <div className="mt-3 grid grid-cols-2 gap-x-[16.3%] lg:mt-[18px]">
        <div className="flex flex-col pt-[49%]">
          <Guest guest={guests[0]!} count={3} aspect="aspect-[233/215]" sizes={sizes} />
          <h3 id={titleId} className={`mt-auto pt-6 lg:pt-[67px] ${TITLE}`}>
            {title}
          </h3>
        </div>
        <div className="flex flex-col gap-4 pt-[3%] lg:gap-[43px]">
          <Guest guest={guests[1]!} count={3} aspect="aspect-[233/200]" sizes={sizes} />
          <Guest guest={guests[2]!} count={3} aspect="aspect-[233/200]" sizes={sizes} />
        </div>
      </div>
    );
  }
  // 4
  return (
    <div className="mt-3 grid grid-cols-2 gap-x-[13.1%] lg:mt-[18px]">
      <div className="flex flex-col gap-4 lg:gap-6">
        <Guest guest={guests[0]!} count={4} aspect="aspect-[240/166]" sizes={sizes} />
        <Guest guest={guests[1]!} count={4} aspect="aspect-[240/166]" sizes={sizes} />
      </div>
      <div className="flex flex-col gap-4 pt-[12%] lg:gap-6">
        <Guest guest={guests[2]!} count={4} aspect="aspect-[240/166]" sizes={sizes} />
        <Guest guest={guests[3]!} count={4} aspect="aspect-[240/166]" sizes={sizes} />
      </div>
    </div>
  );
}

const PILL =
  "inline-flex h-11 shrink-0 items-center rounded-full text-[13px] uppercase leading-none transition-opacity lg:h-[49.4px] lg:text-[17.2px]";

/**
 * One card = its main block (row 1 of the pair grid) and, while "More info"
 * or the player is open, a details block under it (row 2). Main blocks in a
 * row share a height like Figma's 730; an open card grows on its own (Ep 10
 * open next to Ep 9 closed, 1657:31950).
 */
function EpisodeCard({
  episode,
  column,
  playing,
  infoOpen,
  onPlay,
  onClosePlayer,
  onToggleInfo,
}: {
  episode: PodcastEpisode;
  column: 0 | 1;
  playing: boolean;
  infoOpen: boolean;
  onPlay: () => void;
  onClosePlayer: () => void;
  onToggleInfo: () => void;
}) {
  const open = playing || infoOpen;
  const n = episode.guests.length;
  const detailsId = `episode-${episode.key}-details`;
  const col = column === 0 ? "lg:col-start-1" : "lg:col-start-2";
  const kind = episode.kind === "video" ? "Video" : "Audio";
  const guestNames = episode.guests.map((g) => g.name).filter(Boolean);

  return (
    <>
      <article
        id={`episode-${episode.key}`}
        aria-labelledby={`episode-${episode.key}-title`}
        className={`flex scroll-mt-[72px] flex-col bg-[#f8f3db] px-[17px] pb-5 pt-[18px] lg:row-start-1 lg:scroll-mt-[100px] lg:px-10 lg:pb-[30px] lg:pt-[30px] ${col} ${
          open ? "rounded-t-[10px]" : "rounded-[10px]"
        } ${column === 1 ? "max-lg:mt-6" : ""}`}
      >
        <div className="flex items-center justify-between gap-4">
          <p className="flex items-center gap-1 text-[12px] font-light leading-none tracking-[0.5px] text-[#1f1c06] lg:text-[14px] lg:tracking-[1px]">
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-[#b05f3f] lg:size-[11.85px]" />
            {kind}
            {episode.duration ? ` · ${episode.duration}` : ""}
          </p>
          {typeof episode.number === "number" ? (
            <p className="text-[20px] font-medium leading-none tracking-[1px] text-[#bf613c] lg:text-[26px]">
              Ep:{episode.number}
            </p>
          ) : null}
        </div>

        {n ? (
          <Guests guests={episode.guests} title={episode.title} titleId={`episode-${episode.key}-title`} />
        ) : null}

        {n !== 3 ? (
          <h3
            id={`episode-${episode.key}-title`}
            className={`mt-6 max-w-[77%] lg:mt-[44px] ${TITLE}`}
          >
            {episode.title}
          </h3>
        ) : null /* 3 guests: the title sits in the left column (Guests). */}

        <div className="mt-auto flex items-center justify-between gap-3 pt-6 lg:pt-[45px]">
          {episodeIsPlayable(episode) ? (
            playing ? (
              <button
                type="button"
                onClick={onClosePlayer}
                data-cursor="hover"
                className={`${PILL} gap-1.5 bg-[#bf613c] pl-3 pr-4 text-white hover:opacity-90 lg:gap-[4px] lg:pl-[12px] lg:pr-[18px]`}
              >
                <CloseIcon className="size-4 lg:size-5" />
                Close player
              </button>
            ) : (
              <button
                type="button"
                onClick={onPlay}
                data-cursor="hover"
                className={`${PILL} gap-2 bg-[#bf613c] pl-3.5 pr-4 text-white hover:opacity-90 lg:gap-[12px] lg:pl-[20px] lg:pr-[19.3px]`}
              >
                <PlayIcon className="h-[11px] w-[9px] lg:h-[13.1px] lg:w-[10.3px]" />
                Play right now
              </button>
            )
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onToggleInfo}
            aria-expanded={infoOpen}
            aria-controls={infoOpen ? detailsId : undefined}
            data-cursor="hover"
            className={`${PILL} justify-center border border-[#bf613c] px-5 text-[#bf613c] hover:bg-[#bf613c]/10 lg:min-w-[147.7px] lg:px-[26.8px]`}
          >
            {infoOpen ? "Less info" : "More info"}
          </button>
        </div>
      </article>

      {open ? (
        <div
          id={detailsId}
          className={`rounded-b-[10px] bg-[#f8f3db] px-[17px] pb-5 pt-1 lg:row-start-2 lg:self-start lg:px-[20.5px] lg:pb-[30px] lg:pt-[14.5px] ${col}`}
        >
          <div className="border-t border-[#cec5aa]">
            {playing ? (
              <div className="pt-5 lg:pt-[21px]">
                <EpisodePlayer episode={episode} />
              </div>
            ) : null}
            {infoOpen ? (
              <div className={playing ? "mt-5 border-t border-[#cec5aa] pt-5" : "pt-5"}>
                <h4 className="text-[18px] font-light leading-[1.5] tracking-[0.2px] text-[#1b1b1b] lg:text-[20px]">
                  About this episode
                </h4>
                {episode.about ? (
                  <p className="mt-3 text-[15px] font-light leading-[1.5] tracking-[0.16px] text-[#625f59] lg:mt-[18px] lg:text-[16px]">
                    {episode.about}
                  </p>
                ) : null}
                <dl className="mt-4 flex flex-wrap gap-x-10 gap-y-3 lg:mt-[18px] lg:gap-x-[93px]">
                  {[
                    guestNames.length
                      ? { label: guestNames.length > 1 ? "Guests" : "Guest", value: guestNames.join(", ") }
                      : null,
                    typeof episode.number === "number"
                      ? { label: "Episode", value: `Ep:${episode.number}` }
                      : null,
                    episode.duration ? { label: "Duration", value: episode.duration } : null,
                  ]
                    .filter((d): d is { label: string; value: string } => d !== null)
                    .map((d) => (
                      <div key={d.label} className="flex flex-col gap-1.5 lg:gap-[13px]">
                        <dt className="text-[15px] font-light leading-none tracking-[0.17px] text-[#1e1e1d] lg:text-[16.7px]">
                          {d.label}
                        </dt>
                        <dd className="text-[12.5px] font-light leading-none tracking-[0.13px] text-[#675f59]">
                          {d.value}
                        </dd>
                      </div>
                    ))}
                </dl>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}

/** Pairs of cards; each pair is a 2 × 2 grid on desktop (mains, then details). */
export default function EpisodeGrid({
  episodes,
  playingKey,
  infoOpen,
  onPlay,
  onClosePlayer,
  onToggleInfo,
}: {
  episodes: PodcastEpisode[];
  playingKey: string | null;
  infoOpen: ReadonlySet<string>;
  onPlay: (key: string) => void;
  onClosePlayer: () => void;
  onToggleInfo: (key: string) => void;
}) {
  const pairs: PodcastEpisode[][] = [];
  episodes.forEach((e, i) => {
    if (i % 2 === 0) pairs.push([e]);
    else pairs[pairs.length - 1]!.push(e);
  });

  return (
    <div className="mt-6 flex flex-col gap-6 lg:mt-[23.6px] lg:gap-[58px]">
      {pairs.map((pair) => (
        <div key={pair.map((e) => e.key).join("|")} className="grid grid-cols-1 lg:grid-cols-2 lg:gap-x-[60px]">
          {pair.map((episode, column) => (
            <Fragment key={episode.key}>
              <EpisodeCard
                episode={episode}
                column={column === 0 ? 0 : 1}
                playing={playingKey === episode.key}
                infoOpen={infoOpen.has(episode.key)}
                onPlay={() => onPlay(episode.key)}
                onClosePlayer={onClosePlayer}
                onToggleInfo={() => onToggleInfo(episode.key)}
              />
            </Fragment>
          ))}
        </div>
      ))}
    </div>
  );
}
