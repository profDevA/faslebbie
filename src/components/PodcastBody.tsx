"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import EpisodeGrid from "@/components/PodcastEpisodes";
import { openContactDrawer } from "@/lib/contactDrawer";
import {
  PODCAST_TAB_PATHS,
  formatArticleDate,
  latestPlayableEpisode,
  podcastHasAbout,
  podcastTabFromPath,
  type PodcastData,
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
  "max-w-[340px] text-[14px] font-light leading-[1.3] tracking-[-0.3px] lg:max-w-[min(755px,90%)] lg:text-[18px] lg:tracking-[-0.54px]";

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
    <section className="relative isolate aspect-[358/393] max-h-[581px] overflow-hidden bg-[#a8431a] lg:-mx-[10.5px] lg:aspect-[1355/581] lg:max-h-none">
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
          className={`absolute inset-x-0 top-[calc(68.96%+16px)] mx-auto px-6 text-center text-white lg:top-[71.97%] lg:px-0 ${TAGLINE}`}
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
      className={`mt-6 flex border-b border-[#c9c8bf] lg:mt-5 lg:justify-start lg:gap-[30px] ${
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
            className={`-mb-px border-b-2 pb-3 text-[15px] font-light leading-none transition-colors [font-variant-ligatures:no-contextual] lg:pb-[13px] lg:text-[18px] ${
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
    <div className="mt-6 flex flex-col gap-4 lg:mt-5 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:pt-[8.6px]">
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
          className="h-11 w-full rounded-[4.3px] border border-[#c5c2b9] bg-[#f6f5ef] px-[13px] text-[16px] font-light text-[#1e1e1d] outline-none placeholder:text-[#757575] focus:border-[#41191b] lg:h-[39px] lg:max-w-[268px] lg:text-[15px]"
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
            className="flex flex-col gap-4 border-b border-[#c9c8bf] py-6 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:pb-[44px] lg:pl-[7px] lg:pr-5 lg:pt-[26px]"
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-5">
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
                className="self-start border-b border-[#41191b] text-[14px] leading-[1.3] text-[#4a4a48] transition-colors hover:text-black lg:self-center"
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

/** Wallpaper behind the About + Sponsors bands (Studio image; else plain). */
function patternStyle(src: string | undefined): CSSProperties | undefined {
  return src ? { backgroundImage: `url("${src}")` } : undefined;
}
const PATTERN_BG =
  "bg-[#f8f0ee] bg-no-repeat bg-[length:1300px_auto] bg-[position:-200px_-80px] lg:bg-[length:2617px_auto] lg:bg-[position:-389px_-141px]";

const BAND_TEXT =
  "text-[16px] font-light capitalize leading-[1.35] tracking-[1px] lg:text-[18px] lg:tracking-[1.65px]";

/** Figma 1657:34420 — About band, hosts, sponsors (switch), closing band. */
function AboutTab({
  data,
  onPlayLatest,
}: {
  data: PodcastData;
  onPlayLatest: (() => void) | null;
}) {
  const { about, hosts, closing } = data;
  const showSponsors = data.showSponsors && data.sponsors.length > 0;
  const hasAboutBand = Boolean(about.paragraphs.length || about.image);

  return (
    <div className="mt-6 lg:mt-5">
      {hasAboutBand ? (
        <section className={`relative overflow-hidden ${PATTERN_BG}`} style={patternStyle(data.patternImage)}>
          <div
            className={`relative grid gap-8 px-4 py-10 lg:items-center lg:py-[151px] lg:pl-10 lg:pr-16 ${
              about.image ? "lg:grid-cols-[569fr_580fr] lg:gap-x-[81px]" : "lg:max-w-[900px]"
            }`}
          >
            {about.image ? (
              <div className="relative aspect-[569/402] w-full overflow-hidden">
                <Image src={about.image} alt="" fill sizes="(max-width: 1024px) 100vw, 569px" className="object-cover" />
              </div>
            ) : null}
            <div>
              <h2 className="text-[30px] font-normal leading-tight text-[#1e1e1d] lg:text-[42px] lg:leading-normal">
                {about.title}
              </h2>
              <div className={`mt-4 flex flex-col gap-[1.35em] text-black ${BAND_TEXT}`}>
                {about.paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {hosts.length ? (
        <section className="bg-[#ba4d16] px-4 py-12 lg:px-[55px] lg:py-[72px]">
          <h2 className="text-[30px] font-normal leading-tight text-[#fae5d6] lg:pl-[22px] lg:text-[42px] lg:tracking-[-0.3px]">
            Meet the hosts
          </h2>
          <div className="mt-8 grid gap-12 lg:mt-16 lg:grid-cols-2 lg:gap-x-16 lg:gap-y-16">
            {hosts.map((h) => (
              <article key={h.key} className="flex flex-col gap-6 lg:gap-[38px]">
                <div className="relative aspect-[580/388] w-full overflow-hidden bg-[#fae5d6]">
                  {h.photo ? (
                    // Figma: the cut-out portrait at 129 % of the box height,
                    // centred, top 7 % above the box (1657:34466).
                    // eslint-disable-next-line @next/next/no-img-element -- positioned portrait
                    <img
                      src={h.photo}
                      alt={h.name}
                      className="absolute left-1/2 top-[-7.4%] h-[129.1%] w-auto max-w-none -translate-x-1/2"
                    />
                  ) : null}
                </div>
                <div className="flex flex-col gap-3 text-white lg:gap-4">
                  {h.label ? (
                    <p className="text-[13px] font-light capitalize leading-[1.35] tracking-[1.2px] lg:text-[14px] lg:tracking-[1.65px]">
                      {h.label}
                    </p>
                  ) : null}
                  <div className="flex flex-col gap-1.5">
                    <h3 className="text-[26px] font-light leading-tight lg:text-[32px] lg:leading-normal">{h.name}</h3>
                    {h.role ? <p className={BAND_TEXT}>{h.role}</p> : null}
                  </div>
                  {h.bio ? <p className={`lg:max-w-[524px] ${BAND_TEXT}`}>{h.bio}</p> : null}
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {showSponsors ? (
        <section
          className={`relative overflow-hidden px-4 py-12 text-center lg:px-10 lg:pb-[154px] lg:pt-[152px] ${PATTERN_BG}`}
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

      <section className="flex flex-col gap-6 bg-[#2e1104] px-4 py-10 text-white lg:flex-row lg:items-center lg:justify-between lg:gap-10 lg:px-[94px] lg:py-[60px]">
        <div className="flex flex-col gap-3 lg:max-w-[831px] lg:gap-4">
          <h2 className="text-[26px] font-normal leading-tight lg:text-[42px] lg:leading-normal">{closing.heading}</h2>
          {closing.body ? <p className={BAND_TEXT}>{closing.body}</p> : null}
        </div>
        <div className="flex flex-wrap gap-[7px] lg:shrink-0">
          <button
            type="button"
            onClick={openContactDrawer}
            data-cursor="hover"
            className="inline-flex h-11 min-w-[139px] items-center justify-center rounded-full bg-[#aa3b0f] px-4 text-[13px] uppercase leading-none transition-opacity hover:opacity-90 lg:h-[36.5px] lg:text-[12.7px]"
          >
            {closing.contactLabel}
          </button>
          {onPlayLatest ? (
            <button
              type="button"
              onClick={onPlayLatest}
              data-cursor="hover"
              className="inline-flex h-11 items-center justify-center rounded-full border border-white px-5 text-[13px] uppercase leading-none transition-colors hover:bg-white/10 lg:h-[36.5px] lg:min-w-[167.6px] lg:text-[12.7px]"
            >
              {closing.playLabel}
            </button>
          ) : null}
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
  const scrollToKey = useRef<string | null>(null);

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

  const latest = useMemo(() => latestPlayableEpisode(data.episodes), [data.episodes]);

  // "Play latest episode" (About): Episodes tab, its player open, scrolled to.
  const playLatest = latest
    ? () => {
        setEpisodeQuery("");
        setPlayingKey(latest.key);
        scrollToKey.current = latest.key;
        goTab("episodes");
      }
    : null;

  useEffect(() => {
    const key = scrollToKey.current;
    if (!key || tab !== "episodes") return;
    scrollToKey.current = null;
    // The player (under the card's buttons) in the middle of the window.
    const target =
      document.getElementById(`episode-${key}-details`) ?? document.getElementById(`episode-${key}`);
    target?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [tab, playingKey]);

  const filteredEpisodes = useMemo(() => {
    const q = normalize(episodeQuery.trim());
    if (!q) return data.episodes;
    return data.episodes.filter((e) =>
      normalize(`${e.title} ${e.guests.map((g) => g.name).join(" ")}`).includes(q),
    );
  }, [data.episodes, episodeQuery]);

  const toggleInfo = (key: string) =>
    setInfoOpen((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <main className="reckless-prose mx-auto w-full max-w-[1440px] px-4 pb-16 pt-[30px] text-[#1e1e1d] lg:px-[53px] lg:pb-[99px] lg:pt-[56px]">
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
                onPlay={setPlayingKey}
                onClosePlayer={() => setPlayingKey(null)}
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
        <AboutTab data={data} onPlayLatest={playLatest} />
      ) : null}
    </main>
  );
}
