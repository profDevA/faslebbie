'use client'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react'
import PopupShell, {
  PopupDots,
  PopupPagerButton,
} from '@/components/PopupShell'
import type { BuildCaseStudyDetail, BuildProject } from '@/lib/build'
import { BUILD_VIEW_PATHS } from '@/lib/buildPaths'

function CheckIcon({ done }: { done: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      className="size-4 shrink-0"
      fill="none"
    >
      <rect x="1.5" y="1.5" width="13" height="13" stroke="black" />
      {done && (
        <path d="M4 8.2 6.6 10.8 12 5.2" stroke="black" strokeWidth="1.25" />
      )}
    </svg>
  )
}

// Type sizes — Fas, Nov 17 QA: "in the build section, when you go to each case
// study, the text is too small. It should match the blog… the pebble subtitle
// is too small, and the product text ["Product · 5 min read" kicker] is way too
// small" + "the subtitle and the titles can both be increased". Body = the blog
// body (Ade's BLOG Figma 19, line height 1.6 since Nov 19 — was 1.4; one
// paragraph line height site-wide), block titles 22, kicker 18, subtitle 20.
function ArticleBlock({
  title,
  children,
  italic,
}: {
  title: string
  children: string
  italic?: boolean
}) {
  return (
    <div className="flex flex-col gap-[15px] lg:gap-[18px]">
      <p className="font-grotesk text-[19px] font-bold leading-[1.15] text-black lg:text-[22px]">
        {title}
      </p>
      <p
        className={`font-grotesk text-[17px] font-light leading-[1.6] text-black lg:text-[19px] ${
          italic ? 'italic' : ''
        }`}
      >
        {children}
      </p>
    </div>
  )
}

// Studio "Live site link" (Fas, Dec 6 QA: Leoney "clickable… take them to
// leoneysupply.com"). The popup's last block, where Figma 2971:219110 has its
// "Live CTA" (title + red underlined link; that "View the Concept" link went
// with the concept overlay on Aug 26). Title = the other block titles, link =
// body size in the accent red like the Publications link line. New tab.
function LiveLinkBlock({ link }: { link: NonNullable<BuildProject['liveLink']> }) {
  return (
    <div className="flex flex-col gap-[15px] lg:gap-[18px]">
      <p className="font-grotesk text-[19px] font-bold leading-[1.15] text-black lg:text-[22px]">
        {link.title}
      </p>
      <a
        href={link.href}
        target="_blank"
        rel="noopener noreferrer"
        data-cursor="hover"
        className="w-fit break-all font-grotesk text-[17px] font-light leading-[1.6] text-accent underline decoration-from-font underline-offset-2 transition-opacity hover:opacity-80 lg:text-[19px]"
      >
        {link.label}
      </a>
    </div>
  )
}

