"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import EpisodeGrid from "@/components/PodcastEpisodes";
import PodcastPlayerDialog from "@/components/PodcastPlayerDialog";
import { openContactDrawer } from "@/lib/contactDrawer";
import {
  PODCAST_TAB_PATHS,
  formatArticleDate,
  hostHasMore,
  podcastHasAbout,
  podcastTabFromPath,
  type PodcastData,
  type PodcastHost,
  type PodcastTab,
} from "@/lib/podcast";
import { useScrollTopOnMount } from "@/lib/useScrollTopOnMount";

/**
 * Design Again podcast page (Nov 30) — Figma Final Cleanup, page Media, green
 * box 1659:38133: breadcrumb, hero, tabs. Since Dec 1 (Fas, Nov 30 podcast
 * call; Figma 1816:52283): tabs "About / Episodes (n) / Articles (n)", the
 * page opens on About, no "Featured", one hero image. Desktop follows the
 * 1440 frames; phones follow the earlier mobile frames (1447:46889 / 46984 /
 * 47328 / 47127) in the final look. Each tab has its own address (no query
 * strings — Fas, Nov 20); switching tabs swaps the address in place, so a
 * playing episode keeps playing.
 */

const MEDIA_HREF = "/blogs/media";

function Breadcrumb({ title }: { title: string }) {
  const link =
    "text-[#68615b] underline decoration-1 underline-offset-[3px] transition-colors hover:text-black";
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] font-light leading-none lg:gap-x-[8.6px] lg:text-[12.9px]"
    >
      <Link href={MEDIA_HREF} data-cursor="hover" className={link}>
        Words + Media
      </Link>
      <span aria-hidden className="text-[#78746d]">/</span>
      <Link href={MEDIA_HREF} data-cursor="hover" className={link}>
        Media
      </Link>
      <span aria-hidden className="text-[#78746d]">/</span>
      <span aria-current="page" className="text-[#151514]">
        {title}
      </span>
    </nav>
  );
}

const TAGLINE =
  "max-w-[340px] text-[14px] font-light leading-[1.3] tracking-[-0.3px] md:max-w-[560px] md:text-[16px] lg:max-w-[min(755px,90%)] lg:text-[18px] lg:tracking-[-0.54px]";

/**
 * Figma 1816:53028 (Dec 1): one image (texture + wordmark, Studio "Hero
 * image") with the tagline as text under the wordmark. No "Featured" (Fas,
 * Nov 30: "Can we remove featured?").
 * Desktop: the 1355 × 581 frame; the tagline sits at Figma's y 418 (71.97 %).
 * Phones / tablets: the image covers a box 358 : 393 (the Figma mobile
 * wordmark width, 63 % of the box) up to 581 px tall, so it's always scaled
 * by height: the middle of the banner shows, the wordmark (centred, 24.6 % of
 * the banner's width) stays whole, and its bottom edge stays at 68.96 % of
 * the box height; the tagline goes 16 px under it.
 * No image in Studio: a dark-orange band with the title as text.
 */
function Hero({ data }: { data: PodcastData }) {
  if (!data.heroImage) {
    return (
      <section className="relative bg-[#a8431a] lg:-mx-[10.5px] lg:aspect-[1355/581]">
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center text-white lg:absolute lg:inset-0 lg:px-0 lg:py-0">
          <h1 className="text-[40px] font-light leading-none tracking-[-1px] lg:text-[64px]">{data.title}</h1>
          {data.tagline ? <p className={`mt-4 lg:mt-[23px] ${TAGLINE}`}>{data.tagline}</p> : null}
        </div>
      </section>
    );
  }
  return (
    <section className="relative isolate aspect-[358/393] max-h-[581px] overflow-hidden bg-[#a8431a] md:aspect-[770/440] lg:-mx-[10.5px] lg:aspect-[1355/581] lg:max-h-none">
      <Image
        src={data.heroImage}
        alt=""
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 1355px"
        className="-z-10 object-cover"
      />
      {/* The wordmark is in the image. */}
      <h1 className="sr-only">{data.title}</h1>
      {data.tagline ? (
        <p
          className={`absolute inset-x-0 top-[calc(68.96%+16px)] mx-auto px-6 text-center text-white md:top-[71.97%] lg:px-0 ${TAGLINE}`}
        >
          {data.tagline}
        </p>
      ) : null}
    </section>
  );
}

