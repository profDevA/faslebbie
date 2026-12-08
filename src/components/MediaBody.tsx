"use client";

import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { mediaFeaturedSlug, type MediaFeatured, type MediaItem } from "@/lib/blogs";
import { STICKY_UNDER_NAV } from "@/lib/navLayout";
import { PODCAST_PATH } from "@/lib/podcast";
import { hiResUrl } from "@/sanity/image";

const DEFAULT_HERO = "/media/design-again-hero.png";
const HERO_DISPLAY_W = 1400;

/**
 * Phones / tablets (< 1024) only: videos shown before "See More" (Fas, Nov 23
 * call #6) = three rows of 2. With 6 or fewer talks there is no button.
 * Desktop shows every talk and has no button since the Nov 24 evening call
 * (Fas + Xian: "you just scroll" — the right column scrolls beside the fixed
 * podcast panel, Figma Final Cleanup 1392:16974).
 */
const MEDIA_TALKS_SHOWN = 6;

/**
 * Desktop podcast panel (Xian, Nov 25): at the top of the page it rests under
 * the tabs; scrolling, it rises with the page and locks right under the site
 * nav (STICKY_UNDER_NAV = top NAV_H_PX 82), then fills the window from the nav
 * down (100svh − 82) while the talks scroll past it. Was locked at its resting
 * 270 px, which left an empty band above it once the tabs scrolled away, and
 * made it a wide landscape box that cut the art's bottom on wide windows.
 */
const FEATURED_PANEL_DESKTOP = `${STICKY_UNDER_NAV} lg:h-[calc(100svh-82px)] lg:w-1/2 lg:shrink-0`;

function MediaPlayOverlay({ className = "size-[52px]" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 52 52"
      fill="none"
      aria-hidden
      className={`relative shrink-0 transition-transform group-hover:scale-105 ${className}`}
    >
      <circle cx="26" cy="26" r="26" fill="#010916" fillOpacity="0.4" />
      <path
        d="M38.0999 24.5273C39.4535 25.2608 39.5055 27.1846 38.1935 27.9901L21.957 37.9588C20.6449 38.7644 18.9529 37.8475 18.9113 36.3085L18.3964 17.2629C18.3548 15.7238 19.9948 14.7169 21.3485 15.4504L38.0999 24.5273Z"
        fill="white"
      />
    </svg>
  );
}

// No underline: part of the blurb was underlined like a link but wasn't one
// (mobile QA M18; Fas, Nov 23 call: "it should not be underlined"). Same p
// classes as before, so the lines sit where they did. Desktop: white italic on
// the podcast art (Figma 1392:16974; not bold — Fas, Nov 24 evening).
function FeaturedBlurb({ text }: { text: string }) {
  return (
    <p className="text-[14px] font-normal capitalize leading-[1.35] text-black max-sm:text-[16px] max-sm:font-light max-sm:normal-case max-sm:leading-[1.3] max-lg:text-white sm:max-lg:text-[18px] sm:max-lg:italic lg:text-[18px] lg:italic lg:text-white">
      {text}
    </p>
  );
}

/**
 * One card in the talk grid: a talk, or — once a talk is featured in Studio —
 * the podcast (Fas, Nov 24: "that becomes the feature one, then this becomes
 * a thumbnail").
 */
type GridCard = {
  key: string;
  title: string;
  thumb?: string;
  /** "platform · year" for a talk; the podcast's Studio tag line (empty = no line). */
  line: string;
  /** Opens the card's popup… */
  onOpen?: () => void;
  /** …or links to a page (the podcast page, Studio "Show podcast page" on). */
  href?: string;
};

function splitTalkColumns(cards: GridCard[], count = 2): GridCard[][] {
  const cols: GridCard[][] = Array.from({ length: count }, () => []);
  cards.forEach((card, i) => cols[i % count]!.push(card));
  return cols;
}

/** Podcast title (and the phone talk titles): italic, underlined, red while
 *  the card is hovered (Fas, Nov 23 call: the podcast title gets the
 *  talk-title treatment). */
const MEDIA_TITLE =
  "italic underline decoration-1 underline-offset-2 transition-colors group-hover:text-accent";