// Titles come from Studio (Build page → "Popup section titles"). A section
// whose content is empty in Studio is left out with its title (Fas, Nov 20:
// "I'm removing the sections but the title is still stuck").
function CaseStudyArticle({
  detail,
  outputSrc,
  liveLink,
}: {
  detail: BuildCaseStudyDetail
  outputSrc?: string
  liveLink?: BuildProject['liveLink']
}) {
  const t = detail.titles
  const block = (title: string, body: string | undefined, italic?: boolean) =>
    body ? (
      <ArticleBlock title={title} italic={italic}>
        {body}
      </ArticleBlock>
    ) : null
  return (
    <div className="flex w-full flex-col gap-[27px] bg-close px-4 py-8 lg:px-0 lg:py-12">
      {detail.statusLabel ? (
        <p className="font-grotesk text-[16px] font-normal leading-[1.4] text-black lg:text-[18px]">
          {detail.statusLabel}
        </p>
      ) : null}
      {block(t.trigger, detail.trigger)}
      {block(t.observation, detail.observation)}
      {block(t.hypothesis, detail.hypothesis, true)}
      {block(t.value, detail.value)}
      {block(t.experiment, detail.experiment)}
      {block(t.status, detail.statusBody)}

      {detail.checklist.length ? (
        <div className="flex flex-col gap-[15px] lg:gap-[18px]">
          <p className="font-grotesk text-[19px] font-bold leading-[1.15] text-black lg:text-[22px]">
            {t.checklist}
          </p>
          <ul className="flex flex-col gap-3">
            {detail.checklist.map(item => (
              <li
                key={item.text}
                className="flex items-start gap-[5px] font-grotesk text-[17px] font-light leading-[1.6] text-black lg:text-[19px]"
              >
                {/* Icon box one text line tall (1.6em = the line height at
                    17 / 19 px), icon centred in it, so the box sits on the
                    centre of the first line, also when the item wraps (Fas's
                    doc, Nov 25: icon was 3.6 / 5.2 px high since the Nov 19
                    line height 1.6). */}
                <span className="flex h-[1.6em] shrink-0 items-center">
                  <CheckIcon done={item.done} />
                </span>
                <span>{item.text}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {block(t.whoFor, detail.whoFor)}

      {detail.howItWorks.length ? (
        <div className="flex flex-col gap-[15px] lg:gap-[18px]">
          <p className="font-grotesk text-[19px] font-bold leading-[1.15] text-black lg:text-[22px]">
            {t.howItWorks}
          </p>
          <ol className="list-decimal space-y-1 pl-6 font-grotesk text-[17px] font-light leading-[1.6] text-black lg:text-[19px]">
            {detail.howItWorks.map(step => (
              <li key={step} className="pl-1">
                {step}
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {outputSrc ? (
        <div className="flex flex-col gap-[27px]">
          <p className="font-grotesk text-[19px] font-bold leading-[1.15] text-black lg:text-[22px]">
            {t.outputVisuals}
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element -- Sanity CDN */}
          <img src={outputSrc} alt="" className="w-full h-auto" />
        </div>
      ) : null}

      {detail.insights.length ? (
        <div className="flex flex-col gap-[15px] lg:gap-[18px]">
          <p className="font-grotesk text-[19px] font-bold leading-[1.15] text-black lg:text-[22px]">
            {t.insights}
          </p>
          <ul className="list-disc space-y-1 pl-6 font-grotesk text-[17px] font-light leading-[1.6] text-black lg:text-[19px]">
            {detail.insights.map(line => (
              <li key={line} className="pl-1">
                {line}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {liveLink ? <LiveLinkBlock link={liveLink} /> : null}
    </div>
  )
}

/** "w / h" from a Sanity CDN URL (its `rect=` crop, else the `-{w}x{h}.` name). */
function sanityUrlAspect(url: string) {
  const m =
    url.match(/[?&]rect=\d+,\d+,(\d+),(\d+)/) ?? url.match(/-(\d+)x(\d+)\.\w+(?:\?|$)/)
  return m ? `${m[1]} / ${m[2]}` : undefined
}

function BuildProjectDetailBody({
  project,
  scrollRef,
}: {
  project: BuildProject
  /** Desktop right-column scroller — reset to the top on Previous / Next. */
  scrollRef: RefObject<HTMLDivElement | null>
}) {
  const cover = project.images?.[0]
  const secondary = project.images?.[1]
  // Studio "Popup image (left panel)" = Israel's full-bleed panel art (Nov 25,
  // Holistic → QUICK FIXES): covers the panel on desktop, shown whole below lg
  // ("Popup image size" doesn't apply). Empty = the card image, as before.
  const panelArt = project.popupImage
  // Phones (< 768): the panel takes the art's shape (549 × 684 → 360 × 449 at
  // 375) instead of 538 tall, so no colour bands above / below it (Xian,
  // Nov 25). Tablet keeps 538: at 768 the art's shape made the panel 713 × 888,
  // taller than the popup body. No size in the URL = 538 as before.
  const panelArtAspect = panelArt ? sanityUrlAspect(panelArt) : undefined
  // Studio "Popup image size" → Fill: the card image covers the whole panel
  // (Fas, Nov 23 call: "take this image and put it here… full size").
  const fill = Boolean(panelArt) || (project.panelImageFit === 'fill' && Boolean(cover))

  return (
    <>
      {/* Image panel — desktop + phone when both assets exist (Figma Leoney).
          Teal #133034 unless Studio "Popup image panel colour" is set (Fas,
          Nov 23: "it should reflect the case study"). Read from the same
          project as the image, so it switches with Previous / Next. */}
      <div
        style={
          project.panelColor || panelArtAspect
            ? ({
                backgroundColor: project.panelColor,
                '--panel-art-aspect': panelArtAspect,
              } as CSSProperties)
            : undefined
        }
        className={`order-2 flex h-[538px] shrink-0 flex-col items-center justify-center overflow-hidden bg-[#133034] px-6 pt-12 lg:order-1 lg:h-full lg:min-h-0 lg:px-10 lg:py-14${
          fill ? ' relative' : ''
        }${panelArtAspect ? ' max-md:h-auto max-md:aspect-(--panel-art-aspect)' : ''}`}
      >
        {fill ? (
          // Panel art (Xian, Nov 25): desktop crops like Israel's frames,
          // which hide the art's top 80 / 684 under the 80 px header — 80 %
          // keeps the top within ~10 px of Figma at 1440 × 900 and the logos
          // clear at 1920 × 1080. Below lg the whole art shows (no side crop):
          // on phones the panel has the art's shape, so it fills the panel; on
          // tablet the panel colour (or teal) is in the gaps.
          // eslint-disable-next-line @next/next/no-img-element -- Sanity CDN
          <img
            src={panelArt ?? cover}
            alt={project.title}
            className={`absolute inset-0 size-full ${
              panelArt
                ? 'max-lg:object-contain max-lg:object-center lg:object-cover lg:object-[50%_80%]'
                : 'object-cover object-center'
            }`}
          />
        ) : cover ? (
          secondary ? (
            <div className="flex w-full max-w-[520px] items-end justify-center gap-3 lg:max-w-[560px] lg:gap-5">
              {/* eslint-disable-next-line @next/next/no-img-element -- Sanity CDN */}
              <img
                src={cover}
                alt={project.title}
                className="h-[168px] w-auto max-w-[58%] object-contain object-bottom lg:h-[min(42vh,320px)] lg:max-w-none lg:flex-1"
              />
              {/* eslint-disable-next-line @next/next/no-img-element -- Sanity CDN */}
              <img
                src={secondary}
                alt=""
                className="h-[200px] w-auto max-w-[38%] object-contain object-bottom lg:h-[min(48vh,380px)] lg:max-w-none lg:w-[34%] lg:shrink-0"
              />
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- Sanity CDN
            <img
              src={cover}
              alt={project.title}
              className="shrink-0 object-contain max-lg:h-[440px] max-lg:w-full lg:h-auto lg:w-full lg:max-w-[440px]"
            />
          )
        ) : (
          <div
            style={{ backgroundColor: project.tint }}
            className="flex h-[231px] w-[80%] items-center justify-center lg:aspect-16/10 lg:h-auto lg:w-full lg:max-w-[440px]"
          >
            <span
              className={`text-[clamp(24px,3vw,40px)] font-semibold tracking-tight ${
                project.lightArt ? "text-black/25" : "text-white/90"
              }`}
            >
              {project.title}
            </span>
          </div>
        )}
      </div>

      {/* Hero then article. Mobile: title slide first (Figma 16:3649). Desktop: hero fills right pane, article scrolls below (2971:219110). */}
      <div
        ref={scrollRef}
        className="contents lg:order-2 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-y-auto"
      >
        <div className="order-1 flex shrink-0 flex-col items-center justify-center gap-[14px] bg-[#1a1a1a] px-[39px] py-12 text-center max-lg:h-[calc(100dvh-11rem)] lg:min-h-full lg:px-20 lg:py-14">
          <p className="font-grotesk text-[14px] font-light capitalize tracking-[-0.08px] text-[#e0e0d7] lg:text-[18px]">
            {project.kicker}
          </p>
          <h2 className="max-w-[330px] font-grotesk text-[36px] font-normal leading-[1.1] tracking-[-0.4px] text-[#e0e0d7] lg:text-[50px] lg:leading-[1.09] lg:tracking-[-0.55px]">
            {project.title}
          </h2>
          <p className="max-w-[300px] font-grotesk text-[16px] font-light leading-[1.35] tracking-[0.2px] text-[#e0e0d7] lg:max-w-[440px] lg:text-[20px] lg:leading-[1.3] lg:tracking-[-0.13px]">
            {project.subtitle}
          </p>
        </div>

        <div className="order-3 w-full shrink-0 bg-close px-4 pb-8 lg:px-12 lg:pb-16 xl:px-14">
          {project.caseStudyDetail ? (
            <CaseStudyArticle
              detail={project.caseStudyDetail}
              outputSrc={project.outputVisual}
              liveLink={project.liveLink}
            />
          ) : project.liveLink ? (
            <div className="w-full bg-close px-4 py-8 lg:px-0 lg:py-12">
              <LiveLinkBlock link={project.liveLink} />
            </div>
          ) : null}
        </div>
      </div>
    </>
  )
}

/** Build detail popup. Mobile: 16:3649 title → teal mockup → 16:3707 scroll. */
export default function BuildProjectModal({
  projects,
  openId,
  onNavigate,
  onClose,
}: {
  projects: BuildProject[]
  openId: string | null
  onNavigate: (id: string) => void
  onClose: () => void
}) {
  const [mounted, setMounted] = useState(false)
  const shellScrollRef = useRef<HTMLDivElement>(null)
  const rightScrollRef = useRef<HTMLDivElement>(null)
  useEffect(() => setMounted(true), [])

  const index = openId ? projects.findIndex(p => p.id === openId) : -1

  const go = useCallback(
    (dir: 1 | -1) => {
      if (index < 0) return
      const n = projects.length
      onNavigate(projects[(index + dir + n) % n].id)
    },
    [index, projects, onNavigate],
  )

  // Previous / Next opens the next project at the top (Fas, Nov 25 call: "the
  // next always starts at the bottom"). Phones scroll the shell body; desktop
  // scrolls the right column — same pair as MediaPopup.
  useEffect(() => {
    if (shellScrollRef.current) shellScrollRef.current.scrollTop = 0
    if (rightScrollRef.current) rightScrollRef.current.scrollTop = 0
  }, [openId])

  useEffect(() => {
    if (!openId) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openId, go])

  if (!mounted || index < 0) return null
  const project = projects[index]

  return (
    <PopupShell
      open={Boolean(openId)}
      onClose={onClose}
      label={project.title}
      crumbs={[{ label: 'Build', href: BUILD_VIEW_PATHS.img }, { label: project.title }]}
      bodyRef={shellScrollRef}
      bodyClassName="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-2 lg:overflow-hidden"
      footer={
        <div className="flex w-full max-w-[620px] items-center justify-between">
          <PopupPagerButton onClick={() => go(-1)}>
            {'< Previous'}
          </PopupPagerButton>
          <PopupDots
            count={projects.length}
            active={index}
            onSelect={i => onNavigate(projects[i].id)}
            labelFor={i => projects[i].title}
            className="flex"
          />
          <PopupPagerButton onClick={() => go(1)}>{'Next >'}</PopupPagerButton>
        </div>
      }
    >
      <BuildProjectDetailBody project={project} scrollRef={rightScrollRef} />
    </PopupShell>
  )
}
