"use client";

import Image from "next/image";
import { Fragment } from "react";
import { episodeIsPlayable, type PodcastEpisode, type PodcastGuest } from "@/lib/podcast";

// Episode cards — Israel's final design (Dec 2, Figma Final Cleanup
// 4O6ko9fovLnjtUJotdcgmx): All episodes 1620:18102 (desktop), 1884:25863
// (tablet), 1751:17481 (phones) = Ade's Dec 3–4 row 2039:73265 / 2039:73722 /
// 2039:73498 (pixel-identical); cards for 1–5 guests (1787:45044 …
// 1872:42245); More info 1657:31950 = 2039:75690.
// Dec 4 (Ade's new row): "Play right now" opens the player dialog
// (PodcastPlayerDialog, 2039:67503) and the card's button reads "Now playing"
// while its episode is in the dialog (2039:67553). The Dec 2 in-card video /
// audio player and the guest thumbnail slider are gone.
// Desktop = two cards per row at the 1440 sizes (lg:); tablets (md:) use the
// same card sizes one per row (Figma tablet frames); phones = one column.

/** Figma "PLAY RIGHT NOW" icon (outlined triangle). */
function PlayIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 10.28 13.0872" aria-hidden className={className} fill="currentColor">
      <path d="M0 13.0872V0L10.28 6.54361L0 13.0872ZM1.61014 10.1396L7.26636 6.54361L1.61014 2.94763V10.1396Z" />
    </svg>
  );
}