function Tabs({
  tab,
  data,
  showAbout,
  onSelect,
}: {
  tab: PodcastTab;
  data: PodcastData;
  showAbout: boolean;
  onSelect: (t: PodcastTab, e: MouseEvent<HTMLAnchorElement>) => void;
}) {
  // Fas, Nov 30: "About, episodes and then articles… Let's just say about."
  const items: { id: PodcastTab; label: string }[] = [
    ...(showAbout ? [{ id: "about" as const, label: "About" }] : []),
    { id: "episodes", label: `Episodes (${data.episodes.length})` },
    { id: "articles", label: `Articles (${data.articles.length})` },
  ];
  return (
    <nav
      aria-label="Design Again Podcast"
      className={`mt-6 flex border-b border-[#c9c8bf] md:justify-start md:gap-[30px] lg:mt-5 ${
        items.length === 3 ? "justify-between" : "gap-8"
      }`}
    >
      {items.map((item) => {
        const active = item.id === tab;
        return (
          <a
            key={item.id}
            href={PODCAST_TAB_PATHS[item.id]}
            onClick={(e) => onSelect(item.id, e)}
            aria-current={active ? "page" : undefined}
            data-cursor="hover"
            // no-contextual: Reckless's contextual alternates draw "(6)" as a
            // circled ⑥.
            className={`-mb-px border-b-2 pb-3 text-[15px] font-light leading-none transition-colors [font-variant-ligatures:no-contextual] md:text-[18px] lg:pb-[13px] ${
              active
                ? "border-[#41191b] text-[#1e1e1d]"
                : "border-transparent text-[#635f5b] hover:text-[#1e1e1d]"
            }`}
          >
            {item.label}
          </a>
        );
      })}
    </nav>
  );
}

/** "All episodes" / "All articles" + the search box (Figma 1626:22219). */
function SectionHead({
  title,
  search,
}: {
  title: string;
  search?: { value: string; onChange: (v: string) => void; placeholder: string };
}) {
  return (
    <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-6 lg:mt-5 lg:pt-[8.6px]">
      <h2 className="text-[30px] font-normal leading-tight text-[#1e1e1d] lg:text-[27.9px] lg:leading-normal">
        {title}
      </h2>
      {search ? (
        <input
          type="search"
          value={search.value}
          onChange={(e) => search.onChange(e.target.value)}
          placeholder={search.placeholder}
          aria-label={search.placeholder}
          // 16 px on phones: iOS zooms into smaller inputs on focus.
          className="h-11 w-full rounded-[4.3px] border border-[#c5c2b9] bg-[#f6f5ef] px-[13px] text-[16px] font-light text-[#1e1e1d] outline-none placeholder:text-[#757575] focus:border-[#41191b] md:max-w-[268px] lg:h-[39px] lg:text-[15px]"
        />
      ) : null}
    </div>
  );
}

const normalize = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");