/**
 * Phones / tablets (< 1024): title (underlined, red on hover) over a plain
 * "platform · year" line — unchanged.
 * Desktop (Fas, Nov 24 evening, Figma 1392:16997 — "this goes up … this
 * becomes the line"): "platform · year" moves up, 10 px under the thumbnail,
 * italic + underlined + red on hover; the title sits 15 px under it, italic,
 * no underline. Platform · year 18 / 1.35; the title 16 / 1.35 (Fas, Nov 25
 * call: "it's italics and it should be smaller"). Flipped with `order` so the
 * phone DOM and spacing stay as they were.
 */
function TalkCard({
  card,
  order,
  hiddenOnPhones = false,
}: {
  card: GridCard;
  /** Position in the grid — orders the cards in the desktop grid. */
  order: number;
  /** Past MEDIA_TALKS_SHOWN while See More is closed (phones / tablets only). */
  hiddenOnPhones?: boolean;
}) {
  const className = `group flex w-full max-w-[190px] flex-col text-left sm:max-lg:max-w-none lg:max-w-none ${
    hiddenOnPhones ? "max-lg:hidden" : ""
  }`;
  const content = (
    <>
      {/* Desktop: the Figma 333 × 260 box, scaled to the grid column.
          Tablets (D2 R5, Dec 8; Israel's tablet frame 1882:25863): the same
          333 × 260 box (377 × 294 there), filling the column. */}
      <div className="relative flex aspect-[190/191] w-full items-center justify-center overflow-hidden bg-white sm:max-lg:aspect-[333/260] lg:aspect-[333/260]">
        {card.thumb ? (
          <Image
            src={card.thumb}
            alt={card.title}
            fill
            sizes="(max-width: 1024px) 50vw, 25vw"
            className="object-cover"
          />
        ) : null}
        <MediaPlayOverlay />
      </div>
      <p className="mt-2.5 text-[14px] font-normal capitalize italic leading-[1.35] text-black transition-colors max-lg:underline max-lg:decoration-1 max-lg:underline-offset-2 max-lg:group-hover:text-accent lg:order-2 lg:mt-[15px] lg:text-[16px]">
        {card.title}
      </p>
      {card.line ? (
        <p className="mt-[15px] text-[13px] font-normal capitalize leading-[1.35] text-black lg:order-1 lg:mt-2.5 lg:text-[18px] lg:italic lg:underline lg:decoration-1 lg:underline-offset-2 lg:transition-colors lg:group-hover:text-accent">
          {card.line}
        </p>
      ) : null}
    </>
  );
  return card.href ? (
    <Link href={card.href} data-cursor="hover" style={{ order }} className={className}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={card.onOpen} data-cursor="hover" style={{ order }} className={className}>
      {content}
    </button>
  );
}

/**
 * Phones / tablets (< 1024): Figma 3330:17914 — two independent columns
 * (round-robin), not a row-aligned grid; unchanged.
 * Tablets 640–1023 (D2 R5, Dec 8; Israel's Media tablet 1882:25863, 834
 * wide): the two columns fill the band — cards no longer capped at 190 px,
 * 30 px sides (page 24 + 6), 32 px between columns, 37 px between rows.
 * Desktop (Figma 1392:16974, Nov 24 evening; 2 per row — Xian): the column
 * wrappers turn into `display: contents` and the cards become one row-aligned
 * grid of 2, kept in the Studio order by each card's `order`. Gaps are the
 * 1440 frame's 27 / 33 px, scaled down with the window below 1440.
 */