/** Figma "codex:audio" (sound bars) on the "Now playing" button (2039:67553). */
function SoundBarsIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10v4" />
    </svg>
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
      ? "text-[15px] md:text-[20px] md:tracking-[0.2px]"
      : count === 3
        ? "text-[13px] md:text-[18px]"
        : count === 4
          ? "text-[12px] font-medium md:text-[16px]"
          : "text-[10px] font-medium md:text-[11.2px] md:tracking-[-0.11px]";
  const role =
    count <= 2
      ? "text-[11px] md:text-[14px]"
      : count === 3
        ? "text-[10px] md:text-[12px]"
        : count === 4
          ? "text-[10px] md:text-[13px]"
          : "text-[9px] md:text-[9.1px] md:tracking-[-0.11px]";
  return (
    <figure className="flex w-full flex-col">
      <div className={`relative w-full overflow-hidden bg-[#e1dcc8] ${aspect}`}>
        {guest.photo ? (
          <Image src={guest.photo} alt={guest.name} fill sizes={sizes} className="object-cover" />
        ) : null}
      </div>
      <figcaption
        className={`flex flex-col items-end text-right text-[#1f1c06] ${
          count === 1 ? "mt-2 md:mt-[18px]" : count === 2 ? "mt-2 md:mt-[13px]" : count === 5 ? "mt-1 md:mt-[7px]" : "mt-1.5 md:mt-2"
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
  "text-[24px] font-light leading-[1.05] tracking-[0.5px] text-[#1f1c06] md:text-[39.5px] md:leading-none md:tracking-[1px]";

/**
 * Guests by count (Figma 1620:18102, 1872:42245): 1 = one large photo; 2 = two
 * columns, the right one lower; 3 = one left, two right, the title under the
 * left guest; 4 = two and two, the right column lower; 5 = two, one, two (the
 * middle one centred between the rows). Offsets are the 1440 positions as a
 * share of the column width, so they scale with the card.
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
  const sizes = "(max-width: 768px) 45vw, 260px";
  if (n === 1) {
    return (
      <div className="mt-3 w-[73.4%] md:mt-[18px]">
        <Guest guest={guests[0]!} count={1} aspect="aspect-[409/316]" sizes="(max-width: 768px) 70vw, 420px" />
      </div>
    );
  }
  if (n === 2) {
    return (
      <div className="mt-3 grid grid-cols-[228fr_245fr] gap-x-[15%] md:mt-[18px]">
        <Guest guest={guests[0]!} count={2} aspect="aspect-[228/226]" sizes={sizes} />
        <div className="pt-[35.5%]">
          <Guest guest={guests[1]!} count={2} aspect="aspect-[245/243]" sizes={sizes} />
        </div>
      </div>
    );
  }
  if (n === 3) {
    return (
      <div className="mt-3 grid grid-cols-2 gap-x-[16.3%] md:mt-[18px]">
        <div className="flex flex-col pt-[49%]">
          <Guest guest={guests[0]!} count={3} aspect="aspect-[233/215]" sizes={sizes} />
          <h3 id={titleId} className={`mt-auto pt-6 md:pt-[67px] ${TITLE}`}>
            {title}
          </h3>
        </div>
        <div className="flex flex-col gap-4 pt-[3%] md:gap-[43px]">
          <Guest guest={guests[1]!} count={3} aspect="aspect-[233/200]" sizes={sizes} />
          <Guest guest={guests[2]!} count={3} aspect="aspect-[233/200]" sizes={sizes} />
        </div>
      </div>
    );
  }
  if (n === 4) {
    return (
      <div className="mt-3 grid grid-cols-2 gap-x-[13.1%] md:mt-[18px]">
        <div className="flex flex-col gap-4 md:gap-6">
          <Guest guest={guests[0]!} count={4} aspect="aspect-[240/166]" sizes={sizes} />
          <Guest guest={guests[1]!} count={4} aspect="aspect-[240/166]" sizes={sizes} />
        </div>
        <div className="flex flex-col gap-4 pt-[12%] md:gap-6">
          <Guest guest={guests[2]!} count={4} aspect="aspect-[240/166]" sizes={sizes} />
          <Guest guest={guests[3]!} count={4} aspect="aspect-[240/166]" sizes={sizes} />
        </div>
      </div>
    );
  }
  // 5 (Figma 1872:42245): columns 167.7 wide at x 0 / 196 / 389 of 557;
  // rows 231 apart; the middle guest 129 down (77 % of a column).
  const five = "(max-width: 768px) 30vw, 170px";
  return (
    <div className="mt-3 grid grid-cols-3 gap-x-[4.6%] md:mt-[30px]">
      <div className="flex flex-col gap-4 md:gap-[53px]">
        <Guest guest={guests[0]!} count={5} aspect="aspect-[168/151]" sizes={five} />
        <Guest guest={guests[1]!} count={5} aspect="aspect-[168/151]" sizes={five} />
      </div>
      <div className="pt-[77%]">
        <Guest guest={guests[2]!} count={5} aspect="aspect-[168/151]" sizes={five} />
      </div>
      <div className="flex flex-col gap-4 md:gap-[53px]">
        <Guest guest={guests[3]!} count={5} aspect="aspect-[168/151]" sizes={five} />
        <Guest guest={guests[4]!} count={5} aspect="aspect-[168/151]" sizes={five} />
      </div>
    </div>
  );
}

const PILL =
  "inline-flex h-11 shrink-0 items-center rounded-full text-[13px] uppercase leading-none transition-opacity md:h-[49.4px] md:text-[17.2px]";

/**
 * One card = its main block (row 1 of the pair grid) and, while "More info"
 * is open, a details block under it (row 2). Main blocks in a row share a
 * height like Figma's 730; an open card grows on its own (Ep 10 open next to
 * Ep 9 closed, 1657:31950).
 */
function EpisodeCard({
  episode,
  column,
  playing,
  infoOpen,
  onPlay,
  onToggleInfo,
}: {
  episode: PodcastEpisode;
  column: 0 | 1;
  playing: boolean;
  infoOpen: boolean;
  onPlay: () => void;
  onToggleInfo: () => void;
}) {
  const n = episode.guests.length;
  const titleId = `episode-${episode.key}-title`;
  const detailsId = `episode-${episode.key}-details`;
  const col = column === 0 ? "lg:col-start-1" : "lg:col-start-2";
  const kind = episode.kind === "video" ? "Video" : "Audio";
  const guestNames = episode.guests.map((g) => g.name).filter(Boolean);

  return (
    <>
      <article
        id={`episode-${episode.key}`}
        aria-labelledby={titleId}
        className={`flex scroll-mt-[72px] flex-col bg-[#f8f3db] px-[17px] pb-5 pt-[18px] md:px-10 md:pb-[30px] md:pt-[30px] lg:row-start-1 lg:scroll-mt-[100px] ${col} ${
          infoOpen ? "rounded-t-[10px]" : "rounded-[10px]"
        } ${column === 1 ? "max-lg:mt-6" : ""}`}
      >
        <div className="flex items-center justify-between gap-4">
          <p className="flex items-center gap-1 text-[12px] font-light leading-none tracking-[0.5px] text-[#1f1c06] md:text-[14px] md:tracking-[1px]">
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-[#b05f3f] md:size-[11.85px]" />
            {kind}
            {episode.duration ? ` · ${episode.duration}` : ""}
          </p>
          {typeof episode.number === "number" ? (
            <p className="text-[20px] font-medium leading-none tracking-[1px] text-[#bf613c] md:text-[26px]">
              Ep:{episode.number}
            </p>
          ) : null}
        </div>

        {n ? <Guests guests={episode.guests} title={episode.title} titleId={titleId} /> : null}
        {n !== 3 ? (
          <h3 id={titleId} className={`mt-6 max-w-[77%] md:mt-[44px] ${TITLE}`}>
            {episode.title}
          </h3>
        ) : null /* 3 guests: the title sits in the left column (Guests). */}

        <div className="mt-auto flex items-center justify-between gap-3 pt-6 md:pt-[45px]">
          {episodeIsPlayable(episode) ? (
            <button
              type="button"
              onClick={onPlay}
              aria-haspopup="dialog"
              data-cursor="hover"
              className={`${PILL} bg-[#bf613c] text-white hover:opacity-90 ${
                playing
                  ? "gap-1.5 pl-3 pr-4 md:gap-[4.3px] md:pl-[12.9px] md:pr-[19.3px]"
                  : "gap-2 pl-3.5 pr-4 md:gap-[12px] md:pl-[20px] md:pr-[19.3px]"
              }`}
            >
              {playing ? (
                // Figma 2039:67553: sound bars + "Now playing" while the
                // dialog has this episode.
                <>
                  <SoundBarsIcon className="size-5 md:size-6" />
                  Now playing
                </>
              ) : (
                <>
                  <PlayIcon className="h-[11px] w-[9px] md:h-[13.1px] md:w-[10.3px]" />
                  Play right now
                </>
              )}
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onToggleInfo}
            aria-expanded={infoOpen}
            aria-controls={infoOpen ? detailsId : undefined}
            data-cursor="hover"
            className={`${PILL} justify-center border border-[#bf613c] px-5 text-[#bf613c] hover:bg-[#bf613c]/10 md:min-w-[147.7px] md:px-[26.8px]`}
          >
            {infoOpen ? "Less info" : "More info"}
          </button>
        </div>
      </article>

      {infoOpen ? (
        <div
          id={detailsId}
          className={`rounded-b-[10px] bg-[#f8f3db] px-[17px] pb-5 pt-1 md:px-[20.5px] md:pb-[30px] md:pt-[14.5px] lg:row-start-2 lg:self-start ${col}`}
        >
          <div className="border-t border-[#cec5aa] pt-5">
            <h4 className="text-[18px] font-light leading-[1.5] tracking-[0.2px] text-[#1b1b1b] md:text-[20px]">
              About this episode
            </h4>
            {episode.about ? (
              <p className="mt-3 text-[15px] font-light leading-[1.5] tracking-[0.16px] text-[#625f59] md:mt-[18px] md:text-[16px]">
                {episode.about}
              </p>
            ) : null}
            <dl className="mt-4 flex flex-wrap gap-x-10 gap-y-3 md:mt-[18px] md:gap-x-[93px]">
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
                  <div key={d.label} className="flex flex-col gap-1.5 md:gap-[13px]">
                    <dt className="text-[15px] font-light leading-none tracking-[0.17px] text-[#1e1e1d] md:text-[16.7px]">
                      {d.label}
                    </dt>
                    <dd className="text-[12.5px] font-light leading-none tracking-[0.13px] text-[#675f59]">
                      {d.value}
                    </dd>
                  </div>
                ))}
            </dl>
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
  onToggleInfo,
}: {
  episodes: PodcastEpisode[];
  playingKey: string | null;
  infoOpen: ReadonlySet<string>;
  onPlay: (key: string) => void;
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
                onToggleInfo={() => onToggleInfo(episode.key)}
              />
            </Fragment>
          ))}
        </div>
      ))}
    </div>
  );
}