/** Figma 1447:46452 / 47127 — no articles yet. */
function ArticlesEmpty({
  data,
  onListen,
}: {
  data: PodcastData;
  onListen: (() => void) | null;
}) {
  const { title, body, followLabel, followUrl } = data.articlesEmpty;
  return (
    <div className="flex flex-col items-center px-2 pb-12 pt-14 text-center lg:pb-[70px] lg:pt-[73px]">
      <span className="flex size-[60px] items-center justify-center rounded-full border border-[#1c1c1c] lg:size-14">
        <svg viewBox="0 0 16 16" aria-hidden className="size-4" fill="none" stroke="#1c1c1c" strokeWidth="1.2">
          <path d="M4 1.5h5.5L12.5 4.5v10h-8.5z" />
          <path d="M9.5 1.5v3h3M6 8h4.5M6 10.5h4.5M6 13h2.5" />
        </svg>
      </span>
      <h3 className="mt-6 text-[28px] font-normal leading-tight text-[#1c1c1c] lg:mt-[30px]">{title}</h3>
      <p className="mt-3 max-w-[440px] text-[15px] font-light leading-[1.5] text-[#3a3936]">{body}</p>
      {followUrl || onListen ? (
        <div className="mt-6 flex flex-col items-center gap-4 sm:flex-row sm:gap-5">
          {followUrl ? (
            <a
              href={followUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="hover"
              className="inline-flex h-[49px] items-center rounded-full bg-black px-[23px] text-[17px] text-white transition-opacity hover:opacity-85"
            >
              {followLabel}
            </a>
          ) : null}
          {onListen ? (
            <button
              type="button"
              onClick={onListen}
              data-cursor="hover"
              className="inline-flex h-[49px] items-center rounded-full border border-black px-[13px] text-[17px] text-black transition-colors hover:bg-black/5"
            >
              Listen to the podcast
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** Figma 1630:24830 — numbered rows; phones stack them (1447:47328). */
function ArticleList({ data, query }: { data: PodcastData; query: string }) {
  const q = normalize(query.trim());
  const rows = data.articles
    .map((a, i) => ({ a, n: String(i + 1).padStart(2, "0") }))
    .filter(({ a }) => !q || normalize(`${a.title} ${a.author} ${a.excerpt}`).includes(q));

  if (!rows.length) {
    return (
      <p className="py-16 text-center text-[16px] font-light text-[#635f5b]">
        No articles match “{query.trim()}”.
      </p>
    );
  }

  return (
    <ol className="mt-6 border-t border-[#8f8d86] lg:mt-[23.6px]">
      {rows.map(({ a, n }) => {
        const external = a.url ? /^https?:/i.test(a.url) : false;
        const linkProps = external ? { target: "_blank", rel: "noopener noreferrer" } : {};
        const meta = [a.author, formatArticleDate(a.date)].filter(Boolean).join(" · ");
        return (
          <li
            key={a.key}
            className="flex flex-col gap-4 border-b border-[#c9c8bf] py-6 md:gap-3 md:pl-[7px] lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:pb-[44px] lg:pr-5 lg:pt-[26px]"
          >
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:gap-5">
              <div className="flex items-center">
                <span className="w-[29px] shrink-0 text-[13.3px] leading-none text-[#1e1e1d]">{n}</span>
                <div className="relative aspect-[95/71] w-[95px] shrink-0 overflow-hidden bg-[#cfc9bc]">
                  {a.thumbnail ? (
                    <Image src={a.thumbnail} alt="" fill sizes="96px" className="object-cover" />
                  ) : null}
                </div>
              </div>
              <div className="min-w-0 lg:max-w-[607px]">
                {a.url ? (
                  <a
                    href={a.url}
                    {...linkProps}
                    data-cursor="hover"
                    className="text-[20px] italic leading-tight text-[#1c1c1c] underline decoration-1 underline-offset-[3px] transition-colors hover:text-accent"
                  >
                    {a.title}
                  </a>
                ) : (
                  <p className="text-[20px] italic leading-tight text-[#1c1c1c]">{a.title}</p>
                )}
                {a.excerpt ? (
                  <p className="mt-2 text-[15px] font-light leading-[1.5] text-[#3a3936] lg:mt-[9px]">{a.excerpt}</p>
                ) : null}
                {meta ? (
                  <p className="mt-2 text-[14px] font-light leading-none text-[#4a4a48] lg:mt-[10px]">{meta}</p>
                ) : null}
              </div>
            </div>
            {a.url ? (
              <a
                href={a.url}
                {...linkProps}
                data-cursor="hover"
                className="self-end border-b border-[#41191b] text-[14px] leading-[1.3] text-[#4a4a48] transition-colors hover:text-black lg:self-center"
              >
                Read article
              </a>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

/** Wallpaper behind the sponsor logos band (Studio image; else plain). */
function patternStyle(src: string | undefined): CSSProperties | undefined {
  return src ? { backgroundImage: `url("${src}")` } : undefined;
}
const PATTERN_BG =
  "bg-[#f8f0ee] bg-no-repeat bg-[length:1300px_auto] bg-[position:-200px_-80px] lg:bg-[length:2617px_auto] lg:bg-[position:-389px_-141px]";

const BAND_TEXT =
  "text-[16px] font-light capitalize leading-[1.35] tracking-[1px] md:text-[18px] md:tracking-[1.65px]";

/** "Hosted by" (Figma 27.9 px, like "All episodes"). */
const SECTION_TITLE = "text-[30px] font-normal leading-tight text-[#1e1e1d] lg:text-[27.9px] lg:leading-normal";

const OUTLINE_PILL =
  "inline-flex h-11 shrink-0 items-center justify-center rounded-full border border-[#bf613c] px-5 text-[13px] uppercase leading-none text-[#bf613c] transition-colors hover:bg-[#bf613c]/10 md:h-[49.4px] md:min-w-[147.7px] md:px-[26.8px] md:text-[17.2px]";

/** "Fas Lebbie, Ph.D." → "Fas Lebbie" for "About Fas Lebbie" (Figma). */
const plainName = (name: string) => name.split(",")[0]!.trim();

/**
 * One host (Figma 1924:45122 / 1924:45251): the cut-out portrait on the
 * orange plate (409 × 316 at 1440), name + role right-aligned under it; with
 * "More info" open, "About <name>", the bio and Focus / Background / Connect
 * (each empty Studio field hides its column).
 */
function HostCard({ host, open, lower }: { host: PodcastHost; open: boolean; lower: boolean }) {
  type Column = { label: string; value: ReactNode };
  const columns = ([
    host.focus ? { label: "Focus", value: <>{host.focus}</> } : null,
    host.background ? { label: "Background", value: <>{host.background}</> } : null,
    host.connect.length
      ? {
          label: "Connect",
          value: (
            <>
              {host.connect.map((l, i) => (
                <Fragment key={l.key}>
                  {i ? " · " : ""}
                  {l.url ? (
                    <a
                      href={l.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-cursor="hover"
                      className="underline-offset-2 transition-colors hover:text-black hover:underline"
                    >
                      {l.label}
                    </a>
                  ) : (
                    l.label
                  )}
                </Fragment>
              ))}
            </>
          ),
        }
      : null,
  ] as (Column | null)[]).filter((c): c is Column => c !== null);

  return (
    <article className={`flex min-w-0 flex-col ${lower ? "lg:pt-[144.5px]" : ""}`}>
      <div className="w-full lg:w-[66.1%]">
        <div className="relative aspect-[409/316] w-full overflow-hidden bg-[#bf613c]">
          {host.photo ? (
            <Image
              src={host.photo}
              alt={host.name}
              fill
              sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 410px"
              className="object-contain object-bottom"
            />
          ) : null}
        </div>
        <div className="mt-3 flex flex-col items-end text-right text-[#1f1c06] md:mt-[18px]">
          <h3 className="text-[18px] font-normal leading-tight md:text-[20px] md:tracking-[0.2px]">{host.name}</h3>
          {host.role ? (
            <p className="mt-1 text-[13px] font-light leading-tight md:mt-[3px] md:text-[14px]">{host.role}</p>
          ) : null}
        </div>
      </div>
      {open && hostHasMore(host) ? (
        <div className="mt-6 border-t border-[#cec5aa] pt-5 lg:mt-[60px] lg:max-w-[495px]">
          <h4 className="text-[18px] font-light leading-[1.5] tracking-[0.2px] text-[#1b1b1b] md:text-[20px]">
            About {plainName(host.name)}
          </h4>
          {host.bio ? (
            <p className="mt-3 text-[15px] font-light leading-[1.5] tracking-[0.16px] text-[#625f59] md:mt-[18px] md:text-[16px]">
              {host.bio}
            </p>
          ) : null}
          {columns.length ? (
            <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-4 md:mt-[18px] md:gap-x-[42px]">
              {columns.map((c) => (
                <div key={c.label} className="flex flex-col gap-1.5 md:gap-[13px]">
                  <dt className="text-[15px] font-light leading-none tracking-[0.17px] text-[#1e1e1d] md:text-[16.7px]">
                    {c.label}
                  </dt>
                  <dd className="text-[12.5px] font-light leading-[1.3] tracking-[0.13px] text-[#675f59]">{c.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

/**
 * About tab — Israel's final design (Dec 2): desktop 1924:45122, More info
 * open 1924:45251, tablet 1883:27596. The red card (Studio image, or the
 * looping video over it) left of "About" + text; a rule; "Hosted by" = one
 * cream panel with both hosts (the second lower) and one More info / Less
 * info; a rule; "Become a sponsor" + Get in touch (opens Contact). Tablet and
 * phones: the text first, the card under it (tablet frame).
 * The sponsor logos band stays behind Studio "Show sponsors" (off).
 */
function AboutTab({ data }: { data: PodcastData }) {
  const { about, hosts, closing } = data;
  const showSponsors = data.showSponsors && data.sponsors.length > 0;
  const hasMedia = Boolean(about.image || about.video);
  const hasAboutBand = Boolean(about.paragraphs.length || hasMedia);
  const [hostsOpen, setHostsOpen] = useState(false);
  const canExpand = hosts.some(hostHasMore);

  return (
    <div className="mt-6 lg:mt-[29px]">
      {hasAboutBand ? (
        <section
          className={`grid gap-8 border-b border-[#c9c8bf] pb-10 pt-4 md:gap-10 md:pb-12 md:pt-[60px] lg:items-center lg:gap-x-[81px] lg:px-[52px] lg:pb-[71px] lg:pt-[71px] ${
            hasMedia ? "lg:grid-cols-[569fr_580fr]" : "lg:max-w-[900px]"
          }`}
        >
          {hasMedia ? (
            <div className="relative order-2 aspect-[569/402] w-full overflow-hidden bg-[#ad3a13] lg:order-1">
              {about.video ? (
                <video
                  src={about.video}
                  poster={about.image}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  aria-hidden
                  className="absolute inset-0 size-full object-cover"
                />
              ) : about.image ? (
                <Image src={about.image} alt="" fill sizes="(max-width: 1024px) 100vw, 569px" className="object-cover" />
              ) : null}
            </div>
          ) : null}
          <div className="order-1 lg:order-2">
            <h2 className="text-[34px] font-normal leading-tight text-[#1e1e1d] md:text-[42px] md:leading-normal">
              {about.title}
            </h2>
            <div className={`mt-3 flex flex-col gap-[1.35em] text-black md:mt-4 ${BAND_TEXT}`}>
              {about.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {hosts.length ? (
        <section className="pt-10 lg:pt-[53px]">
          <h2 className={SECTION_TITLE}>Hosted by</h2>
          <div className="relative mt-6 flex flex-col rounded-[10px] bg-[#f8f3db] px-[17px] pb-6 pt-5 md:px-6 md:pb-8 lg:mt-[23.6px] lg:px-[23px] lg:pb-[60px] lg:pt-[30px]">
            <p className="flex items-center gap-[5.5px] text-[16px] font-light leading-none tracking-[-0.4px] text-[#1f1c06] md:text-[19.1px]">
              <span aria-hidden className="size-3 shrink-0 rounded-full bg-[#b05f3f] md:size-4" />
              Hosts
            </p>
            <div className="mt-5 grid gap-10 sm:grid-cols-2 sm:gap-x-6 lg:gap-x-[48px]">
              {hosts.map((h, i) => (
                <HostCard key={h.key} host={h} open={hostsOpen} lower={i % 2 === 1} />
              ))}
            </div>
            {canExpand ? (
              <button
                type="button"
                onClick={() => setHostsOpen((o) => !o)}
                aria-expanded={hostsOpen}
                data-cursor="hover"
                className={`${OUTLINE_PILL} max-lg:mt-8 max-lg:self-start lg:absolute lg:right-10 lg:top-[77px]`}
              >
                {hostsOpen ? "Less info" : "More info"}
              </button>
            ) : null}
          </div>
        </section>
      ) : null}

      {showSponsors ? (
        <section
          className={`relative mt-10 overflow-hidden px-4 py-12 text-center lg:mt-[45px] lg:px-10 lg:pb-[154px] lg:pt-[152px] ${PATTERN_BG}`}
          style={patternStyle(data.patternImage)}
        >
          <h2 className="text-[30px] font-normal leading-tight text-[#1c1c1c] lg:text-[42px] lg:leading-normal">
            {data.sponsorsHeading}
          </h2>
          <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-6 lg:mt-[75px] lg:gap-x-[47px]">
            {data.sponsors.map((s) => {
              const logo = s.logo ? (
                // eslint-disable-next-line @next/next/no-img-element -- sponsor logos (SVG or PNG)
                <img src={s.logo} alt={s.name} className="h-[56px] w-auto max-w-[150px] object-contain lg:h-[103px] lg:max-w-[280px]" />
              ) : (
                <span className="text-[20px]">{s.name}</span>
              );
              return (
                <li key={s.key}>
                  {s.url ? (
                    <a href={s.url} target="_blank" rel="noopener noreferrer" data-cursor="hover">
                      {logo}
                    </a>
                  ) : (
                    logo
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section className="mt-10 border-t border-[#c9c8bf] lg:mt-[45px]">
        <div className="flex flex-col gap-6 pb-4 pt-10 sm:flex-row sm:items-center sm:justify-between sm:gap-8 md:pt-12 lg:px-[22px] lg:pb-[78px] lg:pt-[78px]">
          <div className="flex flex-col gap-3 sm:max-w-[580px] md:gap-4">
            <h2 className="text-[34px] font-normal leading-tight text-[#1e1e1d] md:text-[42px] md:leading-normal">
              {closing.heading}
            </h2>
            {closing.body ? <p className={`text-black ${BAND_TEXT}`}>{closing.body}</p> : null}
          </div>
          <button
            type="button"
            onClick={openContactDrawer}
            data-cursor="hover"
            className="inline-flex h-11 shrink-0 items-center justify-center self-start rounded-full bg-[#bf613c] px-5 text-[13px] uppercase leading-none text-white transition-opacity hover:opacity-90 sm:self-auto md:h-[49.4px] md:px-[13px] md:text-[17.2px]"
          >
            {closing.contactLabel}
          </button>
        </div>
      </section>
    </div>
  );
}

export default function PodcastBody({
  data,
  initialTab,
}: {
  data: PodcastData;
  initialTab: PodcastTab;
}) {
  useScrollTopOnMount();
  const showAbout = podcastHasAbout(data);
  const [tabState, setTabState] = useState<PodcastTab>(initialTab);
  const tab: PodcastTab = tabState === "about" && !showAbout ? "episodes" : tabState;

  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [infoOpen, setInfoOpen] = useState<ReadonlySet<string>>(() => new Set());
  const [episodeQuery, setEpisodeQuery] = useState("");
  const [articleQuery, setArticleQuery] = useState("");

  // Browser Back / Forward between the tab addresses.
  useEffect(() => {
    const onPop = () => {
      const t = podcastTabFromPath(window.location.pathname);
      if (t) setTabState(t);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const goTab = (t: PodcastTab) => {
    setTabState(t);
    const path = PODCAST_TAB_PATHS[t];
    if (window.location.pathname !== path) window.history.pushState(null, "", path);
  };

  const onSelectTab = (t: PodcastTab, e: MouseEvent<HTMLAnchorElement>) => {
    // Let Cmd / Ctrl / middle click open the tab's address in a new tab.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    goTab(t);
  };

  const filteredEpisodes = useMemo(() => {
    const q = normalize(episodeQuery.trim());
    if (!q) return data.episodes;
    return data.episodes.filter((e) =>
      normalize(`${e.title} ${e.guests.map((g) => g.name).join(" ")}`).includes(q),
    );
  }, [data.episodes, episodeQuery]);

  // The player dialog (Dec 4, Ade's 2039:67503). Closing it stops playback
  // and puts focus back on the button that opened it.
  const openerRef = useRef<HTMLElement | null>(null);
  const openPlayer = (key: string) => {
    if (!playingKey) openerRef.current = document.activeElement as HTMLElement | null;
    setPlayingKey(key);
  };
  const closePlayer = useCallback(() => {
    setPlayingKey(null);
    const opener = openerRef.current;
    openerRef.current = null;
    requestAnimationFrame(() => opener?.focus({ preventScroll: true }));
  }, []);
  const playingEpisode = playingKey ? data.episodes.find((e) => e.key === playingKey) : undefined;

  const toggleInfo = (key: string) =>
    setInfoOpen((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <main className="reckless-prose mx-auto w-full max-w-[1440px] px-4 pb-16 pt-[30px] text-[#1e1e1d] md:px-8 lg:px-[53px] lg:pb-[99px] lg:pt-[56px]">
      <Breadcrumb title={data.title} />
      <div className="mt-[19px] lg:mt-[46px]">
        <Hero data={data} />
      </div>
      <Tabs tab={tab} data={data} showAbout={showAbout} onSelect={onSelectTab} />

      {/* Episodes stays mounted (hidden) on the other tabs, so an episode
          that is playing keeps playing while you read Articles / About. */}
      <section aria-label="Episodes" hidden={tab !== "episodes"}>
        {data.episodes.length ? (
          <>
            <SectionHead
              title="All episodes"
              search={{ value: episodeQuery, onChange: setEpisodeQuery, placeholder: "Search episodes" }}
            />
            {filteredEpisodes.length ? (
              <EpisodeGrid
                episodes={filteredEpisodes}
                playingKey={playingKey}
                infoOpen={infoOpen}
                onPlay={openPlayer}
                onToggleInfo={toggleInfo}
              />
            ) : (
              <p className="py-16 text-center text-[16px] font-light text-[#635f5b]">
                No episodes match “{episodeQuery.trim()}”.
              </p>
            )}
          </>
        ) : (
          <>
            <SectionHead title="All episodes" />
            <p className="py-20 text-center text-[24px] font-normal leading-tight text-[#1c1c1c] lg:py-[110px] lg:text-[28px]">
              Episodes coming soon
            </p>
          </>
        )}
      </section>

      {tab === "articles" ? (
        <section aria-label="Articles">
          <SectionHead
            title="All articles"
            search={
              data.articles.length
                ? { value: articleQuery, onChange: setArticleQuery, placeholder: "Search articles" }
                : undefined
            }
          />
          {data.articles.length ? (
            <ArticleList data={data} query={articleQuery} />
          ) : (
            <ArticlesEmpty
              data={data}
              onListen={data.episodes.length ? () => goTab("episodes") : null}
            />
          )}
        </section>
      ) : tab === "about" ? (
        <AboutTab data={data} />
      ) : null}

      {playingEpisode ? (
        <PodcastPlayerDialog
          episode={playingEpisode}
          episodes={data.episodes}
          showTitle={data.title}
          heroImage={data.heroImage}
          tagline={data.tagline}
          onSelect={setPlayingKey}
          onClose={closePlayer}
        />
      ) : null}
    </main>
  );
}