function TalkGrid({
  cards,
  phonesShown,
}: {
  cards: GridCard[];
  /** Phones / tablets show only this many (See More closed). */
  phonesShown: number;
}) {
  const columns = splitTalkColumns(cards, 2);

  return (
    <div className="flex w-full items-start justify-center gap-2.5 sm:max-lg:gap-8 sm:max-lg:px-1.5 lg:grid lg:grid-cols-2 lg:gap-x-[min(1.875vw,27px)] lg:gap-y-[min(2.29vw,33px)]">
      {columns.map((col, colIndex) => (
        <div
          key={colIndex}
          className={`flex min-w-0 flex-1 flex-col gap-[18px] sm:max-lg:gap-[37px] lg:contents ${
            colIndex === 0 ? "items-end" : "items-start"
          }`}
        >
          {col.map((card, rowIndex) => {
            const gridIndex = colIndex + rowIndex * 2;
            return (
              <TalkCard
                key={card.key}
                card={card}
                order={gridIndex}
                hiddenOnPhones={gridIndex >= phonesShown}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

/**
 * The talk grid plus, on phones / tablets, "See More" / "See Less" (same text
 * button as Teaching's "See All Student Projects"). See More opens the rest in
 * place; See Less keeps the button where it was on screen (like case-study
 * Load Less, mobile QA R3), so you aren't left far below the shorter list.
 * Desktop always shows every talk and never the button (Nov 24 evening).
 */
function TalkList({
  cards,
  expanded,
  onExpandedChange,
  className = "",
}: {
  cards: GridCard[];
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  className?: string;
}) {
  const toggleRef = useRef<HTMLButtonElement>(null);
  const lessTop = useRef<number | null>(null);

  useLayoutEffect(() => {
    const top = lessTop.current;
    const btn = toggleRef.current;
    if (top == null || expanded || !btn) return;
    lessTop.current = null;
    const d = btn.getBoundingClientRect().top - top;
    if (Math.abs(d) >= 1) window.scrollBy({ top: d, behavior: "instant" });
  }, [expanded]);

  const hasMore = cards.length > MEDIA_TALKS_SHOWN;
  // Every talk is rendered; while See More is closed, phones / tablets hide
  // the ones past the first N with CSS (desktop shows them all). The first N
  // are a prefix of the Studio list, so a card's index (and its
  // /blogs/media/<talk> popup) is the same collapsed or expanded.
  const phonesShown = hasMore && !expanded ? MEDIA_TALKS_SHOWN : cards.length;

  return (
    <div className={`flex w-full flex-col ${className}`}>
      <TalkGrid cards={cards} phonesShown={phonesShown} />
      {hasMore ? (
        <div className="mt-14 flex justify-center pb-8 lg:hidden">
          <button
            ref={toggleRef}
            type="button"
            aria-expanded={expanded}
            onClick={(e) => {
              if (expanded) {
                lessTop.current = e.currentTarget.getBoundingClientRect().top;
              }
              onExpandedChange(!expanded);
            }}
            data-cursor="hover"
            className="reckless-prose text-[22px] font-normal text-black underline decoration-from-font underline-offset-4 lg:text-[27px]"
          >
            {expanded ? "See Less" : "See More"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** What the featured panel shows: the podcast (default) or a talk featured in Studio. */
type FeaturedPanel = {
  title: string;
  blurb?: string;
  /** Last line: the podcast's Studio tag line; a talk's "platform · year". */
  tag?: string;
  image?: string;
  /** A talk: its landscape thumbnail is shown whole (cover would cut its
   *  sides off in the tall panel). Desktop: the panel is dark and the picture
   *  fills a box at its top (window height − 460 px), so the white title,
   *  pinned near the window bottom, always sits on the dark below the picture
   *  — at the top of the page (panel runs 188 px past the window) and once
   *  locked under the nav. The podcast art covers the whole panel. */
  contain?: boolean;
  /** Opens a popup (the podcast's "Coming Soon", or the talk)… */
  onClick?: () => void;
  /** …or links to a page (the podcast page, Studio "Show podcast page" on). */
  href?: string;
};

function FeaturedCard({ panel }: { panel: FeaturedPanel }) {
  // Phones / tablets (Dec 2, Israel's final Media frames): the art runs edge
  // to edge with the title + blurb in white on it — phones 1723:16859 (390 ×
  // 550, centred under the wordmark: the art covers the box by height, the
  // wordmark's bottom sits at 65 % of it), tablets 1882:25863 (834 × 815,
  // bottom-left, 45 in, 52 up).
  // Desktop (Figma Final Cleanup 1392:16974, Fas, Nov 24 evening): the left
  // half of the window, flush with its left edge, fixed while the talks
  // scroll ("like Build, where the left is fixed"); the art covers the panel,
  // title + blurb in white on the art, bottom-left (37 in, 54 up; Dec 2,
  // Figma 1723:16083 — no "Featured" chip any more).
  // Text pinned (Xian, Nov 25 — "go with pinning the text"): at the top of
  // the page the panel runs below the window, so the art is a layer behind
  // and the text block is the panel's last row, sticky 54 px above the window
  // bottom; once the panel locks under the nav it rests 54 px above the
  // panel's own bottom, as before. CSS only.
  // Studio "Show podcast page" (Nov 30): on = a link to the podcast page;
  // off = the button that opens the "Coming Soon" popup (onClick), as before.
  // Desktop art (D2 R1, Dec 8; Israel's frame 1723:16083 — wordmark centred,
  // title + blurb under it, bottom-left): the art is held to the same window
  // box as the pinned text (under the nav → window bottom), so the wordmark
  // sits above the text at every scroll position. Before, at the top of the
  // page the art hung with the panel 188 px below the window while the text
  // was pinned to the window bottom, so the text sat on the wordmark. Locked
  // under the nav it looks as before. The art's wrapper reaches 188 px above
  // the panel (the panel's resting top 270 − nav 82) and the art is
  // sticky inside it; the panel clips what reaches above it. A featured talk
  // (`contain`) is unchanged.
  const className = `group relative flex w-full flex-col gap-2.5 text-left max-lg:-mx-6 max-lg:mb-4 max-lg:w-[calc(100%+48px)] lg:justify-end lg:gap-0 ${FEATURED_PANEL_DESKTOP}${
    panel.contain ? " lg:bg-[#1e1e1e]" : " lg:overflow-clip"
  }`;
  const content = (
    <>
      <div
        className={`max-lg:contents lg:absolute lg:inset-x-0 lg:bottom-0 ${
          panel.contain ? "lg:top-0" : "lg:top-[-188px]"
        }`}
      >
      <div
        className={`relative aspect-[390/550] w-full overflow-hidden sm:aspect-[834/815] lg:aspect-auto ${
          panel.contain
            ? "bg-[#1e1e1e] lg:absolute lg:inset-x-0 lg:top-0 lg:h-[calc(100svh-460px)]"
            : "bg-[#d9d9d9] lg:sticky lg:top-[82px] lg:h-[calc(100svh-82px)]"
        }`}
      >
        {panel.image ? (
          <Image
            src={panel.image}
            alt={panel.title}
            fill
            priority
            quality={90}
            sizes="(max-width: 1024px) 100vw, 50vw"
            className={`${panel.contain ? "object-contain" : "object-cover"} transition-opacity group-hover:opacity-95`}
          />
        ) : null}
      </div>
      </div>
      <div className="flex w-full flex-col gap-2 capitalize not-italic max-sm:absolute max-sm:inset-x-0 max-sm:top-[calc(65%+24px)] max-sm:mx-auto max-sm:w-[300px] max-sm:max-w-[calc(100%-48px)] max-sm:gap-4 max-sm:text-center sm:max-lg:absolute sm:max-lg:bottom-[52px] sm:max-lg:left-[45px] sm:max-lg:w-auto sm:max-lg:max-w-[min(560px,calc(100%-90px))] sm:max-lg:gap-[15px] lg:sticky lg:bottom-[54px] lg:mb-[54px] lg:ml-[37px] lg:mr-[27px] lg:w-auto lg:max-w-[min(32vw,460px)] lg:gap-[15px]">
        {/* Desktop: the title sits on the art, so it stays white on hover (the
            red hover made it unreadable on the red podcast art — Fas, Nov 30
            team call; Israel's Nov 30 Media frames keep it white). Phones keep
            the red hover under the art. */}
        <p className={`text-[14px] font-normal leading-[0.91] text-black ${MEDIA_TITLE} max-sm:text-[16px] max-sm:font-medium max-sm:leading-[1.3] max-lg:text-white max-lg:group-hover:text-white sm:max-lg:text-[18px] sm:max-lg:leading-[1.35] lg:text-[18px] lg:leading-[1.35] lg:text-white lg:group-hover:text-white`}>
          {panel.title}
        </p>
        {panel.blurb ? <FeaturedBlurb text={panel.blurb} /> : null}
        {/* Studio "Tag line" — empty = no line (Fas, Nov 23: drop "Podcast · Ongoing"). */}
        {panel.tag ? (
          <p className="text-[13px] font-normal leading-[1.35] text-black max-lg:text-white lg:text-[18px] lg:text-white">
            {panel.tag}
          </p>
        ) : null}
      </div>
    </>
  );
  return panel.href ? (
    <Link href={panel.href} data-cursor="hover" className={className}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={panel.onClick} data-cursor="hover" className={className}>
      {content}
    </button>
  );
}

/**
 * Desktop: Figma Final Cleanup 1392:16974 (Nov 24 evening) — podcast panel on
 * the left half, talks 2 per row on the right half (at 1440: 14 in from the
 * middle, 13 from the right edge, cards 333). Needs the page's media <main>
 * to run edge to edge (BlogsBody). Phones / tablets: Figma 3330:17914.
 */
export default function MediaBody({
  featured,
  talks,
  onOpenFeatured,
  onOpenTalk,
  expanded,
  onExpandedChange,
}: {
  featured: MediaFeatured | null;
  talks: MediaItem[];
  /** Studio "Show podcast page" off: the card opens the "Coming Soon" popup.
   *  Undefined (on): the card links to the podcast page. */
  onOpenFeatured?: () => void;
  onOpenTalk: (talkIndex: number) => void;
  /** See More open — held by the page, because closing a talk popup
   *  remounts this list and would fold it back to the first rows. */
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
}) {
  if (!featured && !talks.length) {
    return (
      <p className="reckless-prose text-center text-[15px] font-normal leading-relaxed text-black/55">
        Media will appear here once added in Studio → Blogs &amp; Media → Media.
      </p>
    );
  }

  // Studio "Feature on the Media page" (Fas, Nov 24: "select one, that
  // becomes the feature one, then this becomes a thumbnail"; Dec 1): the first
  // talk switched on takes the panel and the podcast becomes the grid's first
  // card. None on = the podcast panel, as before. Talk indexes stay the Studio
  // order, so each popup (and its Previous / Next) is unchanged.
  const featuredTalkIndex = talks.findIndex((t) => t.featured);
  const featuredTalk = featuredTalkIndex >= 0 ? talks[featuredTalkIndex] : null;
  const podcastOpen = onOpenFeatured ? { onClick: onOpenFeatured } : { href: PODCAST_PATH };
  const talkCards: GridCard[] = talks.flatMap((t, i) =>
    i === featuredTalkIndex
      ? []
      : [
          {
            key: t.slug,
            title: t.title,
            thumb: t.thumb,
            line: `${t.platform} · ${t.year}`,
            onOpen: () => onOpenTalk(i),
          },
        ],
  );
  const cards: GridCard[] =
    featuredTalk && featured
      ? [
          {
            key: mediaFeaturedSlug(featured),
            title: featured.title,
            thumb: hiResUrl(featured.heroImage?.trim(), 700) || DEFAULT_HERO,
            line: featured.tag,
            onOpen: podcastOpen.onClick,
            href: podcastOpen.href,
          },
          ...talkCards,
        ]
      : talkCards;
  const panel: FeaturedPanel | null = featuredTalk
    ? {
        title: featuredTalk.title,
        tag: [featuredTalk.platform, featuredTalk.year].filter(Boolean).join(" · "),
        image: hiResUrl(featuredTalk.thumb, HERO_DISPLAY_W),
        contain: true,
        onClick: () => onOpenTalk(featuredTalkIndex),
      }
    : featured
      ? {
          title: featured.title,
          blurb: featured.listingBlurb,
          tag: featured.tag,
          image: hiResUrl(featured.heroImage?.trim(), HERO_DISPLAY_W) || DEFAULT_HERO,
          ...podcastOpen,
        }
      : null;

  if (!panel) {
    return (
      <TalkList
        cards={cards}
        expanded={expanded}
        onExpandedChange={onExpandedChange}
        className="reckless-prose max-w-[1408px] lg:max-w-none"
      />
    );
  }

  return (
    <div className="reckless-prose flex w-full max-w-[1397px] flex-col gap-3 pt-10 max-md:gap-2 lg:max-w-none lg:flex-row lg:items-start lg:gap-0 lg:pt-16">
      <FeaturedCard panel={panel} />
      {cards.length ? (
        <TalkList
          cards={cards}
          expanded={expanded}
          onExpandedChange={onExpandedChange}
          className="lg:min-w-0 lg:flex-1 lg:pb-16 lg:pl-[min(0.97vw,14px)] lg:pr-[min(0.9vw,13px)]"
        />
      ) : null}
    </div>
  );
}
