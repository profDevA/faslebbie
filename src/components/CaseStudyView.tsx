'use client'

import Link from 'next/link'
import {
  Fragment,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from 'react'
import { createPortal } from 'react-dom'
import PagerBar from '@/components/PagerBar'
import { SliderControls } from '@/components/PagerDots'
import { PhonePairSlider } from '@/components/caseStudyView/PhonePairSlider'
import PopupShell, { PopupDots, PopupPagerButton } from '@/components/PopupShell'
import { CardSlider } from '@/components/caseStudyView/CardSlider'
import { DRAG_X, dragLeanStyle, useDragSlide } from '@/hooks/useDragSlide'
import { keepScrollbarSpace } from '@/lib/scrollbarSpace'
import { CaseStudyProse, withoutBlankProse } from '@/components/caseStudyView/Prose'
import {
  bandStyle,
  cursorInvertAttrs,
  featuredCaptionInset,
  flexSectionStyle,
  isLight,
  bandUsesLightText,
  sectionStyle,
} from '@/components/caseStudyView/bandAppearance'
import {
  accordionPanelUsesLightText,
  colorToCss,
  sanityColorIsLight,
} from '@/components/caseStudyView/colors'
import {
  CS_SAGE,
  CS_TEAL,
  CS_TILE,
} from '@/components/caseStudyView/constants'
import {
  CS_APPROACH_BAND_GUTTER,
  CS_WIDE_BAND_GUTTER,
  type CsTextAlign,
  csBandGutter,
  csBandTextAlign,
  csProseInner,
  csShell,
  csTitleTextAlign,
  CS_MOBILE_LEFT_DESKTOP_CENTER,
  pageBandMinHeightClass,
  pageScreenBandClass,
  pageScreenBandInnerClass,
} from '@/components/caseStudyView/layoutClasses'
import {
  CS_CAPTION_LG,
  CS_CAPTION_SM,
  CS_CE_CAPTION,
  CS_HERO_CAP_TITLE,
  CS_KICKER,
  CS_SUBHEAD_MOBILE,
  csExpandLabel,
  csCollapseLabel,
  csLoadMoreLabel,
  CS_M_BODY,
  CS_M_TITLE,
  CS_M_EXPAND_BTN,
  csBodyText,
  csHeroCap,
  csImpactTitle,
  csMetaSm,
  csMetaXs,
  csReflectionBody,
  csReflectionTitle,
  csSectionTitle,
  csUiText,
} from '@/components/caseStudyView/typography'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import type {
  AccordionEntry,
  Appearance,
  DeviceTab,
  GalleryImage,
  MediaItem,
  MotionRow,
  SanityColor,
  Section,
  StatItem,
  Study,
  StudyCard,
  HighlightCell,
  CoreExperienceScreen,
  VideoSizes,
} from '@/sanity/types'
import type { PortableTextBlock } from '@portabletext/types'
import {
  REFLECTION_DEFAULTS,
  OVERVIEW_BAND_BACKGROUND,
  CORE_EXPERIENCE_POPUP_DEFAULTS,
  CORE_EXPERIENCE_BAND_DESKTOP_DEFAULTS,
  CORE_EXPERIENCE_BAND_MOBILE_DEFAULTS,
  CORE_EXPERIENCE_BAND_MOBILE_GRID_DEFAULTS,
  CORE_EXPERIENCE_DESKTOP_GRID_BAND_GAPS,
  HIGHLIGHT_REEL_BAND_DEFAULTS,
  HIGHLIGHT_REEL_GRID_DEFAULTS,
  HIGHLIGHT_REEL_SINGLE_DEFAULTS,
  HIGHLIGHT_REEL_COMPOSITE_DEFAULTS,
  MOTION_FEATURED_BAND_DEFAULTS,
  MOTION_FEATURED_MOBILE_DEFAULTS,
  MOTION_FEATURED_MOBILE_CENSUS_DEFAULTS,
  MOTION_ROW_DEFAULTS,
  MOTION_STACKED_MOBILE,
  MOTION_MOBILE_FLOW_STACK,
  MOTION_RADIUS_SCALE,
  MOTION_PHONE_ROW_DEFAULTS,
  MOTION_CROSS_FUNCTIONAL_DEFAULTS,
  MOTION_SHOWCASE_BAND_DEFAULTS,
  DESKTOP_MOTION_SHOWCASE_DEFAULTS,
  SHOWCASE_ARTIFACT_DEFAULTS,
  STATS_BAND_DEFAULTS,
  CS_M_MEDIA_GAP,
  MOBILE_DENSE_GRID_CAP,
  OVERVIEW_MEDIA_DESKTOP_VIDEO_WIDTH_VW,
  OVERVIEW_MEDIA_DESKTOP_LANDSCAPE_VIDEO_WIDTH_VW,
  OVERVIEW_MEDIA_MOBILE_LANDSCAPE_VIDEO_WIDTH_PCT,
} from '@/lib/caseStudyDefaults'
import { caseStudyHref, type WorkListingView } from '@/lib/caseStudyNav'
import { mobileHeroLayout, sanityUrlImageSize } from '@/lib/mobileHeroLayout'
import {
  gapDefault,
  padDefaults,
  PAGE_PROSE_PAD,
  proseGroupPadStyle,
  sectionGapStyle,
  SECTION_GAP_CLASS,
  sectionHorizontalPadStyle,
  sectionInnerGapStyle,
  sectionPadStyle,
  overviewCopyPadStyle,
  overviewMediaPadStyle,
  overviewMediaMobilePhoneStyle,
  resolveSpacingPx,
} from '@/lib/appearanceSpacing'

/**
 * Sanity-driven case-study renderer. Iterates `project.sections` (a page
 * builder) and renders each block, honoring the shared `appearance` controls
 * (background / text colour, padding, alignment, width). Visual language
 * (labels, accordions, count-up stats, cover-flow slider, device tabs,
 * load-more grids, "Next up" band) is carried over from the previous
 * hard-coded template.
 */

// ── main component ────────────────────────────────────────────────────────────
export default function CaseStudyView({
  project: p,
  videoSizes = NO_VIDEO_SIZES,
  prev,
  next,
  pager,
  listingHref = '/work',
}: {
  project: Study
  /** Video URL → width × height, read on the server (QA X1, Nov 25). */
  videoSizes?: VideoSizes
  prev: StudyCard
  next: StudyCard
  /** Every study in order + the current one — dot pager in the bottom bar (Nov 20). */
  pager?: { hrefs: string[]; labels: string[]; active: number }
  /** Kept for callers; case-study links no longer carry the view (Nov 17). */
  listingView?: WorkListingView | null
  listingHref?: string
}) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null)
  const setScrollNode = useCallback((el: HTMLDivElement | null) => {
    scrollRef.current = el
    setScroller(el)
  }, [])

  useEffect(() => {
    scroller?.scrollTo({ top: 0 })
  }, [scroller, p.slug])

  // Scroll-reveal: tag each <section> once it enters view.
  useEffect(() => {
    const root = scroller
    if (!root) return
    const sections = Array.from(root.querySelectorAll(':scope > section'))
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      sections.forEach(s => s.classList.add('cs-active'))
      return
    }
    const pageInternal = window.matchMedia('(min-width: 1024px)').matches
    const useRoot = pageInternal
    const reveal = (s: Element) => s.classList.add('cs-active')
    const io = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            reveal(entry.target)
            io.unobserve(entry.target)
          }
        }
      },
      {
        threshold: 0,
        rootMargin: '0px 0px -10% 0px',
        root: useRoot ? root : null,
      },
    )
    sections.forEach(s => io.observe(s))

    const target: HTMLElement | Window = useRoot ? root : window
    const onScroll = () => {
      const vh = useRoot ? root.clientHeight : window.innerHeight
      const rootTop = useRoot ? root.getBoundingClientRect().top : 0
      for (const s of sections) {
        if (s.classList.contains('cs-active')) continue
        const top = s.getBoundingClientRect().top - rootTop
        if (top < vh * 0.9) reveal(s)
      }
    }
    target.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => {
      io.disconnect()
      target.removeEventListener('scroll', onScroll)
    }
  }, [p.slug, scroller])

  // Whitespace-only text blocks render nothing but still open their wrapper.
  const sections = useMemo(() => withoutBlankProse(p.sections ?? []), [p.sections])

  const bands = (
    <>
      {groupSections(sections).map(group =>
        group.length > 1 ? (
          <ProseGroupBlock
            key={group[0]._key}
            sections={group as (Of<'proseSection'> | Of<'bulletSection'>)[]}
          />
        ) : (
          <SectionBlock
            key={group[0]._key}
            section={group[0]}
            project={p}
            scrollContainer={scroller}
          />
        ),
      )}
    </>
  )

  return (
    <div className="cs-root cs-page min-h-screen bg-white reckless-prose text-black lg:flex lg:h-dvh lg:min-h-0 lg:flex-col lg:overflow-hidden">
      <div className="sticky top-0 z-50 shrink-0 border-b border-black/15 bg-white reckless-prose lg:static">
        {/* Desktop bar 80 with its 1px rule (79 + 1) and a black "Work", as in
            Figma (Final Cleanup Census `261:46316`, END DESIGN Coral `6:28540`;
            Fas's Nov 24 QA, CSQA Census #1, Dec 1). Was 64 + 1 and 55 % grey.
            Phones / tablet unchanged; the ✕ size stays (Xian, Nov 24). */}
        <div className="flex h-14 w-full shrink-0 items-center justify-between gap-4 px-5 sm:h-16 sm:px-8 lg:h-[79px] lg:px-12">
          <nav
            aria-label="Breadcrumb"
            className={`flex min-w-0 items-center gap-2 font-normal ${csUiText()}`}
          >
            <Link
              href={listingHref}
              data-cursor="hover"
              className="text-black/55 transition-colors hover:text-black lg:text-black"
            >
              Work
            </Link>
            <span aria-hidden className="text-black/35">
              /
            </span>
            <span aria-current="page" className="underline underline-offset-4">
              {p.name}
            </span>
          </nav>
          <Link
            href={listingHref}
            aria-label="Close"
            data-cursor="hover"
            // ✕ like the popups (Xian, Nov 24; was × at 24px). ✕ at 24 draws
            // ~2× the old ×'s ink (19 × 17 vs 10 × 9), so 13px keeps the same
            // look; the 24px line box keeps the old tap area.
            className="shrink-0 text-[13px] leading-[24px] text-black transition-opacity hover:opacity-60"
          >
            ✕
          </Link>
        </div>
      </div>

      {/* No bottom padding: the pager bar is sticky (in the flow), not fixed —
          padding for it left a 48px white strip under Reflection on phones
          (mobile QA R4, Nov 24). */}
      <div ref={setScrollNode} className="cs-page-bands">
        <VideoSizeContext.Provider value={videoSizes}>{bands}</VideoSizeContext.Provider>
      </div>

      <PagerBar
        prevHref={caseStudyHref(prev.slug)}
        nextHref={caseStudyHref(next.slug)}
        dots={pager}
      />
    </div>
  )
}

// ── per-section dispatch ──────────────────────────────────────────────────────
function SectionBlock({
  section,
  project,
  scrollContainer,
}: {
  section: Section
  project: Study
  scrollContainer?: HTMLDivElement | null
}) {
  switch (section._type) {
    case 'heroSection':
      return <HeroBlock section={section} project={project} />
    case 'overviewSection':
      return <OverviewBlock section={section} />
    case 'accordionSection':
      return <AccordionBlock section={section} />
    case 'proseSection':
      return <ProseBlock section={section} />
    case 'problemContextSection':
      return <ProblemContextBlock section={section} />
    case 'reflectionSection':
      return <ReflectionBlock section={section} />
    case 'coreExperience':
      return (
        <CoreExperienceBlock section={section} projectName={project.name} />
      )
    case 'mediaSection':
      return <MediaBlock section={section} />
    case 'desktopMotionShowcase':
      return <DesktopMotionShowcaseBlock section={section} />
    case 'interventionCarousel':
      return <InterventionCarouselBlock section={section} />
    case 'interventionGrid':
      return <InterventionGridBlock section={section} projectName={project.name} />
    case 'gallerySection':
      return <GalleryBlock section={section} />
    case 'showcaseGallery':
      return <ShowcaseBlock section={section} scrollContainer={scrollContainer} />
    case 'motionShowcase':
      return (
        <MotionShowcaseBlock
          section={section}
          projectSlug={project.slug}
          projectName={project.name}
        />
      )
    case 'highlightReel':
      return <HighlightReelBlock section={section} />
    case 'statsSection':
      return <StatsBlock section={section} scrollContainer={scrollContainer} />
    case 'bulletSection':
      return <BulletBlock section={section} />
    default:
      return null
  }
}

type Of<T extends Section['_type']> = Extract<Section, { _type: T }>

/**
 * Coalesce consecutive text bands that share the same background into a single
 * group. In the modal every section is forced to its own full-height screen
 * (`.cs-fullheight`), so separate bands land on separate screens. Figma shows
 * Figma shows "Problem Context" + "What I Brought" (600:12516) and "Reflections" +
 * "Next Steps" (600:14126) each together on one band. Problem Context / What I
 * Brought should be authored as `problemContextSection` in Sanity; legacy paired
 * `proseSection`s are still coalesced here until patched. Reflection / Next Steps
 * should use `reflectionSection`; legacy prose + bullet pairs still coalesce.
 *
 * `proseSection`s group on matching background (incl. none). A `bulletSection`
 * (Next Steps) joins a run only when it shares an *explicit* background with it
 * — scoping the merge to Coral's black Reflection band without pulling in other
 * studies' background-less Next Steps. A lone section is untouched.
 */
function groupSections(sections: Section[]): Section[][] {
  const groups: Section[][] = []
  const groupable = (t: Section['_type']) =>
    t === 'proseSection' || t === 'bulletSection'
  const bgOf = (s: Section) =>
    colorToCss((s as { appearance?: Appearance }).appearance?.backgroundColor)
  for (const s of sections) {
    const prev = groups[groups.length - 1]
    const prevSec = prev?.[prev.length - 1]
    const withBullet =
      s._type === 'bulletSection' || prevSec?._type === 'bulletSection'
    const bg = bgOf(s)
    const sameBand =
      !!prevSec &&
      groupable(s._type) &&
      groupable(prevSec._type) &&
      bg === bgOf(prevSec) &&
      (!withBullet || !!bg)
    if (sameBand) prev.push(s)
    else groups.push([s])
  }
  return groups
}

/** Renders a run of text bands as one full-height band (Figma ~46px gap). */
function ProseGroupBlock({
  sections,
}: {
  sections: (Of<'proseSection'> | Of<'bulletSection'>)[]
}) {
  const first = sections[0]
  const light = isLight(first.appearance)
  const align = (first.appearance?.contentAlignment ?? 'center') as CsTextAlign
  const width = first.appearance?.maxWidth ?? 'default'
  const body = csBodyText()
  const allProse = sections.every(s => s._type === 'proseSection')
  const pageProse = allProse
  const last = sections[sections.length - 1]
  const padStyle = proseGroupPadStyle(
    first.appearance,
    last.appearance,
    true,
    pageProse ? PAGE_PROSE_PAD : undefined,
  )
  const gapLevel = pageProse ? 'md' : 'lg'
  return (
    <section
      data-cs-m="text"
      className={`${csBandTextAlign(align)} ${pageScreenBandClass(pageProse)}`}
      style={{ ...bandStyle(first.appearance), ...padStyle }}
    >
      <div className={`${csShell()} ${pageScreenBandInnerClass()}`}>
        <div
          className={`flex flex-col ${SECTION_GAP_CLASS} max-lg:!gap-[60px] ${csProseInner( align, width)}`}
          style={sectionGapStyle(
            first.appearance,
            gapDefault(gapLevel, pageProse),
            pageProse,
          )}
        >
          {sections.map(s => (
            <div key={s._key}>
              {s.sectionTitle && (
                <h2
                  className={`mb-4 font-bold lg:mb-5 ${csSectionTitle()} ${light ? 'text-white' : ''} ${csTitleTextAlign(align)}`}
                >
                  {s.sectionTitle}
                </h2>
              )}
              {s._type === 'bulletSection' ? (
                // Figma 600:14134 renders Next Steps as centered flowing copy
                // (no disc markers) — each seeded step is its own line.
                <ul className={body}>
                  {(s.items ?? []).map((it, i) => (
                    <li key={i}>{it}</li>
                  ))}
                </ul>
              ) : (
                <CaseStudyProse value={s.body} className={body} />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/** Mobile hero focal point — QA Oct 2026 (Acme crop too low, etc.). */
const MOBILE_HERO_OBJECT_POSITION: Partial<Record<string, string>> = {
  'acme-lending': 'object-[center_22%]',
  'forever-a-surfer': 'object-top',
}

function HeroBlock({
  section: s,
  project: p,
}: {
  section: Of<'heroSection'>
  project: Study
}) {
  if (!s.image && !s.imageMobile) return null
  const title = s.headingOverride ?? p.name
  const mobileObjectPos =
    MOBILE_HERO_OBJECT_POSITION[p.slug] ?? 'object-top'
  const capSize = csHeroCap()
  // One line only: the From / To line under it is gone on every study
  // (Israel, Final Cleanup "XIAN" page, Nov 2 — reverses Fas 08/05).
  const caption = (
    <p className={capSize}>
      <strong className={CS_HERO_CAP_TITLE}>{title}</strong> · {s.caption ?? p.tagline}
    </p>
  )
  // Phone exports (393×720 / 393×807 frames) are shown whole, and from 768 the
  // landscape desktop hero (Census QA #5, Nov 25). Picked from the image's own
  // size since Nov 26, so a duplicated study needs no code (src/lib/mobileHeroLayout.ts).
  const { fullFrame, topCrop } = mobileHeroLayout(p.slug, s.imageMobile)
  // No site wash over the hero art: designers bake any gradient into the
  // desktop + mobile exports themselves (Israel, Dec 7 team call).
  const mobileArt = s.imageMobile?.trim() || s.image
  const mobileTagline = s.caption ?? p.tagline
  // Full-page mobile hero — Figma 3928:28893 / 4173:68708 (MV_Hero collage + overlay copy).
  return (
    <section data-cs-hero data-cs-media-natural className="relative">
      <div
        className={`relative overflow-hidden bg-[#171717] ${fullFrame ? 'md:hidden' : 'lg:hidden'}`}
      >
        {/* Mobile exports are the 393×807 Figma frame; its top 59px sits under the site nav. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- case-study art */}
        <img
          src={mobileArt}
          alt=""
          {...sanityUrlImageSize(mobileArt)}
          className={
            fullFrame
              ? `${topCrop ? 'mt-[-15.01%] ' : ''}block h-auto w-full`
              : `block h-auto max-h-[min(78vh,820px)] w-full object-cover ${mobileObjectPos}`
          }
        />
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-4 pb-[38px] pl-[21px] pr-5 text-white">
          <p className="text-[16px] font-bold leading-[1.2] tracking-normal">
            {title}
          </p>
          {mobileTagline ? (
            <p className="text-[14px] font-light leading-[20px]">
              {mobileTagline}
            </p>
          ) : null}
        </div>
      </div>
      <div className={`relative hidden bg-[#171717] ${fullFrame ? 'md:block' : 'lg:block'}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- case-study art */}
        <img
          src={s.image}
          alt={p.name}
          {...sanityUrlImageSize(s.image)}
          className="block h-auto w-full"
        />
        {/* Figma 261:46373 / 25:23624: caption at x 30 @1440, no padding
            (was left 30 + 10 padding = 40). bottom-8 = the lg rule in
            globals.css, also needed on iPad portrait (fullFrame heroes). */}
        <div className="cs-hero-caption absolute bottom-8 left-[2.08vw] text-white">
          {caption}
        </div>
      </div>
    </section>
  )
}

const NO_VIDEO_SIZES: VideoSizes = {}
/** Video URL → width × height from the file (server, `src/sanity/videoSize.ts`). */
const VideoSizeContext = createContext<VideoSizes>(NO_VIDEO_SIZES)

/** `object-position` part (computed: "50%", "0px"…) → offset inside `free` px. */
function objectPositionOffset(value: string | undefined, free: number) {
  if (value?.endsWith('%')) return (free * parseFloat(value)) / 100
  if (value?.endsWith('px')) return parseFloat(value)
  return free / 2
}

/** Case-study native video — autoplay muted loop, plays only while in view.
 *  A file with a sound track gets a sound button (below). */
function CsOverviewVideo({
  src,
  className,
  style,
  /** Thin square ring — off everywhere (it outlined rounded / transparent
   *  device exports as a rectangle; Xian Nov 4: "remove it everywhere"). */
  showFrame = false,
  poster,
  /** Always muted, no Sound button even if the file has a sound track —
   *  Project Highlights (Fas QA Dec 6: "highlights reel → no sound; full
   *  video → sound"). */
  noSound = false,
}: {
  src: string
  className?: string
  style?: CSSProperties
  showFrame?: boolean
  poster?: string
  noSound?: boolean
}) {
  const ref = useRef<HTMLVideoElement>(null)
  const size = useContext(VideoSizeContext)[src]
  /** The file has a sound track (read on the server with its size,
   *  `videoSize.ts`): Fas, Dec 1 — "whenever we upload video, the user should
   *  have the option" to mute / unmute. Automatic, no Studio switch; a video
   *  exported without sound gets no button. */
  const hasSound = !noSound && size?.[2] === true
  const [muted, setMuted] = useState(true)
  const [inView, setInView] = useState(false)
  const [armed, setArmed] = useState(false)
  /** The drawn picture's bottom-right corner, as right / bottom offsets in the
   *  wrapper — the button sits on the video, never on the bars around an
   *  `object-contain` video or on the band beside it. */
  const [corner, setCorner] = useState<{ right: number; bottom: number } | null>(null)
  useEffect(() => {
    const v = ref.current
    if (!v) return
    const io = new IntersectionObserver(
      ([e]) => setInView(!!e?.isIntersecting && (e.intersectionRatio ?? 0) > 0.05),
      { threshold: [0, 0.05, 0.2] },
    )
    io.observe(v)
    return () => io.disconnect()
  }, [src])
  useEffect(() => {
    if (inView) {
      setArmed(true)
      return
    }
    const t = window.setTimeout(() => setArmed(false), 800)
    return () => clearTimeout(t)
  }, [inView])
  useEffect(() => {
    const v = ref.current
    if (!v) return
    v.muted = muted
    if (inView && armed) {
      v.play().catch((e: unknown) => {
        // The browser refused sound without a tap (iPhone, back in view after
        // a scroll): play muted and show the button as muted.
        if (!v.muted && e instanceof DOMException && e.name === 'NotAllowedError') {
          setMuted(true)
        }
      })
    } else v.pause()
  }, [src, muted, inView, armed])
  useEffect(() => {
    const v = ref.current
    const box = v?.parentElement
    if (!hasSound || !size || !v || !box) return
    // Runs on the first observation too; the hidden phone / desktop twin
    // (0 × 0) waits until it shows.
    const place = () => {
      const vw = v.offsetWidth
      const vh = v.offsetHeight
      if (!vw || !vh) return
      let w = vw
      let h = vh
      let x = 0
      let y = 0
      const css = getComputedStyle(v)
      if (css.objectFit === 'contain' || css.objectFit === 'scale-down') {
        const ratio = size[0] / size[1]
        if (vw / vh > ratio) w = vh * ratio
        else h = vw / ratio
        const [px, py] = css.objectPosition.split(' ')
        x = objectPositionOffset(px, vw - w)
        y = objectPositionOffset(py, vh - h)
      }
      const right = Math.max(0, Math.round(box.clientWidth - (v.offsetLeft + x + w)))
      const bottom = Math.max(0, Math.round(box.clientHeight - (v.offsetTop + y + h)))
      setCorner(c => (c && c.right === right && c.bottom === bottom ? c : { right, bottom }))
    }
    const ro = new ResizeObserver(place)
    ro.observe(v)
    ro.observe(box)
    return () => ro.disconnect()
  }, [hasSound, size])
  const toggleSound = () => {
    const v = ref.current
    const next = !muted
    if (v) {
      // Inside the tap, where every browser allows sound.
      v.muted = next
      if (!next && inView && armed) {
        v.play().catch((e: unknown) => {
          if (e instanceof DOMException && e.name === 'NotAllowedError') {
            v.muted = true
            setMuted(true)
          }
        })
      }
    }
    setMuted(next)
  }
  return (
    <div
      className={`relative h-full w-full ${showFrame ? 'ring-1 ring-black/15' : ''}`}
      style={style}
    >
      {/* Nothing loads until the video is in view, and an empty <video> is
          150px tall, so bands grew while the visitor scrolled (QA X1, Nov 25:
          Coral KPE 877 → 1760). The file's own size reserves the box from the
          first paint; once loaded the video has that same shape, so it draws
          exactly as before. No `auto`: with it a poster of another shape set
          the box until the video arrived (OC Navigator laptop 274 → 294). */}
      <video
        ref={ref}
        src={armed ? src : undefined}
        poster={poster}
        loop
        muted={muted}
        playsInline
        preload="none"
        className={className}
        style={size ? { aspectRatio: `${size[0]} / ${size[1]}` } : undefined}
      />
      {/* Sound button (Fas, Dec 1; Xian: "a small 'Sound on / Sound off'
          button in the corner of the video"): starts muted — browsers only
          autoplay muted — one tap = sound. 12 px in from the picture's
          bottom-right corner on every width. The label names the action.
          Phones / tablets: 46 px tall tap area around the 30 px pill; the equal
          negative margin keeps the pill where it is (site rule, Nov 26).
          Pointer down stops here so a slider around the video doesn't take
          the tap as a drag. Hidden until placed (first paint, hidden twin). */}
      {hasSound ? (
        <button
          type="button"
          aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
          aria-pressed={!muted}
          data-cursor="hover"
          onPointerDown={e => e.stopPropagation()}
          onClick={e => {
            e.stopPropagation()
            toggleSound()
          }}
          className="absolute z-10 block transition-opacity hover:opacity-80 max-lg:-m-2 max-lg:p-2"
          style={
            corner
              ? { right: corner.right + 12, bottom: corner.bottom + 12 }
              : { right: 12, bottom: 12, visibility: 'hidden' }
          }
        >
          <span className="block whitespace-nowrap rounded-full bg-black/55 px-3 py-1.5 font-grotesk text-[12px] font-normal uppercase leading-[18px] tracking-wide text-white backdrop-blur-sm">
            {muted ? 'Sound on' : 'Sound off'}
          </span>
        </button>
      ) : null}
    </div>
  )
}

/** Memory Tubes overview side — Figma LW_PO.Jpg plate proportions (834×458 + 769×435). */
function OverviewStackedSideMedia({
  videoSrc,
  imageSrc,
  fillColumn,
}: {
  videoSrc: string
  imageSrc: string
  /** Desktop media column: fill band height with proportional rows. */
  fillColumn: boolean
}) {
  const gridClass = fillColumn
    ? 'grid h-full min-h-0 w-full flex-1 grid-rows-[458fr_435fr]'
    : 'grid w-full grid-rows-[auto_auto]'
  const topSlotClass = fillColumn
    ? 'relative min-h-0 overflow-hidden'
    : 'relative aspect-[834/458] w-full overflow-hidden'
  const bottomSlotClass = fillColumn
    ? 'relative min-h-0 overflow-hidden'
    : 'relative aspect-[769/435] w-full overflow-hidden'
  const mediaClass = 'absolute inset-0 h-full w-full object-cover object-center'
  return (
    <div className={gridClass}>
      <div className={topSlotClass}>
        <CsOverviewVideo src={videoSrc} className={mediaClass} />
      </div>
      <div className={bottomSlotClass}>
        {/* eslint-disable-next-line @next/next/no-img-element -- case-study art */}
        <img src={imageSrc} alt="" className={mediaClass} />
      </div>
    </div>
  )
}

/** Landscape footage in a white card (Studio "Video in a white card"; Final
 *  Cleanup Memory Tubes / Forever a Surfer, Figma 239:108827 / 239:118125):
 *  555 × 350 @1440, 7px white border outside, radius 14, shadow 0 7 10. Mobile
 *  239:110056 / 239:118873: 75.5vw wide, 3.75px border, radius 7.5. */
function OverviewVideoCard({ src }: { src: string }) {
  return (
    <div className="relative box-content aspect-[555/350] w-[75.5vw] overflow-hidden rounded-[7.5px] border-[3.75px] border-white shadow-[0_3.75px_5.35px_rgba(0,0,0,0.25)] lg:w-[min(38.54vw,calc(100%-14px))] lg:rounded-[14px] lg:border-[7px] lg:shadow-[0_7px_10px_rgba(0,0,0,0.25)]">
      <CsOverviewVideo
        src={src}
        showFrame={false}
        className="absolute inset-0 h-full w-full object-cover"
      />
    </div>
  )
}

/** Research & Design disciplines separated by middle dots, never commas — same
 *  on every study whatever the Studio text uses (Israel, Nov 2). */
/** Overview R&D and Duration / Team / More details, desktop: Figma Final
 *  Cleanup size 20 (Coral 245:50646, FDE 245:44063 "fit two lines"; Xiang,
 *  Nov 3). Line height 1.65 = the Overview body above it (was Figma's 22 px =
 *  1.1 — Fas, Nov 19 call: "congested"; Xian, Nov 20: "like others,
 *  consistency"). Mobile keeps the body tier (19 / 1.4, same as the body). */
const OVERVIEW_META_DESKTOP = 'lg:!text-[20px] lg:!leading-[1.65]'

/** Desktop: a discipline never breaks across lines — lines break only after a
 *  dot (Israel #2721, OC Navigator "Privacy / Compliance"). Mobile wraps freely:
 *  the longest item is wider than a 375 screen. */
function disciplineList(text: string) {
  const items = text.split(/\s*[,·]\s*/).filter(Boolean)
  return items.map((item, i) => (
    <Fragment key={i}>
      <span className="lg:whitespace-nowrap">
        {item}
        {i < items.length - 1 ? ' ·' : ''}
      </span>
      {i < items.length - 1 ? ' ' : null}
    </Fragment>
  ))
}

/** width / height of a video, read from its metadata only (no playback). */
function useVideoAspect(src?: string) {
  const [aspect, setAspect] = useState<number>()
  useEffect(() => {
    if (!src) return
    const v = document.createElement('video')
    const read = () => {
      if (v.videoWidth && v.videoHeight) setAspect(v.videoWidth / v.videoHeight)
    }
    v.preload = 'metadata'
    v.muted = true
    v.addEventListener('loadedmetadata', read)
    v.src = src
    return () => {
      v.removeEventListener('loadedmetadata', read)
      v.removeAttribute('src')
      v.load()
    }
  }, [src])
  return aspect
}

function OverviewBlock({ section: s }: { section: Of<'overviewSection'> }) {
  const light = bandUsesLightText(s.appearance)
  const textClass = light ? 'text-white' : 'text-black'
  const sideTextCss = colorToCss(s.appearance?.textColor)
  const cta = s.ctaLabel ?? 'Visit Site'
  const body = csBodyText(textClass)
  const metaXs = csMetaXs()
  const sideBg = colorToCss(s.sideImageBackgroundColor) ?? CS_TEAL
  const hasVideo = !!s.sideVideo
  /** Studio "Video in a white card" — video only, any side image stays hidden. */
  const videoCard = hasVideo && !!s.sideVideoCard
  /** Studio "Video fills the panel like the side image" — motion of the side
   *  art (Galderma): same size as the image, which becomes the poster. */
  const videoFill = hasVideo && !!s.sideVideoFill && !videoCard
  /** Both set → video over still (Memory Tubes overview only in practice). */
  const stackedSideMedia = hasVideo && !!s.sideImage && !videoCard && !videoFill
  // The server-read size decides phone vs landscape from the first paint; the
  // metadata read is only the fallback (it widened Acme's landscape video
  // 167 → 275 at 375 after load — QA X1, Nov 25).
  const knownSize = useContext(VideoSizeContext)[s.sideVideo ?? '']
  const metaAspect = useVideoAspect(
    hasVideo && !stackedSideMedia && !videoCard && !videoFill && !knownSize
      ? s.sideVideo
      : undefined,
  )
  const videoAspect = knownSize ? knownSize[0] / knownSize[1] : metaAspect
  const landscapeVideo = (videoAspect ?? 0) > 1
  const desktopVideoWidthVw = landscapeVideo
    ? OVERVIEW_MEDIA_DESKTOP_LANDSCAPE_VIDEO_WIDTH_VW
    : OVERVIEW_MEDIA_DESKTOP_VIDEO_WIDTH_VW
  const mediaFirst = s.mediaPosition === 'left'
  const copyOrder = mediaFirst ? 'lg:order-2' : 'lg:order-1'
  const mediaOrder = mediaFirst ? 'lg:order-1' : 'lg:order-2'
  const copyPad = overviewCopyPadStyle(s, true)
  const mediaPad = overviewMediaPadStyle(s, true)
  const mediaPadMobilePhone = overviewMediaMobilePhoneStyle(s)
  /** Desktop: row height follows the taller column (usually copy). Side art uses
   *  contain inside that column — full file visible, no inner scroll (Option C
   *  natural height only on Hero; Overview is contain-in-row). */
  const desktopMediaClass =
    'relative hidden min-h-0 w-full overflow-hidden lg:flex lg:h-full lg:max-h-full lg:items-center lg:justify-center'
  const desktopMediaSizeClass =
    'block max-h-full w-full object-contain object-center'
  const mobilePhone = hasVideo && !stackedSideMedia && !videoCard && !videoFill
  const mobileMediaSizeClass = 'block h-auto w-full'
  return (
    <section
      data-cs-stretch
      data-cs-flush
      data-cs-m="overview"
      className="grid grid-cols-1 overflow-hidden lg:grid-cols-2 lg:items-stretch"
      style={bandStyle(s.appearance, OVERVIEW_BAND_BACKGROUND)}
    >
      <div
        data-cs-flush-copy
        className={`flex min-h-0 flex-col ${SECTION_GAP_CLASS} ${copyOrder} justify-start max-lg:!gap-[68px] max-lg:!px-5 lg:min-h-full lg:justify-start lg:gap-16 ${textClass}`}
        style={{
          ...copyPad,
          ...sectionGapStyle(s.appearance, gapDefault('md', true), true),
          ...(sideTextCss ? { color: sideTextCss } : undefined),
        }}
      >
        <div className={'max-w-[min(680px,100%)] max-lg:max-w-none'}>
          {/* Desktop 20 / 22 — same title-under-body step as mobile 17 / 19. */}
          <h2 className={`font-bold ${csSectionTitle()} ${textClass}`}>
            {s.sectionTitle ?? 'Overview'}
          </h2>
          <CaseStudyProse value={s.body} className={`mt-4 lg:mt-[1em] ${body}`} />
          {s.ctaUrl && (
            // Mobile Figma uses "Visit SITE"; desktop stays sentence case.
            <a
              href={s.ctaUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="hover"
              className={`mt-6 inline-block text-[20px] font-normal capitalize underline underline-offset-4 transition-colors hover:text-accent max-lg:!text-[19px] max-lg:!leading-[1.4] ${textClass}`}
            >
              {cta}
            </a>
          )}
        </div>
        {/* Research & Design and Duration / Team (Israel, Final Cleanup "XIAN"
            Coral, Nov 2: "wraps naturally within its container… across all case
            studies"). Desktop: Figma's 647 @1440 box (Experian 239:20785 "fit two
            lines", Xiang Nov 3) — may run into the column's right padding; body
            unchanged. 732 = the 680 body cap × 647 / 601. */}
        <div
          className="flex max-w-[min(680px,100%)] flex-col gap-[42px] max-lg:max-w-none lg:mr-[calc(-1*var(--cs-ov-pr,0px))] lg:max-w-[min(44.93vw,732px)] lg:gap-8"
          style={{ '--cs-ov-pr': `${copyPad.paddingRight ?? 0}px` } as CSSProperties}
        >
          {(s.serviceCategoryLabel || s.serviceList) && (
            <div>
              <h3 className={`font-bold ${csSectionTitle()} ${textClass}`}>
                {s.serviceCategoryLabel ?? 'Research & Design'}
              </h3>
              {s.serviceList && (
                <p className={`mt-4 lg:mt-[1em] ${body} ${OVERVIEW_META_DESKTOP}`}>
                  {disciplineList(s.serviceList)}
                </p>
              )}
            </div>
          )}
          {/* A line break typed in Studio stays a new line (Duration / Team /
              More details text) — Fas, Nov 19 QA. */}
          <div className={`space-y-0 whitespace-pre-line ${body} ${OVERVIEW_META_DESKTOP}`}>
            {s.duration && (
              <p>
                <span className="font-bold">Duration</span>: {s.duration.trim()}
              </p>
            )}
            {s.team && (
              <p>
                <span className="font-bold">Team</span>: {s.team.trim()}
              </p>
            )}
            {/* Studio "More details" — any number of "Label: text" rows in the
                Duration / Team style (Company, Partners, Photographers…). Fas,
                Nov 19 call: credit the people he worked with, "add more… where
                it stays consistent"; Xian, Nov 20: flexible, not one field per kind. */}
            {s.details
              ?.filter(d => d.label?.trim() && d.value?.trim())
              .map(d => (
                <p key={d._key}>
                  <span className="font-bold">{d.label!.trim()}</span>: {d.value!.trim()}
                </p>
              ))}
          </div>
          {/* Figma 600:12515 — 36 Thin Italic 12px / +1px tracking. */}
          {s.confidentialityNote && (
            <p className={`mt-4 max-w-100 ${metaXs} ${light ? 'text-white/70' : 'text-black/70'}`}>
              {s.confidentialityNote}
            </p>
          )}
        </div>
      </div>
      {/* One media slot, or stacked video + still when both are authored. */}
      <div
        className={`relative w-full lg:hidden ${mediaOrder} ${videoCard ? 'flex justify-center' : ''}`}
        style={{
          backgroundColor: sideBg,
          ...(mobilePhone
            ? {
                paddingTop: mediaPadMobilePhone.paddingTop,
                paddingBottom: mediaPadMobilePhone.paddingBottom,
              }
            : undefined),
          // Figma mobile band 393 × 481 with the card centred (147 / 145).
          ...(videoCard ? { paddingTop: '37.2vw', paddingBottom: '37.2vw' } : undefined),
        }}
      >
        {videoCard ? (
          <OverviewVideoCard src={s.sideVideo!} />
        ) : videoFill ? (
          <CsOverviewVideo
            src={s.sideVideo!}
            poster={s.sideImage}
            className={mobileMediaSizeClass}
            showFrame={false}
          />
        ) : stackedSideMedia ? (
          <OverviewStackedSideMedia
            videoSrc={s.sideVideo!}
            imageSrc={s.sideImage!}
            fillColumn={false}
          />
        ) : hasVideo ? (
          <CsOverviewVideo
            src={s.sideVideo!}
            className={mobileMediaSizeClass}
            showFrame={false}
            style={{
              // Mobile QA round 2 R1, Nov 23: a landscape (laptop) video gets the Figma
              // laptop width, not the 167 phone width; a Studio mobile width still wins.
              width:
                landscapeVideo && s.mediaWidthMobile == null
                  ? `${OVERVIEW_MEDIA_MOBILE_LANDSCAPE_VIDEO_WIDTH_PCT}%`
                  : mediaPadMobilePhone.widthPx,
              marginLeft: 'auto',
              marginRight: 'auto',
            }}
          />
        ) : (
          s.sideImage && (
            // eslint-disable-next-line @next/next/no-img-element -- case-study art
            <img
              src={s.sideImage}
              alt=""
              className={mobileMediaSizeClass}
            />
          )
        )}
      </div>
      {(hasVideo || s.sideImage) && (
        <div
          className={`${
            stackedSideMedia
              ? 'relative hidden min-h-0 w-full overflow-hidden lg:flex lg:h-full lg:min-h-full lg:flex-col'
              : desktopMediaClass
          } ${mediaOrder}`}
          style={{
            backgroundColor: sideBg,
            ...mediaPad,
          }}
        >
          {videoCard ? (
            <OverviewVideoCard src={s.sideVideo!} />
          ) : videoFill ? (
            // Same box as the side image (contain in the column).
            <CsOverviewVideo
              src={s.sideVideo!}
              poster={s.sideImage}
              className="block h-full max-h-full w-full object-contain object-center"
              showFrame={false}
            />
          ) : stackedSideMedia ? (
            <OverviewStackedSideMedia
              videoSrc={s.sideVideo!}
              imageSrc={s.sideImage!}
              fillColumn
            />
          ) : hasVideo ? (
            // Figma phone width, not column width (Fas Oct 20: "reduce this scale"),
            // centred in the column; landscape screens get the Figma desktop
            // width (Saqib Nov 1). No frame: the exports are a bare phone with
            // transparent corners, so the square ring showed (Saqib Oct 26).
            <CsOverviewVideo
              src={s.sideVideo!}
              className={desktopMediaSizeClass}
              showFrame={false}
              style={{
                width: `min(100%, ${desktopVideoWidthVw}vw)`,
                height: 'auto',
              }}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- case-study art
            <img
              src={s.sideImage}
              alt=""
              className={desktopMediaSizeClass}
            />
          )}
        </div>
      )}
    </section>
  )
}

function AccordionBlock({ section: s }: { section: Of<'accordionSection'> }) {
  const light = bandUsesLightText(s.appearance)
  const sideTextCss = colorToCss(s.appearance?.textColor)
  const panelTextCss = colorToCss(s.accordionTextColor)
  const panelLight = panelTextCss
    ? sanityColorIsLight(s.accordionTextColor)
    : accordionPanelUsesLightText(s.accordionBackgroundColor)
  const panelTextClass = panelLight ? 'text-white' : 'text-black'
  const items = s.items ?? []
  if (s.variant === 'split') {
    return (
      <section
        data-cs-stretch
        
        style={sectionStyle(s.appearance, true, 'md', OVERVIEW_BAND_BACKGROUND)}
      >
        <div
          className={`mx-auto grid w-full grid-cols-1 gap-8 px-5 sm:px-8 lg:grid-cols-2 lg:gap-12 lg:grid-rows-[1fr] ${CS_APPROACH_BAND_GUTTER}`}
        >
        <div
          className={`order-2 flex flex-col justify-end lg:order-1 ${light ? 'text-white' : 'text-black'}`}
          style={sideTextCss ? { color: sideTextCss } : undefined}
        >
          {/* Desktop text 616 @1440 (Figma Final Cleanup Coral 245:50864) — wraps
              earlier, clear gap before the Design Process panel (Israel, Nov 2). */}
          <div className="w-full lg:max-w-[42.78vw]">
            <h2 className={`mb-4 ${csSectionTitle()}`}>
              {s.sideTitle ?? 'My Approach'}
            </h2>
            <CaseStudyProse value={s.sideBody} className={`lg:mt-3 ${csBodyText()}`} />
          </div>
        </div>
        {/* Panel padding from 1280: 60 sides / 41 top + bottom @1440 (Figma
            Final Cleanup Coral 25:23863 in 25:23862; Census 65 / 41). Was 2vw (29). */}
        <div
          className={`order-1 self-stretch px-[18px] py-[30px] lg:order-2 lg:p-[10vw_5vw] xl:px-[4.17vw] xl:py-[2.85vw] ${panelTextClass}`}
          style={{
            backgroundColor: colorToCss(s.accordionBackgroundColor),
            ...(panelTextCss ? { color: panelTextCss } : undefined),
          }}
        >
          {/* Figma "Design Process": Neue Haas 20px / 500 / lh 14.64px / capitalize / centered */}
          {s.sectionTitle && (
            <h2 className={`mb-5 text-center max-lg:mb-0 ${csSectionTitle()}`}>
              {s.sectionTitle}
            </h2>
          )}
          <div className="mt-4">
            <Accordion items={items} variant="process" />
          </div>
        </div>
        </div>
      </section>
    )
  }
  const pageInner = true
  return (
    <section style={sectionStyle(s.appearance, pageInner, 'md', CS_SAGE)}>
      <div className={csShell()}>
        <div className={`mx-auto ${pageInner ? 'max-w-[min(720px,100%)]' : 'max-w-120'}`}>
          {s.sectionTitle && (
            <Label center light={light}>
              {s.sectionTitle}
            </Label>
          )}
          {/* Coral Design Process: title → rows 16 mobile / 20 desktop. */}
          <div className="mt-4 lg:mt-5">
            {/* Same row size as the split Design Process (Coral). */}
            <Accordion items={items} variant="process" />
          </div>
        </div>
      </div>
    </section>
  )
}

function ProseBlock({ section: s }: { section: Of<'proseSection'> }) {
  const light = isLight(s.appearance)
  const align = (s.appearance?.contentAlignment ?? 'center') as CsTextAlign
  const width = s.appearance?.maxWidth ?? 'default'
  return (
    <section
      data-cs-m="text"
      className={csBandTextAlign(align)}
      style={{
        ...bandStyle(s.appearance),
        ...sectionPadStyle(s.appearance, padDefaults('md', true), true),
      }}
    >
      <div className={csShell()}>
        <div className={csProseInner( align, width)}>
          {s.sectionTitle && (
            <h2
              className={`mb-5 font-bold ${csSectionTitle()} ${light ? 'text-white' : ''} ${csTitleTextAlign(align)}`}
            >
              {s.sectionTitle}
            </h2>
          )}
          <CaseStudyProse value={s.body} className={`mt-5 ${csBodyText()}`} />
        </div>
      </div>
    </section>
  )
}

/** Figma 03 — Problem Context / What I Brought (600:12516): one centred band. */
function ProblemContextBlock({ section: s }: { section: Of<'problemContextSection'> }) {
  const light = isLight(s.appearance)
  const align = (s.appearance?.contentAlignment ?? 'center') as CsTextAlign
  const width = s.appearance?.maxWidth ?? 'default'
  const body = csBodyText()
  const titleClass = `font-bold ${csSectionTitle()} ${light ? 'text-white' : ''} ${csTitleTextAlign(align)}`
  const padStyle = sectionPadStyle(s.appearance, PAGE_PROSE_PAD, true)
  return (
    <section
      data-cs-m="text"
      className={`${csBandTextAlign(align)} ${pageBandMinHeightClass()}`}
      {...cursorInvertAttrs(light)}
      style={{ ...bandStyle(s.appearance), ...padStyle }}
    >
      <div className={`${csShell()} ${pageScreenBandInnerClass()}`}>
        {/* Figma 3719:64934 / 4551:31221 — 60px between blocks. */}
        <div
          className={`flex flex-col gap-[60px] ${csProseInner( align, width)}`}
        >
          <div>
            {s.problemHeading && (
              <h2 className={`mb-4 lg:mb-5 ${titleClass}`}>{s.problemHeading}</h2>
            )}
            <CaseStudyProse value={s.problemBody} className={body} />
          </div>
          <div>
            {s.broughtHeading && (
              <h2 className={`mb-4 lg:mb-5 ${titleClass}`}>{s.broughtHeading}</h2>
            )}
            <CaseStudyProse value={s.broughtBody} className={body} />
          </div>
          {s.supportingCopy?.length ? (
            <CaseStudyProse value={s.supportingCopy} className={body} />
          ) : null}
        </div>
      </div>
    </section>
  )
}

/** Next Steps items are joined into one paragraph, so each must end a
 *  sentence: `.` `!` `?` `…`, optionally followed by closing quotes /
 *  brackets. Anything else gets a full stop. */
function withSentenceEnd(text: string): string {
  return /[.!?…]["'”’)\]»]*$/.test(text) ? text : `${text}.`
}

/** Figma 2110:41713 — Reflection + Next Steps on one #171717 band. */
function ReflectionBlock({
  section: s,
}: {
  section: Of<'reflectionSection'>
}) {
  const align = (s.appearance?.contentAlignment ?? 'center') as CsTextAlign
  const width = s.appearance?.maxWidth ?? 'default'
  const body = csReflectionBody()
  // FAS CLOSING row 6 (Dec 4): titles + body follow the band's Studio text
  // colour (all 18 store #ffffff on #171717 = unchanged). Empty text colour:
  // light text on a dark band, black on a light one (was: titles always white).
  const light = isLight(s.appearance, true)
  const titleClass = `font-bold ${csReflectionTitle()} ${csTitleTextAlign(align)}`
  const steps = s.nextStepsItems ?? []
  const hasReflection = !!s.reflectionBody?.length
  if (!hasReflection && !steps.length) return null
  const padStyle = sectionPadStyle(
    s.appearance,
    {
      paddingTop: REFLECTION_DEFAULTS.paddingTop,
      paddingBottom: REFLECTION_DEFAULTS.paddingBottom,
    },
    true,
  )
  const column = csProseInner(align, width)
  return (
    <section
      data-cs-m="reflection"
      className={`${csBandTextAlign(align)} ${light ? 'text-white' : 'text-black'}`}
      {...cursorInvertAttrs(light)}
      style={{
        ...bandStyle(s.appearance, REFLECTION_DEFAULTS.backgroundColor, light),
        ...padStyle,
      }}
    >
      <div className={csShell()}>
        <div
          className={`flex flex-col ${SECTION_GAP_CLASS} max-lg:!gap-[60px] ${column} max-lg:max-w-none`}
          style={sectionGapStyle(
            s.appearance,
            REFLECTION_DEFAULTS.contentGap,
            true,
          )}
        >
          {hasReflection && (
            <div
              className="flex w-full flex-col max-lg:!gap-4"
              style={sectionInnerGapStyle(
                s.appearance,
                REFLECTION_DEFAULTS.contentGapInner,
                true,
              )}
            >
              {s.reflectionHeading && (
                <h2 className={titleClass}>{s.reflectionHeading}</h2>
              )}
              <CaseStudyProse
                value={s.reflectionBody}
                className={`${body} ${''}`}
              />
            </div>
          )}
          {steps.length > 0 && (
            <div
              className="flex w-full flex-col max-lg:!gap-4"
              style={sectionInnerGapStyle(
                s.appearance,
                REFLECTION_DEFAULTS.contentGapInner,
                true,
              )}
            >
              {s.nextStepsHeading && (
                <h2 className={titleClass}>{s.nextStepsHeading}</h2>
              )}
              {/* Next Steps = one paragraph, as in Figma's template (Israel's
                  Final QA, Nov 26: "Remove the extra text gaps in Reflection
                  and Next Steps"). Replaces the 20px gap between items from
                  mobile QA R5 (Nov 24). Studio keeps one item per step; an
                  item without an ending stop gets one (Forever, Nov 27). */}
              <p className={body}>
                {steps
                  .map((it) => it?.trim())
                  .filter((it): it is string => !!it)
                  .map(withSentenceEnd)
                  .join(' ')}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

// Core Experience Flow (Figma 2110:39499 mobile row / 2271:58148 desktop grid /
// Acme desktopGrid mobile stack 3928:7320).
// → PopupShell popup (3670:21768): intro + device tabs + Load More grid.
function coreExperienceCardBg(
  screen: CoreExperienceScreen,
  bandApp?: Appearance,
): string {
  return (
    colorToCss(screen.appearance?.tileBackgroundColor) ??
    colorToCss(bandApp?.tileBackgroundColor) ??
    CORE_EXPERIENCE_BAND_DESKTOP_DEFAULTS.cardBackground
  )
}

function coreExperienceImageBoxStyle(
  screen: CoreExperienceScreen,
  layout: 'mobileRow' | 'desktopGrid',
): CSSProperties {
  if (screen.imageWidth && screen.imageHeight) {
    return { aspectRatio: `${screen.imageWidth}/${screen.imageHeight}` }
  }
  const d =
    layout === 'desktopGrid'
      ? CORE_EXPERIENCE_BAND_DESKTOP_DEFAULTS
      : CORE_EXPERIENCE_BAND_MOBILE_DEFAULTS
  return { aspectRatio: `${d.imageAspectWidth}/${d.imageAspectHeight}` }
}

/** Band preview tile radius — Sanity previewAppearance.tileBorderRadius overrides layout defaults. */
function coreExperienceTileRadius(
  bandApp: Appearance | undefined,
  opts: {
    layout: 'mobileRow' | 'desktopGrid'
    bandMobileGrid: boolean
    stackTile: boolean
    desktopBandTile: boolean
  },
): number {
  if (
    typeof bandApp?.tileBorderRadius === 'number' &&
    bandApp.tileBorderRadius >= 0
  ) {
    return bandApp.tileBorderRadius
  }
  if (opts.bandMobileGrid) {
    return CORE_EXPERIENCE_BAND_MOBILE_GRID_DEFAULTS.tileBorderRadius
  }
  if (opts.stackTile) {
    return CORE_EXPERIENCE_BAND_DESKTOP_DEFAULTS.mobileStackBorderRadius
  }
  if (opts.desktopBandTile) {
    return CORE_EXPERIENCE_BAND_DESKTOP_DEFAULTS.cardBorderRadius
  }
  return CORE_EXPERIENCE_BAND_MOBILE_DEFAULTS.tileBorderRadius
}

/** Studio "Screen shadow" (mobile row, desktop widths): Figma FDX CE 6:4525,
 *  fitted to the screenshot pixels — ~16% darker at the bottom edge, ~10% at
 *  the sides, ~5% at the top; fades over ~17 px below, ~13 at the sides, ~8
 *  above (Israel, Nov 27). drop-shadow follows the PNG's rounded corners, so
 *  it needs transparent screens (an export with the band colour baked in gets
 *  a rectangle). */
const CE_SCREEN_SHADOW = 'lg:[filter:drop-shadow(0_3px_9px_rgba(0,0,0,0.21))]'
/** Studio "Large captions" (desktop grid, desktop widths): Figma OC Links
 *  6:44652 / OC Navigator 6:40085 — 16 px / 20 line, about two lines under each
 *  tablet, starting at the screen's left edge (Israel, Nov 27). */
const CE_LARGE_CAPTION =
  'lg:text-[16px] lg:leading-[1.25] lg:max-w-[78%] lg:justify-self-start'

function CoreExperienceScreenCard({
  screen,
  layout,
  tone,
  size,
  bandApp,
  bandStack = false,
  bandMobileGrid = false,
  screenShadow = false,
  largeCaptions = false,
  className,
}: {
  screen: CoreExperienceScreen
  layout: 'mobileRow' | 'desktopGrid'
  tone: 'onDark' | 'onLight'
  size: 'preview' | 'popup'
  bandApp?: Appearance
  /** Mobile vertical stack for desktopGrid bands (Figma 3928:7320). */
  bandStack?: boolean
  /** Mobile 2-col band grid (Figma 3928:29088 / 3928:44401). */
  bandMobileGrid?: boolean
  /** Studio "Screen shadow" — mobileRow desktop strip only. */
  screenShadow?: boolean
  /** Studio "Large captions" — desktopGrid desktop grid only. */
  largeCaptions?: boolean
  className?: string
}) {
  if (!screen.image) return null
  const desktop = layout === 'desktopGrid'
  const onDark = tone === 'onDark'
  const caption = onDark ? 'text-[#fafafa]' : 'text-black'
  const cardBg = coreExperienceCardBg(screen, bandApp)
  const bandPreview = size === 'preview'
  const desktopBandTile =
    bandPreview && desktop
  const stackTile = desktopBandTile && bandStack
  const bandCaptionClass = bandMobileGrid
    ? `text-left ${CS_CE_CAPTION} ${caption}`
    : desktop
      ? `text-left ${CS_CE_CAPTION} ${caption} ${
          bandStack ? 'mt-5' : largeCaptions ? CE_LARGE_CAPTION : ''
        }`
      : `mt-3 text-left ${CS_CE_CAPTION} lg:mt-4 ${caption}`

  if (bandPreview) {
    const desktopBand = desktop
    const mobileGridTile = bandMobileGrid
    const figureClass = mobileGridTile
      ? 'min-w-0 w-full'
      : stackTile
        ? 'mx-auto w-full max-w-[323px]'
        : desktopBand
          ? // Two subgrid rows (screen / caption) so captions in a row line up
            // when the screens differ in height (Israel #2721, OC Navigator).
            'grid min-w-0 grid-rows-subgrid row-span-2'
          : // Desktop: the phones share the band width (≈235 @1440, was 210)
            // and grow with the window, so they don't sit small in the middle
            // (Israel, Final Cleanup Coral, Nov 2: "Enlarge the five mobile screens").
            // Cap keeps a shorter row (fewer than 5 screens) from getting huge.
            'shrink-0 w-[140px] sm:w-[160px] lg:w-auto lg:min-w-0 lg:max-w-[20vw] lg:flex-1'
    const hasImageDims = Boolean(screen.imageWidth && screen.imageHeight)
    /** Full-frame uploads — no shared aspect box or object-cover crop. */
    const preserveFullFrame = mobileGridTile || stackTile || hasImageDims
    const studioRadius =
      typeof bandApp?.tileBorderRadius === 'number' &&
      bandApp.tileBorderRadius >= 0
        ? bandApp.tileBorderRadius
        : undefined
    const tileRadius =
      studioRadius !== undefined
        ? studioRadius
        : preserveFullFrame
          ? 0
          : coreExperienceTileRadius(bandApp, {
              layout,
              bandMobileGrid: mobileGridTile,
              stackTile,
              desktopBandTile,
            })
    const clipCorners = tileRadius > 0
    const tileRadiusStyle: CSSProperties | undefined = clipCorners
      ? { borderRadius: tileRadius }
      : undefined
    /** Full-frame PNGs include device chrome / shadow — wrapper drop-shadow reads as a mismatched box. */
    const tileShadowClass = `${
      preserveFullFrame ? '' : 'shadow-[0_2px_12px_rgba(0,0,0,0.22)]'
    } ${
      // Desktop phone strip only (the mobile 2-col grid is a separate tile).
      screenShadow && !desktop && !mobileGridTile
        ? `${CE_SCREEN_SHADOW}${preserveFullFrame ? '' : ' lg:shadow-none'}`
        : ''
    }`
    const tileBoxStyle: CSSProperties = {
      /** Pre-rounded PNGs with alpha — no wrapper fill (white tile bg reads as corner fringe). */
      backgroundColor: preserveFullFrame ? 'transparent' : cardBg,
      ...tileRadiusStyle,
      ...(preserveFullFrame
        ? undefined
        : coreExperienceImageBoxStyle(screen, layout)),
    }
    const captionMargin = mobileGridTile
      ? {
          marginTop:
            CORE_EXPERIENCE_BAND_MOBILE_GRID_DEFAULTS.mobileViewport.captionGap,
        }
      : desktopBandTile && !bandStack
        ? { marginTop: CORE_EXPERIENCE_DESKTOP_GRID_BAND_GAPS.captionGap }
        : undefined
    const figureStyle: CSSProperties | undefined = undefined
    const captionStyle: CSSProperties | undefined = captionMargin
    return (
      <figure
        className={className ? `${figureClass} ${className}` : figureClass}
        style={figureStyle}
      >
        <div
          className={`${clipCorners || !preserveFullFrame ? 'overflow-hidden' : ''} ${tileShadowClass} ${desktopBandTile && !stackTile ? 'self-start' : ''}`}
          style={tileBoxStyle}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- case-study art */}
          <img
            src={screen.image}
            alt={screen.label ?? screen.description ?? 'Product screen'}
            className={`w-full ${
              preserveFullFrame
                ? 'block h-auto'
                : 'h-full object-contain object-top'
            }`}
            style={preserveFullFrame && !clipCorners ? undefined : tileRadiusStyle}
          />
        </div>
        {(screen.label || screen.description) && (
          <figcaption
            className={`${bandCaptionClass} ${mobileGridTile ? 'break-words' : ''}`}
            style={captionStyle}
          >
            {screen.label && <span className="font-bold">{screen.label} </span>}
            {screen.description && (
              <span className={onDark ? 'font-normal opacity-95' : 'font-normal'}>
                {screen.description}
              </span>
            )}
          </figcaption>
        )}
      </figure>
    )
  }

  const popupCaptionClass = desktop
    ? `mt-3 text-left leading-[1.35] ${CS_CAPTION_LG} lg:mt-4 ${caption}`
    : `mt-3 text-left leading-[1.5] ${CS_CAPTION_SM} lg:mt-4 ${caption}`

  const previewW = desktop
    ? 'w-[220px] sm:w-[260px] lg:w-[300px]'
    : 'w-[140px] sm:w-[160px] lg:w-[210px]'
  const popupW = desktop
    ? 'w-[min(360px,78vw)] sm:w-[400px] lg:w-[480px]'
    : 'w-[min(200px,44vw)] sm:w-[240px] lg:w-[280px]'
  const width = size === 'popup' ? popupW : previewW
  return (
    <figure className={`shrink-0 ${width}`}>
      <div
        className="overflow-hidden rounded-xl shadow-[0_2px_12px_rgba(0,0,0,0.25)]"
        style={{
          backgroundColor: cardBg,
          ...coreExperienceImageBoxStyle(screen, layout),
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- case-study art */}
        <img
          src={screen.image}
          alt={screen.label ?? screen.description ?? 'Product screen'}
          className="h-full w-full object-cover object-top"
        />
      </div>
      {(screen.label || screen.description) && (
        <figcaption className={popupCaptionClass}>
          {screen.label && <span className="font-bold">{screen.label} </span>}
          {screen.description && (
            <span className={onDark ? 'font-normal opacity-95' : 'font-normal'}>
              {screen.description}
            </span>
          )}
        </figcaption>
      )}
    </figure>
  )
}

function chunkScreens<T>(items: T[], size: number): T[][] {
  const rows: T[][] = []
  for (let i = 0; i < items.length; i += size) {
    rows.push(items.slice(i, i + size))
  }
  return rows
}

function CoreExperienceBandPreview({
  screens,
  layout,
  previewAppearance,
  previewColumns,
  previewRowStagger,
  tone,
  screenShadow = false,
  largeCaptions = false,
}: {
  screens: CoreExperienceScreen[]
  layout: 'mobileRow' | 'desktopGrid'
  previewAppearance?: Appearance
  previewColumns?: number
  previewRowStagger?: number
  tone: 'onDark' | 'onLight'
  screenShadow?: boolean
  largeCaptions?: boolean
}) {
  const bandApp = previewAppearance
  const colGap = resolveSpacingPx(
    bandApp?.contentGap,
    { none: 0, sm: 16, md: 24, lg: 32, xl: 40 },
    layout === 'desktopGrid'
      ? CORE_EXPERIENCE_BAND_DESKTOP_DEFAULTS.columnGap
      : CORE_EXPERIENCE_BAND_MOBILE_DEFAULTS.columnGap,
  )
  const rowGap = resolveSpacingPx(
    bandApp?.contentGapInner,
    { none: 0, sm: 24, md: 32, lg: 40, xl: 48 },
    CORE_EXPERIENCE_BAND_DESKTOP_DEFAULTS.rowGap,
  )
  const horizontalPad = sectionHorizontalPadStyle(
    bandApp,
    { paddingLeft: 0, paddingRight: 0 },
    false,
  )
  const containerMax =
    typeof bandApp?.containerMaxWidth === 'number' && bandApp.containerMaxWidth >= 320
      ? bandApp.containerMaxWidth
      : undefined

  if (layout === 'desktopGrid') {
    const perRow = Math.min(
      Math.max(previewColumns ?? CORE_EXPERIENCE_BAND_DESKTOP_DEFAULTS.columns, 1),
      4,
    )
    const stagger =
      typeof previewRowStagger === 'number' && previewRowStagger >= 0
        ? previewRowStagger
        : CORE_EXPERIENCE_BAND_DESKTOP_DEFAULTS.rowStagger
    const rows = chunkScreens(screens, perRow)
    const mobileStack = screens.filter(sc => sc.image)
    const mobileStackGap = CORE_EXPERIENCE_BAND_DESKTOP_DEFAULTS.mobileStackGap

    return (
      <div
        className="w-full max-w-full overflow-x-hidden"
        style={{
          ...horizontalPad,
          ...(containerMax ? { maxWidth: containerMax, marginInline: 'auto' } : undefined),
        }}
      >
        {/* Mobile — same previewScreens stacked (Figma 3928:7320 / Census 3999:54903). */}
        <div
          className="flex w-full flex-col lg:hidden"
          style={{ gap: mobileStackGap }}
        >
          {mobileStack.map(sc => (
            <CoreExperienceScreenCard
              key={sc._key}
              screen={sc}
              layout={layout}
              tone={tone}
              size="preview"
              bandApp={bandApp}
              bandStack
            />
          ))}
        </div>

        {/* Desktop — 2-col staggered grid (Figma 2271:58148). */}
        <div className="hidden w-full flex-col lg:flex" style={{ gap: rowGap }}>
          {rows.map((row, rowIdx) => {
            const topRow = rowIdx % 2 === 0
            const rowWidth =
              stagger > 0 ? `calc(100% - ${stagger}px)` : '100%'
            return (
              <div
                key={rowIdx}
                className="grid min-w-0 max-w-full grid-rows-[auto_auto]"
                style={{
                  columnGap: colGap,
                  gridTemplateColumns: `repeat(${row.length}, minmax(0, 1fr))`,
                  width: rowWidth,
                  marginLeft: topRow ? 0 : stagger,
                }}
              >
                {row.map(sc => (
                  <CoreExperienceScreenCard
                    key={sc._key}
                    screen={sc}
                    layout={layout}
                    tone={tone}
                    size="preview"
                    bandApp={bandApp}
                    largeCaptions={largeCaptions}
                  />
                ))}
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  const mobileGrid = CORE_EXPERIENCE_BAND_MOBILE_GRID_DEFAULTS
  const mobileTight = mobileGrid.mobileViewport
  const mobileGridRows = chunkScreens(screens, mobileGrid.columns)

  return (
    <div
      className="w-full"
      style={{
        ...horizontalPad,
        ...(containerMax ? { maxWidth: containerMax, marginInline: 'auto' } : undefined),
      }}
    >
      {/* Mobile — 2-col @330px artboard; balanced gutter (Oct 2026 375px QA). */}
      <div
        className="mx-auto flex w-full min-w-0 max-w-full flex-col overflow-x-hidden lg:hidden"
        style={{
          maxWidth: mobileGrid.maxWidth,
          gap: mobileTight.rowGap,
        }}
      >
        {mobileGridRows.map((row, rowIdx) => (
          <div
            key={rowIdx}
            className="grid w-full min-w-0 grid-cols-2 items-start gap-y-0"
            style={{ columnGap: mobileTight.columnGap }}
          >
            {row.map(sc => (
              <CoreExperienceScreenCard
                key={sc._key}
                screen={sc}
                layout={layout}
                tone={tone}
                size="preview"
                bandApp={bandApp}
                bandMobileGrid
              />
            ))}
          </div>
        ))}
      </div>

      {/* Desktop — horizontal phone strip (Figma 2110:39499). Full shell
          width + justify-between so ultrawide viewports gain space between
          fixed-width tiles (Israel QA) — min gap stays colGap. */}
      <div className="hidden w-full lg:block">
        <div
          className="flex w-full items-start justify-between max-xl:justify-center"
          style={{ gap: colGap }}
        >
          {screens.map(sc => (
            <CoreExperienceScreenCard
              key={sc._key}
              screen={sc}
              layout={layout}
              tone={tone}
              size="preview"
              bandApp={bandApp}
              screenShadow={screenShadow}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function CoreExperienceLegacyBand({ section: s }: { section: Of<'coreExperience'> }) {
  const light = isLight(s.appearance)
  return (
    <section
      data-cs-stretch
      className={`flex flex-col justify-center ${SECTION_GAP_CLASS}`}
      style={flexSectionStyle(s.appearance, true, 'md')}
    >
      {(s.sectionTitle || s.body) && (
        <div className={`${csShell()} ${CS_MOBILE_LEFT_DESKTOP_CENTER} flex flex-col`}>
          {s.sectionTitle && <Label light={light}>{s.sectionTitle}</Label>}
          <CaseStudyProse
            value={s.body}
            className={`mx-auto mt-3 max-w-[70ch] max-lg:mx-0 max-lg:max-w-none ${csBodyText()}`}
          />
        </div>
      )}
      <div
        className={`${s.imageMobile ? undefined : 'overflow-x-auto sm:overflow-x-visible'} ${''}`}
      >
        <picture>
          {s.imageMobile && (
            <source media="(max-width: 640px)" srcSet={s.imageMobile} />
          )}
          <img
            src={s.image}
            alt={s.sectionTitle ?? 'Core experience screens'}
            className={`block h-auto ${
              s.imageMobile
                ? 'w-full'
                : 'w-208 max-w-none sm:w-full sm:max-w-full'
            }`}
          />
        </picture>
      </div>
    </section>
  )
}

/** Shared §04 Core Experience View More body — device tabs + Load More grid inside PopupShell. */
function DeviceTabsViewMorePopupBody({
  popupApp,
  popupHeadline,
  popupBody,
  popupTabs,
  popupInitial = 4,
  popupLoadMore = 'Load More',
  popupLoadLess = 'Load Less',
  tileShadow = false,
}: {
  popupApp?: Appearance
  popupHeadline?: string
  popupBody?: PortableTextBlock[]
  popupTabs: DeviceTab[]
  popupInitial?: number
  popupLoadMore?: string
  popupLoadLess?: string
  /** Drop shadow on the popup plates (AR Handbook only so far). */
  tileShadow?: boolean
}) {
  const popupAlign =
    popupApp?.contentAlignment ?? CORE_EXPERIENCE_POPUP_DEFAULTS.contentAlignment
  const popupBg = colorToCss(popupApp?.backgroundColor)
  const popupText = colorToCss(popupApp?.textColor)
  const popupTileBg =
    colorToCss(popupApp?.tileBackgroundColor) ??
    CORE_EXPERIENCE_POPUP_DEFAULTS.tileBackgroundColor
  const popupLight = isLight(popupApp, false)
  const popupPad = sectionPadStyle(
    popupApp,
    {
      paddingTop: CORE_EXPERIENCE_POPUP_DEFAULTS.paddingTop,
      paddingBottom: CORE_EXPERIENCE_POPUP_DEFAULTS.paddingBottom,
    },
    false,
  )
  const popupIntroGap = sectionInnerGapStyle(
    undefined,
    CORE_EXPERIENCE_POPUP_DEFAULTS.contentGapInner,
    false,
  )
  const popupSectionGap = sectionGapStyle(
    popupApp,
    CORE_EXPERIENCE_POPUP_DEFAULTS.contentGap,
    false,
  )
  const popupIntroMax =
    typeof popupApp?.introMaxWidth === 'number' && popupApp.introMaxWidth >= 200
      ? popupApp.introMaxWidth
      : CORE_EXPERIENCE_POPUP_DEFAULTS.introMaxWidth
  const popupContainerMax =
    typeof popupApp?.containerMaxWidth === 'number' &&
    popupApp.containerMaxWidth >= 320
      ? popupApp.containerMaxWidth
      : undefined
  const popupHorizontalPad = sectionHorizontalPadStyle(
    popupApp,
    {
      paddingLeft: CORE_EXPERIENCE_POPUP_DEFAULTS.paddingLeft,
      paddingRight: CORE_EXPERIENCE_POPUP_DEFAULTS.paddingRight,
    },
    false,
  )
  const popupGridColumnGap = resolveSpacingPx(
    popupApp?.contentGap,
    { none: 0, sm: 12, md: 16, lg: 24, xl: 32 },
    CORE_EXPERIENCE_POPUP_DEFAULTS.gridColumnGap,
  )
  const popupGridRowGap = resolveSpacingPx(
    popupApp?.contentGapInner,
    { none: 0, sm: 16, md: 24, lg: 32, xl: 40 },
    CORE_EXPERIENCE_POPUP_DEFAULTS.gridRowGap,
  )

  return (
    <div
      className={`min-h-full ${popupBg ? '' : 'bg-close'} ${popupLight ? 'text-white' : 'text-black'}`}
      style={{
        ...popupPad,
        ...(popupBg ? { backgroundColor: popupBg } : undefined),
        ...(popupText ? { color: popupText } : undefined),
      }}
    >
      <div
        className={`flex w-full flex-col ${SECTION_GAP_CLASS}`}
        style={{
          ...popupSectionGap,
          ...popupHorizontalPad,
          ...(popupContainerMax
            ? { maxWidth: popupContainerMax, marginInline: 'auto' }
            : undefined),
        }}
      >
        {/* No kicker in any popup (Coral CE popup, Figma 4556:39220; no ALL CAPS,
            Israel #2530). AR Handbook keeps its per-page title + body (Fas Sep 23). */}
        {(popupHeadline || popupBody?.length) ? (
          <div
            className={`hidden w-full flex-col lg:flex ${csBandTextAlign(popupAlign as CsTextAlign)} items-start`}
            style={{ ...popupIntroGap, maxWidth: popupIntroMax }}
          >
            {popupHeadline ? (
              <h2
                className={`${csSectionTitle()} w-full ${csBandTextAlign(popupAlign as CsTextAlign)}`}
              >
                {popupHeadline}
              </h2>
            ) : null}
            {popupBody?.length ? (
              <CaseStudyProse
                value={popupBody}
                className={`w-full ${csBodyText()} ${csBandTextAlign(popupAlign as CsTextAlign)}`}
              />
            ) : null}
          </div>
        ) : null}
        <DeviceGallery
          tabs={popupTabs.filter(t => (t.items?.length ?? 0) > 0)}
          initial={popupInitial}
          loadMore={popupLoadMore}
          loadLess={popupLoadLess}
          tileBg={popupTileBg}
          light={popupLight}
          gridSize="popup"
          gridColumnGap={popupGridColumnGap}
          gridRowGap={popupGridRowGap}
          tileShadow={tileShadow}
        />
      </div>
    </div>
  )
}

function CoreExperienceBlock({
  section: s,
  projectName,
}: {
  section: Of<'coreExperience'>
  projectName: string
}) {
  const [popupOpen, setPopupOpen] = useState(false)
  const light = bandUsesLightText(s.appearance)
  const layout = s.layoutVariant ?? 'mobileRow'
  const preview = (s.previewScreens ?? []).filter(sc => sc.image)
  const popupTabs = s.popupTabs ?? []
  const title = s.sectionTitle?.trim() || 'Core Experience Flow'
  const popupTitleExplicit = s.popupTitle?.trim()
  const popupHeadline =
    popupTitleExplicit || (s.popupBody?.length ? title : undefined)
  const popupShellLabel = popupHeadline ?? title
  const viewMore = csExpandLabel(s.viewMoreLabel)
  const popupInitial = s.popupItemsBeforeViewMore ?? 4
  const popupLoadMore = csLoadMoreLabel(s.popupLoadMoreLabel)
  const popupLoadLess = csCollapseLabel(s.popupLoadLessLabel)
  const popupApp = s.popupAppearance

  if (!preview.length) {
    if (!s.image) return null
    return <CoreExperienceLegacyBand section={s} />
  }

  const onDark = light ? 'text-white' : ''
  // View All only when Studio has popup tabs with images. The popup shows no
  // kicker / title / body on any breakpoint (Figma 4556:39220; Israel #2530,
  // Oct 19) — Studio popupTitle only feeds the dialog's accessible label.
  const hasPopup = popupTabs.some(t => (t.items?.length ?? 0) > 0)
  // Every layout (mobileRow, desktopGrid) uses the Studio band padding / gap,
  // i.e. Coral's 60 / 40 (Fas Oct 20: apply Coral spacing to all).
  const bandSectionStyle: CSSProperties = sectionStyle(s.appearance, true, 'md')

  return (
    <>
      <section
        data-cs-stretch
        data-cs-m="ce"
        data-ce-layout={layout === 'mobileRow' ? 'mobileRow' : undefined}
        className="flex flex-col items-center overflow-x-hidden"
        style={bandSectionStyle}
      >
        <div
          className={`${csShell(
            // mobileRow: the shell grows with the window past 1440 like the
            // phones do (1400 @1440 = 97.2vw).
            layout === 'mobileRow'
              ? 'lg:max-w-[max(min(1400px,calc(100%-2.5rem)),97.2vw)]'
              : '',
            { mobileSingleInset: layout === 'mobileRow' },
          )} flex w-full min-w-0 flex-col ${CS_MOBILE_LEFT_DESKTOP_CENTER} ${
            layout === 'mobileRow'
              ? 'gap-4 lg:gap-6 lg:gap-[var(--section-gap-desktop)]'
              : SECTION_GAP_CLASS
          } max-lg:!gap-[50px] lg:!gap-0`}
          style={sectionGapStyle(s.appearance, gapDefault('md', false), true)}
        >
          {/* Desktop title → screens and screens → View All: Figma Final
              Cleanup (Israel #2721 "give it a bit more space… and the View All
              also… apply it across"): screen grid 133 / 111 (OC Links
              559:36828), phone row 50 / 114 (Coral 245:50715) @1440; scales
              down, never below the old 40. Mobile keeps 50. */}
          <h2
            className={`w-full text-center ${csSectionTitle()} ${onDark} ${
              layout === 'desktopGrid'
                ? 'lg:mb-[clamp(40px,9.24vw,133px)]'
                : 'lg:mb-[clamp(40px,3.47vw,50px)]'
            }`}
          >
            {title}
          </h2>
          {s.body?.length ? (
            <CaseStudyProse
              value={s.body}
              className={`mx-auto max-w-[70ch] lg:mb-10 ${csBodyText(onDark)}`}
            />
          ) : null}
          <div className="w-full">
            <CoreExperienceBandPreview
              screens={preview}
              layout={layout}
              previewAppearance={s.previewAppearance}
              previewColumns={s.previewColumns}
              previewRowStagger={s.previewRowStagger}
              tone={light ? 'onDark' : 'onLight'}
              screenShadow={s.screenShadow === true}
              largeCaptions={s.largeCaptions === true}
            />
          </div>
          {hasPopup && (
            <div
              className={`flex w-full max-lg:justify-center lg:justify-center ${
                layout === 'desktopGrid'
                  ? 'lg:mt-[clamp(40px,7.71vw,111px)]'
                  : 'lg:mt-[clamp(40px,7.92vw,114px)]'
              }`}
            >
              <button
                type="button"
                data-cursor="hover"
                onClick={() => setPopupOpen(true)}
                className={`font-grotesk shrink-0 normal-case leading-none underline underline-offset-4 transition-opacity hover:opacity-80 ${csUiText()} xl:text-[1.46vw] ${CS_M_EXPAND_BTN} ${light ? 'text-white' : ''}`}
              >
                {viewMore}
              </button>
            </div>
          )}
        </div>
      </section>

      <PopupShell
        open={popupOpen}
        onClose={() => setPopupOpen(false)}
        label={popupShellLabel}
        crumbs={[
          { label: 'Work', href: '/work' },
          { label: projectName },
        ]}
        cardClassName="bg-white"
        bodyClassName="min-h-0 flex-1 overflow-y-auto overscroll-contain reckless-prose"
      >
        <DeviceTabsViewMorePopupBody
          popupApp={popupApp}
          popupTabs={popupTabs}
          popupInitial={popupInitial}
          popupLoadMore={popupLoadMore}
          popupLoadLess={popupLoadLess}
        />
      </PopupShell>
    </>
  )
}

/** Slider / Old vs New slide widths (QA X12, Nov 25 — bandwidth). */
const MOTION_SLIDE_WIDTHS = [900, 1800] as const

/** Slide URL at `width` (≤ 1800). PNGs go out as WebP, which keeps their alpha
 *  (transparent device corners): `auto=format` serves AVIF, which filled them
 *  black (`5ddd67c`), and the PNG that replaced it was ~7 MB a slide at 2400
 *  (Snapback's 14 slides = 96 MB). Other formats keep `auto=format`. */
function motionSlideSrc(url: string, width: number = MOTION_SLIDE_WIDTHS[1]) {
  if (!url.includes('cdn.sanity.io/images/') || /\.gif(?:\?|$)/i.test(url)) return url
  try {
    const u = new URL(url)
    const natural = sanityUrlImageSize(url).width
    u.searchParams.set('w', String(natural ? Math.min(width, natural) : width))
    if (/\.png(?:\?|$)/i.test(u.pathname)) {
      u.searchParams.delete('auto')
      u.searchParams.set('fm', 'webp')
    }
    return u.toString()
  } catch {
    return url
  }
}

/** `srcSet` for `motionSlideSrc` (900 / 1800, never above the upload's width). */
function motionSlideSrcSet(url: string) {
  if (!url.includes('cdn.sanity.io/images/') || /\.gif(?:\?|$)/i.test(url)) return undefined
  const natural = sanityUrlImageSize(url).width
  const widths = [
    ...new Set(MOTION_SLIDE_WIDTHS.map(w => (natural ? Math.min(w, natural) : w))),
  ]
  return widths.map(w => `${motionSlideSrc(url, w)} ${w}w`).join(', ')
}

/** §08 mockup wrapper — appearance.tileBorderRadius: 0 = square art (no device chrome). */
function desktopMotionMockupFrame(
  appearance: Appearance | undefined,
  wideMockup: boolean,
): { className: string; style?: CSSProperties } {
  const mockupShadow =
    'drop-shadow-[0_10px_16px_rgba(0,0,0,0.25)] max-lg:drop-shadow-[0_2px_4px_rgba(0,0,0,0.25)]'
  const explicitRadius =
    typeof appearance?.tileBorderRadius === 'number' &&
    appearance.tileBorderRadius >= 0
      ? appearance.tileBorderRadius
      : undefined

  if (wideMockup && explicitRadius === undefined) {
    return { className: '' }
  }
  if (explicitRadius === 0) {
    return wideMockup
      ? { className: '' }
      : { className: `overflow-hidden ${mockupShadow}` }
  }
  if (explicitRadius !== undefined) {
    return {
      className: `overflow-hidden bg-white ${mockupShadow} max-lg:border-[5px] max-lg:border-[#f3efe8]`,
      style: { borderRadius: explicitRadius },
    }
  }
  return {
    className:
      'overflow-hidden rounded-[20px] bg-white drop-shadow-[0_10px_16px_rgba(0,0,0,0.25)] max-lg:rounded-[6px] max-lg:border-[5px] max-lg:border-[#f3efe8] max-lg:drop-shadow-[0_2px_4px_rgba(0,0,0,0.25)]',
  }
}

// 08 — Desktop Motion Showcase (Figma 2110:40096 / Census 2229:30432): band colour
// from Sanity appearance, centred desktop mockup, title + body bottom-right.
// AR Handbook KPE bands 3/5/7 — slides[] carousel (Figma slider frames).
function DesktopMotionPosterCarousel({
  slides,
  fallbackAlt,
  mockupFrame,
  mockupMax,
  arrowClass,
  align = 'center',
  viewportClass = '',
  sizes,
  uniformFrame = false,
}: {
  slides: NonNullable<Of<'desktopMotionShowcase'>['slides']>
  fallbackAlt: string
  mockupFrame: { className: string; style?: CSSProperties }
  mockupMax?: number
  arrowClass: string
  align?: 'center' | 'start' | 'end'
  /** Extra classes on the clipping viewport (e.g. the inner radius of a plate). */
  viewportClass?: string
  /** `sizes` for the slide `srcSet` (default: the mockup width on desktop). */
  sizes?: string
  /** Every slide in the first slide's box (Israel's Final QA row 184, Nov 27). */
  uniformFrame?: boolean
}) {
  // A staggered-pair slide may be motion-only (Sakib, Nov 19: like the AR Handbook).
  const items = slides.filter(sl => sl.image || sl.video)
  const n = items.length
  // Israel's Final QA row 184 (Nov 27, Snapback Design Interventions): "all
  // the dimensions of each frame as you scroll should be consistent". Uploads
  // of one slider differ in width (Snapback 3720–4320 × 2480), so each slide
  // drew its own height. With `uniformFrame` every slide gets the first
  // slide's box. A slide fills it (Figma 6:92475 crops the photo to a fixed
  // 1008 × 629.5 frame) when that trims ≤ 3 % a side; a slide further off
  // shows whole inside it, so no text near an edge is cut (AR Handbook).
  const firstImage = items.find(sl => sl.image)?.image
  const frameSize = uniformFrame ? sanityUrlImageSize(firstImage) : {}
  const frameRatio =
    frameSize.width && frameSize.height ? frameSize.width / frameSize.height : 0
  const slideFit = (size: { width?: number; height?: number }) => {
    if (!frameRatio || !size.width || !size.height) return 'cover' as const
    const r = size.width / size.height
    const trim = r > frameRatio ? (1 - frameRatio / r) / 2 : (1 - r / frameRatio) / 2
    return trim <= 0.03 ? ('cover' as const) : ('contain' as const)
  }
  const [index, setIndex] = useState(0)
  const reduceMotion = usePrefersReducedMotion()
  const activeIndex = n > 0 ? Math.min(index, n - 1) : 0
  // QA X12 (Nov 25, bandwidth): the first slide loads with the page; the
  // slides next to the one showing load once the carousel is near the screen,
  // the rest when the visitor pages towards them (was every slide at once).
  // A slide that isn't loaded yet keeps its box (X11), so nothing jumps.
  const [wanted, setWanted] = useState<ReadonlySet<number>>(() => new Set([0]))
  const want = useCallback(
    (i: number) => {
      if (n < 1) return
      setWanted(prev => {
        const near = [i, (i + 1) % n, (i - 1 + n) % n]
        if (near.every(j => prev.has(j))) return prev
        return new Set([...prev, ...near])
      })
    },
    [n],
  )
  const [slideWidth, setSlideWidth] = useState(0)
  const viewportRef = useRef<HTMLDivElement>(null)
  const pagingLocked = useRef(false)
  const canPage = n > 1
  const transitionMs = DESKTOP_MOTION_SHOWCASE_DEFAULTS.slideTransitionMs
  const slideMotionMs = reduceMotion ? 0 : transitionMs
  const slideEase = DESKTOP_MOTION_SHOWCASE_DEFAULTS.slideTransitionEasing

  useLayoutEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const sync = () => setSlideWidth(el.clientWidth)
    sync()
    const ro = new ResizeObserver(sync)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Neighbours of the first slide once the carousel comes near the screen
  // (paging calls `want` itself, so the index is still 0 here).
  useEffect(() => {
    const el = viewportRef.current
    if (!el || n < 2) return
    const io = new IntersectionObserver(
      entries => {
        if (!entries.some(e => e.isIntersecting)) return
        io.disconnect()
        want(0)
      },
      { rootMargin: '400px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [n, want])

  const go = (dir: 1 | -1) => {
    if (!canPage || pagingLocked.current) return
    pagingLocked.current = true
    const next = (activeIndex + dir + n) % n
    setIndex(next)
    want(next)
    window.setTimeout(() => {
      pagingLocked.current = false
    }, slideMotionMs + 40)
  }
  // The first slider that dragged (QA X4, Dec 6: the reference feel); its
  // drag code is now the shared hook every slider uses.
  const { dragging, dragProps, dragClass } = useDragSlide({
    enabled: canPage,
    onPrev: () => go(-1),
    onNext: () => go(1),
  })
  const trackTransition =
    !dragging && !reduceMotion && slideWidth > 0
      ? `transform ${slideMotionMs}ms ${slideEase}`
      : 'none'

  if (!n) return null

  const alignClass =
    align === 'end' ? 'ml-auto' : align === 'start' ? 'mr-auto' : 'mx-auto'
  const slideSizes =
    sizes ??
    (mockupMax
      ? `(min-width: 1024px) ${mockupMax}px, 100vw`
      : '(min-width: 1024px) 61vw, 100vw')

  return (
    <div
      className={`${alignClass} w-full`}
      style={mockupMax ? { maxWidth: mockupMax } : undefined}
    >
      <div
        className={`w-full ${mockupFrame.className}`}
        style={mockupFrame.style}
      >
        <div
          ref={viewportRef}
          className={`w-full touch-pan-y overflow-hidden select-none ${viewportClass} ${dragClass}`}
          {...dragProps}
        >
          <div
            className="flex w-full will-change-transform"
            style={{
              transform: `translateX(calc(${-activeIndex * slideWidth}px + ${DRAG_X}))`,
              transition: trackTransition,
            }}
          >
            {items.map((sl, i) =>
              sl.image || sl.video ? (
                <div
                  key={sl._key ?? i}
                  className="w-full shrink-0"
                  aria-hidden={i !== activeIndex}
                >
                  {sl.video ? (
                    // Studio "Motion video" on a staggered-pair slide (Fas,
                    // Nov 16 evening: Galderma KPE). The image, if any, is the
                    // poster; motion-only slides have none (Sakib, Nov 19).
                    <CsOverviewVideo
                      src={sl.video}
                      poster={sl.image ? motionSlideSrc(sl.image) : undefined}
                      className="block h-auto w-full"
                    />
                  ) : sl.image ? (
                    (() => {
                      // QA X11: the upload's size (Sanity `-WxH`) reserves the
                      // box before the file arrives (Forever DI 819 → 1349).
                      const size = sanityUrlImageSize(sl.image)
                      if (frameRatio) {
                        // Row 184: the first slide's box for every slide.
                        return (
                          <div
                            className="w-full overflow-hidden"
                            style={{ aspectRatio: `${frameSize.width} / ${frameSize.height}` }}
                          >
                            {wanted.has(i) || i === activeIndex ? (
                              // eslint-disable-next-line @next/next/no-img-element -- case-study art
                              <img
                                src={motionSlideSrc(sl.image)}
                                srcSet={motionSlideSrcSet(sl.image)}
                                sizes={slideSizes}
                                {...size}
                                alt={sl.alt || fallbackAlt}
                                draggable={false}
                                className={`block h-full w-full max-w-full object-center ${
                                  slideFit(size) === 'cover' ? 'object-cover' : 'object-contain'
                                }`}
                              />
                            ) : null}
                          </div>
                        )
                      }
                      if (!wanted.has(i) && i !== activeIndex && size.width) {
                        return (
                          <div
                            className="w-full"
                            style={{ aspectRatio: `${size.width} / ${size.height}` }}
                          />
                        )
                      }
                      return (
                        // eslint-disable-next-line @next/next/no-img-element -- case-study art
                        <img
                          src={motionSlideSrc(sl.image)}
                          srcSet={motionSlideSrcSet(sl.image)}
                          sizes={slideSizes}
                          {...size}
                          alt={sl.alt || fallbackAlt}
                          draggable={false}
                          className="block h-auto w-full max-w-full object-center"
                        />
                      )
                    })()
                  ) : null}
                </div>
              ) : null,
            )}
          </div>
        </div>
      </div>
      {/* Shared slide control in its old place — under the screen at the
          right edge (Nov 20: one pager style site-wide, positions kept). */}
      {canPage && (
        <SliderControls
          className="ml-auto mt-4 lg:mt-5"
          tone={arrowClass.includes('text-white') ? 'light' : 'dark'}
          count={n}
          active={activeIndex}
          onPrev={() => go(-1)}
          onNext={() => go(1)}
          onSelect={i => {
            if (i === activeIndex || pagingLocked.current) return
            pagingLocked.current = true
            setIndex(i)
            want(i)
            window.setTimeout(() => {
              pagingLocked.current = false
            }, slideMotionMs + 40)
          }}
        />
      )}
    </div>
  )
}

function DesktopMotionStaggeredPair({
  section: s,
}: {
  section: Of<'desktopMotionShowcase'>
}) {
  if (s.pairSize === 'large') return <DesktopMotionLargePair section={s} />
  const lightText = bandUsesLightText(s.appearance)
  const copyClass = lightText ? 'text-white' : 'text-black'
  const mockupFrame = desktopMotionMockupFrame(s.appearance, true)
  const title = s.sectionTitle?.trim()
  const pairs = s.carousels ?? []
  return (
    // Used as the KPE band (OC Links, Circle) — Coral KPE geometry (Saqib
    // Oct 26): title gap 50 / 105, device sizes, captions, -72 / 105 between
    // items, band padding lg (96).
    <section
      className={`relative flex flex-col px-5 sm:px-8 ${CS_WIDE_BAND_GUTTER}`}
      style={sectionStyle(s.appearance, true, 'lg', undefined, lightText)}
    >
      {title ? (
        <h2 className={`mb-[50px] text-center lg:mb-[105px] ${csSectionTitle()} ${copyClass}`}>
          {title}
        </h2>
      ) : null}
      {/* Above 1440 the columns stop growing (Xian, Nov 25): capped at the
          1440 band's content width (1440 − 2 × 3.5vw gutter = 1339.2) and
          centred, so wider windows show the 1440 layout. */}
      <div className="mx-auto flex w-full flex-col xl:max-w-[1339.2px]">
        {pairs.map((carousel, i) => {
          const slides = (carousel.slides ?? []).filter(sl => sl.image || sl.video)
          const end = i % 2 === 1
          return (
            <KpeDeviceItem
              key={carousel._key ?? i}
              kind={kpeDeviceKind(slides[0]?.image)}
              align={end ? 'end' : 'start'}
              insetStart
              first={i === 0}
              caption={
                carousel.body?.length ? (
                  <CaseStudyProse
                    value={carousel.body}
                    className={`${csBodyText()} ${copyClass}`}
                  />
                ) : null
              }
            >
              <DesktopMotionPosterCarousel
                slides={slides}
                fallbackAlt={title || 'Key Product Experiences'}
                mockupFrame={mockupFrame}
                arrowClass={copyClass}
                align={end ? 'end' : 'start'}
                sizes="(min-width: 1024px) 40vw, 100vw"
              />
            </KpeDeviceItem>
          )
        })}
      </div>
    </section>
  )
}

/**
 * Staggered pair, "Large screens, wide stagger" (Studio `pairSize: large`) —
 * Galderma Key Product Experiences, Israel's Figma 1015:23688; Fas, Nov 16
 * evening: "bigger and spaced… it feels congested", like The AR Handbook.
 * Desktop @1440: screens 555 / 551 in a 6px frame outside the screen box, as
 * in Figma (was our #f3f3f3 plate; since Nov 19 Sakib's baked frame, plate
 * fill dropped — see `plate` below); left column
 * at x 82, right column from the centre (x 720) with its top 906 below the
 * left one; title → first screen 156; captions 29 / 44 under the screens,
 * screen-wide, lead in regular (Figma) instead of bold. Band padding stays
 * the system `lg`. Mobile = the Coral tablet stack (KpeDeviceItem sizes).
 */
const KPE_LARGE = {
  mediaPx: [555, 551],
  captionGapPx: [29, 44],
  titleGapPx: 156,
} as const

function DesktopMotionLargePair({
  section: s,
}: {
  section: Of<'desktopMotionShowcase'>
}) {
  const lightText = bandUsesLightText(s.appearance)
  const copyClass = lightText ? 'text-white' : 'text-black'
  const title = s.sectionTitle?.trim()
  const pairs = s.carousels ?? []
  const d = MOTION_MOBILE_FLOW_STACK
  // No plate fill / padding since Nov 19 (Xian: "for galderma, remove our
  // padding"): Sakib's motions carry their own grey frame (13px #cecece at
  // 1920, rounded ~44px, black outside the corners), so the #f3f3f3 6px plate
  // made a double frame. Shadow kept; corners clip at ≈ his radius (2.3% of
  // the width: 7px at 292, 14px at ~567) so his black corners never show.
  const plate = {
    className:
      'rounded-[7px] shadow-[0_2px_6px_rgba(0,0,0,0.2)] lg:rounded-[14px] lg:shadow-[0_2px_12px_rgba(0,0,0,0.25)]',
  }
  return (
    <section
      className={`relative flex flex-col px-5 sm:px-8 ${CS_WIDE_BAND_GUTTER}`}
      style={sectionStyle(s.appearance, true, 'lg', undefined, lightText)}
    >
      {title ? (
        <h2
          className={`mb-[50px] text-center lg:mb-[var(--kpe-title-gap)] ${csSectionTitle()} ${copyClass}`}
          style={{ '--kpe-title-gap': `${KPE_LARGE.titleGapPx}px` } as CSSProperties}
        >
          {title}
        </h2>
      ) : null}
      {/* 2.2vw inside the band gutter (3.5vw) = Figma's x 82 / 720 @1440. */}
      <div className="flex w-full flex-col lg:grid lg:grid-cols-2 lg:px-[2.2vw]">
        {pairs.map((carousel, i) => {
          const slides = (carousel.slides ?? []).filter(sl => sl.image || sl.video)
          const right = i % 2 === 1
          return (
            <div
              key={carousel._key ?? i}
              className={`mx-auto w-full lg:mx-0 lg:max-w-[var(--kpe-media)] ${
                i === 0 ? '' : 'max-lg:mt-[105px]'
              } ${right ? 'lg:mt-[min(906px,62.92vw)]' : ''}`}
              style={
                {
                  gridColumn: right ? 2 : 1,
                  gridRow: Math.floor(i / 2) + 1,
                  '--kpe-media': `${KPE_LARGE.mediaPx[right ? 1 : 0]}px`,
                  '--kpe-media-m': `${d.tabletMaxWidthPx}px`,
                  '--kpe-gap': `${KPE_LARGE.captionGapPx[right ? 1 : 0]}px`,
                } as CSSProperties
              }
            >
              {/* The frame sits 6px outside the screen box (Figma stroke) —
                  now Sakib's baked frame fills that 6px band. */}
              <div className="mx-auto max-w-[var(--kpe-media-m)] lg:-m-[6px] lg:max-w-none">
                <DesktopMotionPosterCarousel
                  slides={slides}
                  fallbackAlt={title || 'Key Product Experiences'}
                  mockupFrame={plate}
                  viewportClass="rounded-[7px] lg:rounded-[14px]"
                  arrowClass={copyClass}
                  align="start"
                  sizes="(min-width: 1024px) 40vw, 100vw"
                />
              </div>
              {carousel.body?.length ? (
                <div className="mx-auto mt-[50px] w-full max-w-[301px] text-left lg:mx-0 lg:mt-[var(--kpe-gap)] lg:max-w-none">
                  <CaseStudyProse
                    value={carousel.body}
                    className={`${csBodyText()} ${copyClass} [&_strong]:font-normal`}
                  />
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
    </section>
  )
}

/**
 * A single desktop-motion mockup used as the KPE band (Acme) — Coral KPE
 * structure (Saqib Oct 26): centred title (50 / 105), one item at Coral's
 * device size, body under it. Design Interventions bands keep their layout.
 */
function DesktopMotionKpeBand({
  section: s,
}: {
  section: Of<'desktopMotionShowcase'>
}) {
  const lightText = bandUsesLightText(s.appearance)
  const copyClass = lightText ? 'text-white' : 'text-black'
  const mockupFrame = desktopMotionMockupFrame(s.appearance, true)
  const title = s.sectionTitle?.trim()
  const slides = (s.slides ?? []).filter(sl => sl.image)
  const hasVideo = !!(s.videoFile || s.videoUrl)
  const art = slides[0]?.image ?? s.posterImage
  const caption = s.body?.length ? (
    <CaseStudyProse value={s.body} className={`${csBodyText()} ${copyClass}`} />
  ) : s.caption ? (
    <p className={`${csBodyText()} ${copyClass}`}>{s.caption}</p>
  ) : null
  return (
    <section
      className={`relative flex flex-col px-5 sm:px-8 ${CS_WIDE_BAND_GUTTER}`}
      style={sectionStyle(s.appearance, true, 'lg', undefined, lightText)}
    >
      {title ? (
        <h2 className={`mb-[50px] text-center lg:mb-[105px] ${csSectionTitle()} ${copyClass}`}>
          {title}
        </h2>
      ) : null}
      <KpeDeviceItem
        kind={kpeDeviceKind(art)}
        align="center"
        first
        caption={caption}
      >
        {slides.length ? (
          <DesktopMotionPosterCarousel
            slides={slides}
            fallbackAlt={title || 'Key Product Experiences'}
            mockupFrame={mockupFrame}
            arrowClass={copyClass}
          />
        ) : (
          <div className={`w-full ${mockupFrame.className}`} style={mockupFrame.style}>
            {hasVideo ? (
              s.videoUrl ? (
                <div className="aspect-[762/467] w-full">
                  <iframe
                    src={s.videoUrl}
                    title={title || 'Desktop animation'}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <CsOverviewVideo
                  src={s.videoFile!}
                  poster={s.posterImage}
                  showFrame={false}
                  className="block h-auto w-full"
                />
              )
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- case-study art
              <img
                src={s.posterImage}
                alt={title || 'Key Product Experiences'}
                className="block h-auto w-full"
              />
            )}
          </div>
        )}
      </KpeDeviceItem>
    </section>
  )
}

/** Sanity asset URLs carry `-{w}x{h}.` — width / height, or undefined. */
function urlAspectRatio(url?: string) {
  const m = url?.match(/-(\d+)x(\d+)\.\w+(?:\?|$)/)
  return m ? Number(m[1]) / Number(m[2]) : undefined
}

type KpeDeviceKind = 'phone' | 'phonePair' | 'screen'

/** Slide shape → KPE device: one phone (portrait, narrow), Circle's old
 *  two-phone slides (≈ 0.94), or a laptop / desktop screen (landscape). */
function kpeDeviceKind(url?: string): KpeDeviceKind {
  const r = urlAspectRatio(url) ?? 1.5
  return r >= 1 ? 'screen' : r < 0.7 ? 'phone' : 'phonePair'
}

/**
 * One KPE item at Coral's sizes (MOTION_MOBILE_FLOW_STACK) for bands built
 * from desktop-motion media: laptop / desktop screens = Coral tablet
 * (438 / 292), one phone = Coral phone (286 / 167; Circle, Final Cleanup
 * 239:89425 "reduce the oversized screens"), two-phone slides = 2 × Coral phone.
 * Caption under the device: Coral item width (phone 488, tablet 515 / 301),
 * gap 29 phone / 44 tablet / 50 mobile.
 */
function KpeDeviceItem({
  kind,
  align,
  first,
  caption,
  insetStart = false,
  children,
}: {
  kind: KpeDeviceKind
  align: 'start' | 'end' | 'center'
  first: boolean
  caption: React.ReactNode
  /** Staggered pair (Circle): left items at the flow stack's x 82 (5.69vw from
   *  the band edge) instead of the band gutter's 50 — QA X2, Nov 25. */
  insetStart?: boolean
  children: React.ReactNode
}) {
  const d = MOTION_MOBILE_FLOW_STACK
  const phone = kind === 'phone'
  const media = phone
    ? d.phoneMaxWidthDesktopPx
    : kind === 'phonePair'
      ? d.phonePairMaxWidthDesktopPx
      : d.tabletMaxWidthDesktopPx
  const mediaM = phone
    ? d.phoneMaxWidthPx
    : kind === 'phonePair'
      ? d.phonePairMaxWidthPx
      : d.tabletMaxWidthPx
  const item = Math.max(
    media,
    phone ? d.captionMaxWidthDesktopPhonePx : d.captionMaxWidthDesktopTabletPx,
  )
  const itemM = Math.max(mediaM, d.captionMaxWidthPx)
  const vars = {
    '--kpe-item': `${item}px`,
    '--kpe-item-m': `${itemM}px`,
    '--kpe-media': `${media}px`,
    '--kpe-media-m': `${mediaM}px`,
  } as CSSProperties
  // insetStart: the band gutter is 24px at lg and 3.5vw from xl
  // (CS_WIDE_BAND_GUTTER), so these add up to 5.69vw at every desktop width;
  // above 1440 the inset stops at its 1440 value (31.54 = 2.19 % of 1440).
  const rowAlign =
    align === 'end'
      ? 'lg:ml-auto lg:mr-0'
      : align === 'start'
        ? insetStart
          ? 'lg:ml-[calc(5.69vw-24px)] lg:mr-auto xl:ml-[min(2.19vw,31.54px)]'
          : 'lg:ml-0 lg:mr-auto'
        : 'lg:mx-auto'
  return (
    <div
      className={`mx-auto w-full max-w-[var(--kpe-item-m)] lg:max-w-[min(var(--kpe-item),calc(50%-1.75rem))] ${rowAlign} ${
        first ? '' : 'max-lg:mt-[105px] lg:mt-[-72px]'
      }`}
      style={vars}
    >
      <div className="mx-auto w-full max-w-[var(--kpe-media-m)] lg:mx-0 lg:max-w-[var(--kpe-media)]">
        {children}
      </div>
      {caption ? (
        <div
          className={`mt-[50px] w-full text-left ${phone ? 'lg:mt-[29px]' : 'lg:mt-[44px]'}`}
        >
          {caption}
        </div>
      ) : null}
    </div>
  )
}

/** Figma 559:37741 — the Old → New arrow (53.5 line, stroke 2, arrow-line head). */
function OldVsNewArrow({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 55 15"
      fill="none"
      aria-hidden
      className={`block h-auto ${className}`}
    >
      <path
        d="M0 7.36328V8.36328H53.5V7.36328V6.36328H0V7.36328ZM54.2071 8.07039C54.5976 7.67986 54.5976 7.0467 54.2071 6.65617L47.8431 0.292213C47.4526 -0.0983109 46.8195 -0.0983109 46.4289 0.292213C46.0384 0.682738 46.0384 1.3159 46.4289 1.70643L52.0858 7.36328L46.4289 13.0201C46.0384 13.4107 46.0384 14.0438 46.4289 14.4343C46.8195 14.8249 47.4526 14.8249 47.8431 14.4343L54.2071 8.07039Z"
        fill="currentColor"
      />
    </svg>
  )
}

/**
 * Studio "Old vs New" (OC Links, Figma 559:37739, Israel #2721): one row per
 * `carousels[]` entry — slide 1 old screen → arrow → slide 2 new screen, row
 * title + caption on the right. Desktop columns from the 1440 artboard (the
 * screen PNGs include their drop shadow): 72.97 / 430 old, 54.5 arrow, 450 new,
 * text 1066 / 314, row pitch 364. Mobile (no Figma): each row stacks old,
 * ↓, new, text at the Coral KPE mobile sizes (tablet 292, caption 50, rows 105).
 */
function DesktopMotionOldVsNew({
  section: s,
}: {
  section: Of<'desktopMotionShowcase'>
}) {
  const lightText = bandUsesLightText(s.appearance)
  const copyClass = lightText ? 'text-white' : 'text-black'
  const title = s.sectionTitle?.trim()
  const d = MOTION_MOBILE_FLOW_STACK
  const rows = (s.carousels ?? []).filter(r =>
    (r.slides ?? []).some(sl => sl.image),
  )
  type OvnRow = (typeof rows)[number]
  type OvnSlide = NonNullable<OvnRow['slides']>[number]
  // Phones (Figma 626:20400, Q31 — Xian "yes", Nov 25): "Before" /
  // "After" above each screen (mobile title tier, top → screen 50),
  // screens up to 353 wide (were 292). Desktop unchanged (298:33681).
  const screen = (
    sl: OvnSlide | undefined,
    which: string,
    label: string,
    rowTitle: string | undefined,
    desktopClass = '',
  ) =>
    sl?.image ? (
      <div className={`mx-auto w-full max-lg:max-w-[353px] ${desktopClass}`}>
        <p className={`mb-[29px] text-left lg:hidden ${csSectionTitle()}`}>
          {label}
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element -- case-study art */}
        <img
          src={motionSlideSrc(sl.image)}
          srcSet={motionSlideSrcSet(sl.image)}
          sizes="(min-width: 1024px) 32vw, 100vw"
          {...sanityUrlImageSize(sl.image)}
          alt={sl.alt || `${which} — ${rowTitle || title || 'Old vs New'}`}
          className="block h-auto w-full"
        />
      </div>
    ) : null
  const arrow = (
    <div className="flex items-center justify-center max-lg:my-5 max-lg:h-[54.5px]">
      <OldVsNewArrow className="w-[54.5px] shrink-0 max-lg:rotate-90 lg:w-[3.78vw]" />
    </div>
  )
  const caption = (row: OvnRow, className: string) => {
    const rowTitle = row.title?.trim()
    return rowTitle || row.body?.length ? (
      <div
        className={`w-full text-left max-lg:max-w-[var(--ovn-cap-m)] ${className}`}
        style={{ '--ovn-cap-m': `${d.captionMaxWidthPx}px` } as CSSProperties}
      >
        {rowTitle ? <h3 className={csSectionTitle()}>{rowTitle}</h3> : null}
        {row.body?.length ? (
          <CaseStudyProse
            value={row.body}
            className={`${rowTitle ? 'mt-4 lg:mt-3' : ''} ${csBodyText()}`}
          />
        ) : null}
      </div>
    ) : null
  }
  return (
    <section
      className={`relative flex flex-col px-5 sm:px-8 lg:px-0 ${copyClass}`}
      style={sectionStyle(s.appearance, true, 'lg', undefined, lightText)}
    >
      {title ? (
        <h2 className={`mb-[50px] text-center lg:mb-[8.04vw] ${csSectionTitle()}`}>
          {title}
        </h2>
      ) : null}
      {/* Phones / tablet: one pair at a time, paged with the shared slider
          controls (Israel's END DESIGN phone frame 42:31047, Nov 27 audit B
          #8; was all pairs stacked, 2816 px at 375). Dec 1.
          Tablets 640–1023 (D2 R7, Dec 8; no tablet frame): the whole block
          (labels, screens, arrows / dots, caption) is held to the screens'
          353 px and centred, so the controls and caption line up with the
          pair instead of the band's gutters. Phones (< 353 + gutters) as before. */}
      <PhonePairSlider
        className="lg:hidden sm:max-lg:mx-auto sm:max-lg:max-w-[353px]"
        tone={lightText ? 'light' : 'dark'}
        items={rows.map((row, i) => {
          const [oldSlide, newSlide] = row.slides ?? []
          const rowTitle = row.title?.trim()
          return {
            key: row._key ?? String(i),
            media: (
              <div className="flex flex-col items-center">
                {screen(oldSlide, 'Old screen', 'Before', rowTitle)}
                {arrow}
                {screen(newSlide, 'New screen', 'After', rowTitle)}
              </div>
            ),
            caption: caption(row, 'mt-5'),
          }
        })}
      />
      <div className="flex w-full flex-col gap-[105px] max-lg:hidden lg:gap-[3.88vw] lg:pl-[5.07vw]">
        {rows.map((row, i) => {
          const [oldSlide, newSlide] = row.slides ?? []
          const rowTitle = row.title?.trim()
          return (
            <div
              key={row._key ?? i}
              className="flex flex-col items-center lg:grid lg:grid-cols-[29.87vw_4.92vw_31.28vw_24.7vw] lg:items-center"
            >
              {screen(oldSlide, 'Old screen', 'Before', rowTitle)}
              {arrow}
              {/* Same size as the old tablet (Fas QA Dec 6, N6: "make sure the
                  sizes are the same, this is smaller than this"): the old PNGs
                  carry a ~3% band-colour margin, so their tablet shows ~417 of
                  the 430 column @1440; the new art (no margin) filled its 450
                  column. Capped at 28.96vw (= 417 @1440), next to the arrow;
                  columns unchanged, so the arrow and caption don't move. */}
              {screen(newSlide, 'New screen', 'After', rowTitle, 'lg:mx-0 lg:max-w-[28.96vw]')}
              {caption(row, 'max-lg:mt-[50px] lg:pl-[2.89vw]')}
            </div>
          )
        })}
      </div>
    </section>
  )
}

function DesktopMotionShowcaseBlock({
  section: s,
}: {
  section: Of<'desktopMotionShowcase'>
}) {
  if (s.layoutVariant === 'staggeredPair') {
    return <DesktopMotionStaggeredPair section={s} />
  }
  if (s.layoutVariant === 'oldVsNew') {
    return <DesktopMotionOldVsNew section={s} />
  }
  /** Studio "Large device, caption below" (Acme KPE, Final Cleanup 239:27598):
   *  the wide mockup centred, title + body under it from 50% + 3.47vw, 616
   *  @1440 — FDE's intro-band caption. Desktop only; mobile is unchanged. */
  const captionBelow = s.layoutVariant === 'captionBelow'
  if (!captionBelow && /^key product experiences$/i.test(s.sectionTitle?.trim() ?? '')) {
    return <DesktopMotionKpeBand section={s} />
  }
  const carouselSlides = (s.slides ?? []).filter(sl => sl.image)
  const hasCarousel = carouselSlides.length > 0
  const hasVideo = !!(s.videoFile || s.videoUrl)
  const hasStaticImage = !!s.posterImage && !hasVideo && !hasCarousel
  const hasMedia = hasVideo || hasStaticImage || hasCarousel
  const copyTitle = s.sectionTitle?.trim()
  const hasCopy = !!(copyTitle || s.body?.length || s.caption)
  const lightText = bandUsesLightText(s.appearance)
  const copyClass = lightText ? 'text-white' : 'text-black'
  // `full` grows with the window (Circle Early prototyping). `wide` stays 873px.
  // Marketing Website (Coral template) uses the larger 1440-artboard laptop.
  const fluidMockup = s.appearance?.maxWidth === 'full'
  const wideMockup = fluidMockup || s.appearance?.maxWidth === 'wide'
  const marketingMockup = /marketing website/i.test(copyTitle ?? '')
  const storedMockupMax =
    typeof s.appearance?.containerMaxWidth === 'number' &&
    s.appearance.containerMaxWidth >= 320
      ? s.appearance.containerMaxWidth
      : undefined
  const mockupMax = fluidMockup
    ? undefined
    : storedMockupMax ??
      (marketingMockup
        ? DESKTOP_MOTION_SHOWCASE_DEFAULTS.mockupMaxWidthMarketing
        : wideMockup
          ? DESKTOP_MOTION_SHOWCASE_DEFAULTS.mockupMaxWidthWide
          : DESKTOP_MOTION_SHOWCASE_DEFAULTS.mockupMaxWidth)
  const fluidWrap = marketingMockup
    ? 'mx-auto w-full lg:max-w-[min(100%,max(1176px,82vw))]'
    : 'mx-auto w-full lg:max-w-[min(100%,max(873px,60vw))]'
  const mockupFrame = desktopMotionMockupFrame(s.appearance, wideMockup)
  return (
    <section
      data-cs-m="marketing"
      className={`relative flex flex-col ${SECTION_GAP_CLASS} ${csBandGutter()} max-lg:!gap-[57px] max-lg:!px-[25px]`}
      style={flexSectionStyle(s.appearance, true, 'md', undefined, lightText)}
    >
      {hasMedia && (
        <div
          className={`flex justify-center pt-12 max-lg:pt-0 ${captionBelow ? 'lg:pt-[108px]' : 'lg:pt-14'} ${
            fluidMockup ? fluidWrap : csShell('!px-0 max-lg:!px-0')
          }`}
        >
          {hasCarousel ? (
            <DesktopMotionPosterCarousel
              slides={carouselSlides}
              fallbackAlt={copyTitle || 'Design Interventions'}
              mockupFrame={mockupFrame}
              mockupMax={mockupMax}
              arrowClass={copyClass}
              uniformFrame
            />
          ) : (
            <div
              className={`mx-auto w-full ${mockupFrame.className}`}
              style={{ maxWidth: mockupMax, ...mockupFrame.style }}
            >
              {hasVideo ? (
                s.videoUrl ? (
                  <div className="aspect-[762/467] w-full">
                    <iframe
                      src={s.videoUrl}
                      title={copyTitle || 'Desktop animation'}
                      className="h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <CsOverviewVideo
                    src={s.videoFile!}
                    poster={s.posterImage}
                    className="block h-auto w-full"
                  />
                )
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- case-study art
                <img
                  src={s.posterImage}
                  alt={copyTitle || 'Desktop showcase'}
                  className="block h-auto w-full"
                />
              )}
            </div>
          )}
        </div>
      )}
      {hasCopy && (
          <div
            className={`w-full pt-0 max-lg:pb-0 ${captionBelow ? 'lg:pb-[63px] lg:pt-[51px]' : 'pb-[min(103px,12%)] lg:pt-6'} ${copyClass} ${
              captionBelow ? '' : fluidMockup ? fluidWrap : csShell('!px-0')
            }`}
          >
            <div
              className={`text-left max-lg:!max-w-none ${
                captionBelow
                  ? 'lg:ml-[calc(50%+3.47vw)] lg:max-w-[42.78vw]'
                  : 'lg:ml-auto lg:max-w-[min(445px,42%)]'
              } ${
                // Offset only from 1280: at 1024 it pushed the copy 6px past the
                // window (Circle QA C8, Nov 25). 1280+ unchanged.
                fluidMockup && !captionBelow ? 'xl:translate-x-[clamp(72px,8vw,160px)]' : ''
              }`}
            >
              {copyTitle && (
                <h2 className={csSectionTitle()}>
                  {copyTitle}
                </h2>
              )}
              {s.body?.length ? (
                <CaseStudyProse
                  value={s.body}
                  className={`${copyTitle ? 'mt-4 lg:mt-2.5' : ''} ${csBodyText()}`}
                />
              ) : s.caption ? (
                <p className={`${copyTitle ? 'mt-4 lg:mt-2.5' : ''} ${csBodyText()}`}>
                  {s.caption}
                </p>
              ) : null}
            </div>
          </div>
        )}
    </section>
  )
}

// Design Assist — poster carousel (desktop 3719:64984, mobile 3936:9564).
// Poster is a fixed 1032×630 slot; captions stack in one grid cell so the
// band sizes to the tallest slide without clipping shorter ones on page.
const INTERVENTION_CAROUSEL_POSTER_ASPECT = '1032 / 630'
const INTERVENTION_CAROUSEL_POSTER_SHADOW_CLASS =
  'shadow-[0_33px_27px_rgba(0,0,0,0.09),0_14px_11px_rgba(0,0,0,0.09),0_7px_6px_rgba(0,0,0,0.08),0_4px_3px_rgba(0,0,0,0.07),0_2px_2px_rgba(0,0,0,0.06),0_1px_1px_rgba(0,0,0,0.04)] lg:shadow-[0_100px_80px_rgba(0,0,0,0.09),0_22px_18px_rgba(0,0,0,0.08),0_3px_3px_rgba(0,0,0,0.25)]'
const INTERVENTION_CAROUSEL_TRANSITION_MS = 500

function InterventionCarouselBlock({
  section: s,
}: {
  section: Of<'interventionCarousel'>
}) {
  const slides = (s.slides ?? []).filter(sl => sl.image)
  const n = slides.length
  const [index, setIndex] = useState(0)
  const reduceMotion = usePrefersReducedMotion()
  const pagingLocked = useRef(false)
  const kicker = s.sectionTitle?.trim() || 'Design Interventions'
  const canPage = n > 1
  const showCaption = !!(
    kicker ||
    slides.some(sl => sl.body?.length) ||
    s.introBody?.length
  )
  const slideMotionMs = reduceMotion ? 0 : INTERVENTION_CAROUSEL_TRANSITION_MS
  const slideMotionClass = reduceMotion
    ? ''
    : 'transition-opacity duration-500 ease-in-out'

  const go = (dir: 1 | -1) => {
    if (!canPage || pagingLocked.current) return
    pagingLocked.current = true
    setIndex(i => (i + dir + n) % n)
    window.setTimeout(() => {
      pagingLocked.current = false
    }, slideMotionMs + 40)
  }

  // QA X4 (Dec 6): mouse drag as well as the old touch swipe (shared hook).
  const { dragging, dragProps, dragClass } = useDragSlide({
    enabled: canPage,
    onPrev: () => go(-1),
    onNext: () => go(1),
  })

  return (
    <section
      data-cs-stretch
      data-cs-m="marketing"
      className={`flex flex-col ${SECTION_GAP_CLASS} max-lg:!px-[25px] ${csBandGutter()}`}
      style={{
        ...flexSectionStyle(s.appearance, true, 'md', '#e9eef7', false),
        ...sectionGapStyle(s.appearance, gapDefault('lg', false), true),
      }}
    >
      <div className="mx-auto flex w-full max-w-[344px] flex-col gap-[57px] lg:max-w-[1032px] lg:gap-0 lg:pb-12">
        {slides.length > 0 && (
          <div className="w-full shrink-0 lg:pt-14">
            <div
              className={`grid w-full overflow-hidden bg-white ${INTERVENTION_CAROUSEL_POSTER_SHADOW_CLASS} ${dragClass}`}
              style={{ aspectRatio: INTERVENTION_CAROUSEL_POSTER_ASPECT }}
              {...dragProps}
            >
              {slides.map((sl, i) =>
                sl.image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- case-study art
                  <img
                    key={sl._key ?? i}
                    src={sl.image}
                    alt={sl.title || kicker}
                    aria-hidden={i !== index}
                    draggable={false}
                    className={`col-start-1 row-start-1 size-full object-contain object-left-top ${
                      i === index
                        ? 'pointer-events-auto opacity-100'
                        : 'pointer-events-none opacity-0'
                    }`}
                    style={dragLeanStyle({
                      active: i === index,
                      dragging,
                      ms: slideMotionMs,
                      fade: true,
                    })}
                  />
                ) : null,
              )}
            </div>
          </div>
        )}
        {(canPage || showCaption) && (
          <div className="shrink-0 lg:mt-[25px]">
            {canPage && (
              // Shared slide control in its old place — right edge, above the
              // caption (Nov 20: one pager style site-wide, positions kept).
              <SliderControls
                className="mb-4 ml-auto lg:mb-[15px]"
                count={n}
                active={index}
                onPrev={() => go(-1)}
                onNext={() => go(1)}
                onSelect={i => {
                  if (i === index || pagingLocked.current) return
                  pagingLocked.current = true
                  setIndex(i)
                  window.setTimeout(() => {
                    pagingLocked.current = false
                  }, slideMotionMs + 40)
                }}
              />
            )}
            {showCaption && (
              // Desktop: Figma 559:59203 — text from the band centre + 236, 440
              // wide @1440 (runs past the poster's right edge, under the arrows).
              <div className="grid w-full text-left lg:ml-[calc(50%+16.39vw)] lg:w-[30.56vw] lg:max-w-none">
                {slides.map((sl, i) => {
                  const body = sl.body?.length ? sl.body : s.introBody
                  if (!kicker && !body?.length) return null
                  return (
                    <div
                      key={sl._key ?? i}
                      className={`col-start-1 row-start-1 ${slideMotionClass} ${
                        i === index
                          ? 'pointer-events-auto opacity-100'
                          : 'pointer-events-none opacity-0'
                      }`}
                      aria-hidden={i !== index}
                    >
                      {kicker && (
                        <h2 className={csSectionTitle()}>{kicker}</h2>
                      )}
                      {body?.length ? (
                        // Coral Design Interventions copy: title → body 16 mobile / 10 desktop.
                        <CaseStudyProse
                          value={body}
                          className={`${kicker ? 'mt-4 lg:mt-2.5' : ''} ${csBodyText()}`}
                        />
                      ) : null}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

// Design Assist — on-page intervention grid (Figma 3719:65044).
// Design Assist — intervention grid (desktop 3719:65044, mobile 3938:14511).
const INTERVENTION_GRID_CARD_SHADOW_CLASS =
  'max-lg:shadow-[0_4px_9.6px_rgba(0,0,0,0.25)] lg:shadow-[0_12px_40px_rgba(0,0,0,0.12)]'

function InterventionGridBlock({
  section: s,
  projectName,
}: {
  section: Of<'interventionGrid'>
  projectName: string
}) {
  const items = s.items ?? []
  const initial =
    typeof s.initialVisibleCount === 'number' && s.initialVisibleCount >= 1
      ? s.initialVisibleCount
      : 6
  // Israel #2721: the page shows the first cards; "View All" opens the same
  // popup as Core Experience with every card (was an in-place Load More).
  const [popupOpen, setPopupOpen] = useState(false)
  const visible = items.slice(0, initial)
  const hasMore = items.length > initial
  const stored = s.readMoreLabel?.trim()
  const viewAll = csExpandLabel(
    stored && /^(load|show)\s+(more|all)$/i.test(stored) ? undefined : stored,
  )
  const popupTabs: DeviceTab[] = [
    { _key: 'all', label: s.sectionTitle || 'Design Interventions', items },
  ]
  // Same size as the Coral band CTAs (CE View All, popup Load More): 21 @1440
  // (Figma Final Cleanup, Coral / Acme / Census View All; was 1.1vw = 15.8).
  // FAS CLOSING row 6 (Dec 4): on a dark band the button takes the band's
  // Studio text colour (white if none is set); on a light band it stays
  // #171717 (all 8 live bands are light).
  const lightText = bandUsesLightText(s.appearance)
  const viewAllColor = lightText
    ? colorToCss(s.appearance?.textColor)
      ? ''
      : 'text-white'
    : 'text-[#171717]'
  const loadMoreBtnClass =
    `relative pb-1 normal-case leading-none after:absolute after:bottom-0 after:left-0 after:h-px after:w-full after:bg-current ${csUiText()} xl:text-[1.46vw] font-normal ${viewAllColor} transition-opacity hover:opacity-70 ${CS_M_EXPAND_BTN}`
  // Studio "Layout & colors" → "Tile / card background"; empty = white plate.
  const cardPlateBg = colorToCss(s.appearance?.tileBackgroundColor) ?? '#ffffff'

  return (
    <section
      data-cs-stretch
      data-cs-m="marketing"
      className={`flex flex-col ${SECTION_GAP_CLASS} max-lg:!px-[25px] ${csBandGutter()}`}
      style={{
        ...flexSectionStyle(s.appearance, true, 'md', '#d5cfdd', false),
        ...sectionGapStyle(s.appearance, gapDefault('lg', false), true),
      }}
    >
      {/* Desktop geometry (QA X15, Nov 25; Figma Miner 1180:39193, Chalk
          51:142987 / 51:143429, Editor 194:16327 — the frames agree): inside
          the band's 48px gutter, cards from x 90 to 1356 @1440 (6.25vw /
          5.83vw), 573 wide, gaps 120 / 89 (8.33vw / 6.18vw). Above 1440 the
          1440 layout stays centred (box capped at 1440 − 2 × 48). Title +
          intro 9 left of the cards (x 81), intro 409 wide (fixed px like the
          22px body type, so the line breaks match Figma at every width). */}
      <div className="mx-auto flex w-full max-w-[344px] flex-col lg:max-w-[1344px] lg:pr-[min(calc(5.83vw-48px),36px)] lg:pl-[min(calc(6.25vw-48px),42px)]">
        {(s.sectionTitle || s.introBody?.length) && (
          <div className="w-full max-w-[607px] text-left lg:-ml-[min(0.625vw,9px)] lg:max-w-[409px]">
            {s.sectionTitle && (
              <h2 className={csSectionTitle()}>
                {s.sectionTitle}
              </h2>
            )}
            {s.introBody?.length ? (
              // Coral Design Interventions copy: title → body 16 mobile / 10 desktop.
              <CaseStudyProse
                value={s.introBody}
                className={`${s.sectionTitle ? 'mt-4 lg:mt-2.5' : ''} ${csBodyText()} text-left`}
              />
            ) : null}
          </div>
        )}
        {visible.length > 0 && (
          <div className="mt-[50px] grid grid-cols-1 gap-[50px] lg:mt-14 lg:grid-cols-2 lg:gap-x-[min(8.33vw,120px)] lg:gap-y-[min(6.18vw,89px)]">
            {visible.map(item =>
              item.image ? (
                <div
                  key={item._key}
                  className={`overflow-hidden lg:aspect-573/373 ${INTERVENTION_GRID_CARD_SHADOW_CLASS}`}
                  style={{ backgroundColor: cardPlateBg }}
                >
                  {/* Desktop: Figma's 573 × 373 white plate, the 1.6 image
                      whole inside it (≈ 7px white above / below @1440). */}
                  {/* eslint-disable-next-line @next/next/no-img-element -- case-study art */}
                  <img
                    src={item.image}
                    alt={item.caption || 'Design intervention'}
                    className="block h-auto w-full lg:h-full lg:object-contain"
                  />
                </div>
              ) : null,
            )}
          </div>
        )}
        {hasMore && (
          <div className="mt-[56px] flex justify-center lg:mt-14">
            <button
              type="button"
              data-cursor="hover"
              onClick={() => setPopupOpen(true)}
              className={loadMoreBtnClass}
            >
              {viewAll}
            </button>
          </div>
        )}
      </div>
      {hasMore && (
        <PopupShell
          open={popupOpen}
          onClose={() => setPopupOpen(false)}
          label={s.sectionTitle || 'Design Interventions'}
          crumbs={[
            { label: 'Work', href: '/work' },
            { label: projectName },
          ]}
          cardClassName="bg-white"
          bodyClassName="min-h-0 flex-1 overflow-y-auto overscroll-contain reckless-prose"
        >
          <DeviceTabsViewMorePopupBody
            popupApp={s.popupAppearance}
            popupTabs={popupTabs}
            popupInitial={initial}
          />
        </PopupShell>
      )}
    </section>
  )
}

function MediaBlock({ section: s }: { section: Of<'mediaSection'> }) {
  const light = isLight(s.appearance)
  const items = s.items ?? []
  const multi = items.length > 1
  return (
    <section
      data-cs-stretch
      className={`flex flex-col justify-center ${SECTION_GAP_CLASS}`}
      style={flexSectionStyle(s.appearance, true, 'md')}
    >
      {items.length > 0 && (
        <div
          className={
            multi
              ? `${csShell()} grid w-full gap-6 sm:grid-cols-2`
              : csShell()
          }
        >
          {items.map((m, i) => (
            <MediaUnit key={m._key ?? `media-${i}`} item={m} />
          ))}
        </div>
      )}
      {(s.sectionTitle || s.body) && (
        <div className={`${csShell()} ml-auto max-w-[min(440px,100%)]`}>
          {s.sectionTitle && <Label light={light}>{s.sectionTitle}</Label>}
          <CaseStudyProse
            value={s.body}
            className={`mt-3 text-[14px] leading-[1.45] xl:text-[0.95vw] ${CS_M_BODY} max-lg:!mt-4`}
          />
        </div>
      )}
    </section>
  )
}

function MediaUnit({ item }: { item: MediaItem }) {
  if (item.mediaType === 'prototype' && item.embedUrl) {
    return (
      <div className="aspect-video w-full overflow-hidden bg-black/10">
        <iframe
          src={item.embedUrl}
          title={item.caption || 'Prototype'}
          className="h-full w-full"
          allowFullScreen
        />
      </div>
    )
  }
  if (item.mediaType === 'video') {
    if (item.videoUrl) {
      return (
        <div className="aspect-video w-full overflow-hidden bg-black/10">
          <iframe
            src={item.videoUrl}
            title={item.caption || 'Video'}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )
    }
    if (item.videoFile) {
      return (
        <CsOverviewVideo
          src={item.videoFile}
          className="block h-auto w-full"
        />
      )
    }
  }
  if (item.image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- case-study art
      <img
        src={item.image}
        alt={item.caption || ''}
        className="block h-auto w-full"
      />
    )
  }
  return null
}

function GalleryBlock({ section: s }: { section: Of<'gallerySection'> }) {
  const light = isLight(s.appearance)
  const initial = s.itemsBeforeViewMore ?? MOBILE_DENSE_GRID_CAP
  const tan = colorToCss(s.appearance?.backgroundColor)
  const tile = !!s.useDeviceTabs // device-tab flows use the framed tile style
  return (
    <section
      className={csBandGutter()}
      style={{
        ...bandStyle(s.appearance),
        ...sectionPadStyle(s.appearance, padDefaults('md', true), true),
      }}
    >
      {(s.sectionTitle || s.body) && (
        <div className={`mb-2 ${true ? csShell('!px-0') : ''}`}>
          {s.sectionTitle && <Label light={light}>{s.sectionTitle}</Label>}
          <CaseStudyProse value={s.body} className={`max-w-[70ch] ${csBodyText()}`} />
        </div>
      )}
      {s.useDeviceTabs && s.tabs?.length ? (
        <DeviceGallery
          tabs={s.tabs}
          initial={initial}
          loadMore={csLoadMoreLabel(s.loadMoreLabel)}
        />
      ) : (
        <ImageGrid
          images={imgUrls(s.items)}
          captions={s.showCaptions ? capList(s.items) : undefined}
          initial={initial}
          loadMore={csLoadMoreLabel(s.loadMoreLabel)}
          tile={tile}
          light={light || !!tan}
        />
      )}
    </section>
  )
}

function ShowcaseBlock({
  section: s,
  scrollContainer,
}: {
  section: Of<'showcaseGallery'>
  scrollContainer?: HTMLDivElement | null
}) {
  const items = s.items ?? []
  const images = imgUrls(items)
  const lightboxImages = lightboxUrls(items)
  const light = isLight(s.appearance, true)
  // Cards slider (Life of a Miner): the centred card opens the shared lightbox.
  const [cardLightbox, setCardLightbox] = useState<number | null>(null)

  // Redesigned Research Artifacts (Figma 600:12544): 3-up landscape slider on
  // top, title + body BELOW it (left-aligned). Only the expandable variant.
  if (s.expandable) {
    const studioGap =
      typeof s.sliderGap === 'number' && s.sliderGap >= 0 ? s.sliderGap : undefined
    const artifactGap = studioGap ?? SHOWCASE_ARTIFACT_DEFAULTS.sliderGap
    // Desktop gap scales with the window (40 @1440) unless Studio sets one.
    const artifactGapVw =
      studioGap === undefined ? SHOWCASE_ARTIFACT_DEFAULTS.sliderGapDesktopVw : undefined
    return (
      <section
        data-cs-stretch
        className={`flex flex-col justify-center ${SECTION_GAP_CLASS}`}
        {...cursorInvertAttrs(light)}
        style={{
          // Israel #2721: dark bands are #171717, never pure black.
          ...sectionStyle(s.appearance, true, 'md', '#171717', true),
          ...sectionGapStyle(s.appearance, gapDefault('lg', false), true),
        }}
      >
        {/* Desktop side margins 140 @1440 (Figma 25:23880; was the shared
            CS_WIDE_BAND_GUTTER 3.5vw; My Approach has its own since Dec 1). */}
        <div
          className={`relative flex w-full flex-col ${SECTION_GAP_CLASS} px-4 max-lg:!gap-[45px] sm:px-16 lg:px-[9.72vw]`}
          style={sectionGapStyle(s.appearance, gapDefault('lg', false), true)}
        >
          {(s.sectionTitle || s.introBody) && (
            // Title + intro column 584 @1440 (Figma 25:23969 / 261:47375). It
            // used to be one slide wide, which shrank with the 360 slides.
            <div className="order-1 w-full lg:order-2 lg:max-w-[40.56vw]">
              {s.sectionTitle && (
                <h2
                  className={`text-left ${csSectionTitle()} ${light ? 'text-white' : ''}`}
                >
                  {s.sectionTitle}
                </h2>
              )}
              {s.introBody?.length ? (
                <CaseStudyProse
                  value={s.introBody}
                  className={`mt-4 ${csBodyText()} ${light ? 'text-white' : ''}`}
                />
              ) : null}
            </div>
          )}
          {images.length > 0 && (
            <div className="order-2 lg:order-1">
              <ArtifactSlider
                images={lightboxImages.length ? lightboxImages : images}
                scrollContainer={scrollContainer}
                gutter={false}
                gap={artifactGap}
                gapVw={artifactGapVw}
                light={light}
              />
            </div>
          )}
        </div>
      </section>
    )
  }

  // Galderma coverflow: title above the 5-up center slider on phones; on
  // desktop the copy sits under the slides, bottom left (QA G2, Nov 25 —
  // Figma 1015:22317: x 60, 616 wide @1440; the 1440 place stays above 1440).
  // Studio "Slider style: Cards" → Life of a Miner card slider (Figma 618:21805).
  const cards = s.sliderStyle === 'cards'
  return (
    <section
      data-cs-stretch
      // Cards slider: its own phone padding (globals.css, mobile QA R15).
      data-cs-m={cards ? 'cards' : undefined}
      className={`flex flex-col justify-center ${SECTION_GAP_CLASS}`}
      {...cursorInvertAttrs(light)}
      style={{
        ...flexSectionStyle(s.appearance, true, 'md', '#171717', true),
        ...sectionGapStyle(s.appearance, gapDefault('lg', false), true),
      }}
    >
      {(s.sectionTitle || s.introBody) && (
        <div
          className={
            cards
              ? csShell()
              : 'mx-auto w-full px-5 sm:px-8 lg:order-2 lg:mr-0 lg:ml-[max(4.17vw,calc(50%-660px))] lg:w-[min(42.78vw,616px)] lg:px-0'
          }
        >
          {s.sectionTitle && <Label light={light}>{s.sectionTitle}</Label>}
          <CaseStudyProse
            value={s.introBody}
            className={`mt-3 ${csBodyText()} ${light ? 'text-white' : ''}`}
          />
        </div>
      )}
      {images.length > 0 &&
        (cards ? (
          <>
            <CardSlider images={images} light={light} onExpand={setCardLightbox} />
            {cardLightbox !== null && (
              <ArtifactLightbox
                images={lightboxImages.length ? lightboxImages : images}
                index={cardLightbox}
                onIndex={setCardLightbox}
                onClose={() => setCardLightbox(null)}
                scrollContainer={scrollContainer}
              />
            )}
          </>
        ) : (
          <CenterSlider
            images={images}
            lightboxImages={lightboxImages.length ? lightboxImages : images}
            scrollContainer={scrollContainer}
            light={light}
          />
        ))}
    </section>
  )
}

// Motion Showcase ("Key Product Experiences"): stacked labelled device rows (Coral),
// featured centred device band (Census — Figma 2229:30253), or cross-functional
// triptych (AR Handbook — Figma 4152:122925 / 4152:125655).
const MOTION_BG = '#52747e'

type ViewMorePopupPageContent = {
  _key?: string
  popupKicker?: string
  popupTitle?: string
  popupBody?: PortableTextBlock[]
  popupTabs?: DeviceTab[]
}

function ViewMoreDeviceTabsModal({
  open,
  onClose,
  projectName,
  fallbackLabel,
  pages,
  popupAppearance: popupApp,
  popupItemsBeforeViewMore = 4,
  popupLoadMoreLabel = 'Load More',
  popupLoadLessLabel = 'Load Less',
}: {
  open: boolean
  onClose: () => void
  projectName: string
  fallbackLabel: string
  pages: ViewMorePopupPageContent[]
  popupAppearance?: Appearance
  popupItemsBeforeViewMore?: number
  popupLoadMoreLabel?: string
  popupLoadLessLabel?: string
}) {
  const [pageIndex, setPageIndex] = useState(0)

  useEffect(() => {
    if (open) setPageIndex(0)
  }, [open])

  const activePages = pages.filter(
    p =>
      p.popupBody?.length ||
      (p.popupTabs ?? []).some(t => (t.items?.length ?? 0) > 0),
  )
  if (!activePages.length) return null

  const page = activePages[pageIndex] ?? activePages[0]
  const popupTabs = page.popupTabs ?? []
  const popupTitleExplicit = page.popupTitle?.trim()
  const popupHeadline =
    popupTitleExplicit ||
    (page.popupBody?.length ? fallbackLabel : undefined)
  const popupShellLabel = popupHeadline ?? fallbackLabel

  const totalPages = activePages.length
  const prev = () =>
    setPageIndex(i => (i - 1 + totalPages) % totalPages)
  const next = () => setPageIndex(i => (i + 1) % totalPages)

  return (
    <PopupShell
      open={open}
      onClose={onClose}
      label={popupShellLabel}
      crumbs={[
        { label: 'Work', href: '/work' },
        { label: projectName },
      ]}
      cardClassName="bg-white"
      bodyClassName="min-h-0 flex-1 overflow-y-auto overscroll-contain reckless-prose"
      footerClassName="reckless-prose"
      footer={
        totalPages > 1 ? (
          <div className="flex w-full max-w-[620px] items-center justify-between">
            <PopupPagerButton onClick={prev}>{'< Previous'}</PopupPagerButton>
            <PopupDots
              className="flex"
              count={totalPages}
              active={pageIndex}
              onSelect={setPageIndex}
              labelFor={i =>
                activePages[i]?.popupTitle?.trim() ||
                `${fallbackLabel} ${i + 1}`
              }
            />
            <PopupPagerButton onClick={next}>{'Next >'}</PopupPagerButton>
          </div>
        ) : undefined
      }
    >
      <DeviceTabsViewMorePopupBody
        popupApp={popupApp}
        popupHeadline={popupHeadline}
        popupBody={page.popupBody}
        popupTabs={popupTabs}
        popupInitial={popupItemsBeforeViewMore}
        popupLoadMore={popupLoadMoreLabel}
        popupLoadLess={popupLoadLessLabel}
        tileShadow
      />
    </PopupShell>
  )
}

/** A motion item with nothing to show (no image, video, poster or embed) — e.g.
 *  an old image slot left next to a new video. Census, Nov 5–19: its tablet row
 *  [empty, video] pushed the band into the old stacked layout (huge phone,
 *  small tablet). Empty items don't count for the layout and don't render. */
function motionItemHasMedia(it: MediaItem) {
  return Boolean(it.image || it.videoFile || it.videoUrl || it.posterImage || it.embedUrl)
}

function MotionShowcaseBlock({
  section: raw,
  projectSlug,
  projectName,
}: {
  section: Of<'motionShowcase'>
  projectSlug?: string
  projectName?: string
}) {
  const cleanRows = (raw.rows ?? []).map(r =>
    r.items?.every(motionItemHasMedia) === false
      ? { ...r, items: r.items.filter(motionItemHasMedia) }
      : r,
  )
  const s = cleanRows.some((r, i) => r !== raw.rows?.[i])
    ? { ...raw, rows: cleanRows }
    : raw
  const layoutRaw = s.layoutVariant ?? 'stacked'
  // One device per row = Coral's KPE layout (Coral; Experian since Saqib's
  // Oct 25 videos). Rows with several devices keep the old stacked band.
  const rows = s.rows ?? []
  const oneDevicePerRow =
    rows.length > 0 && rows.every(r => (r.items?.length ?? 0) <= 1)
  const layout =
    layoutRaw === 'stacked' && oneDevicePerRow ? 'mobileFlowStack' : layoutRaw
  if (layout === 'phoneRow') {
    return <MotionShowcasePhoneRowBand section={s} />
  }
  if (layout === 'featured') {
    return (
      <MotionShowcaseFeaturedBand section={s} projectSlug={projectSlug} />
    )
  }
  if (layout === 'crossFunctional') {
    return (
      <MotionShowcaseCrossFunctionalBand
        section={s}
        projectName={projectName ?? 'Case Study'}
      />
    )
  }
  if (layout === 'mobileFlowStack') {
    return <MotionShowcaseMobileFlowStackBand section={s} />
  }
  return <MotionShowcaseStackedBand section={s} />
}

/** §07 phoneRow — three full-frame phones + intro (Figma DVA 4001:76397 / 4001:79990). */
function MotionShowcasePhoneRowBand({
  section: s,
}: {
  section: Of<'motionShowcase'>
}) {
  const row = s.rows?.[0]
  const items = (row?.items ?? []).filter(
    it => it.image || it.videoFile || it.videoUrl,
  )
  const lightText = bandUsesLightText(s.appearance)
  const textClass = lightText ? 'text-white' : 'text-black'
  const titleMb =
    typeof s.titleMarginBottom === 'number' && s.titleMarginBottom >= 0
      ? s.titleMarginBottom
      : MOTION_SHOWCASE_BAND_DEFAULTS.titleMarginBottom
  const titleMbLg =
    typeof s.titleMarginBottomDesktop === 'number' &&
    s.titleMarginBottomDesktop >= 0
      ? s.titleMarginBottomDesktop
      : MOTION_SHOWCASE_BAND_DEFAULTS.titleMarginBottomDesktop
  const [lg, setLg] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const sync = () => setLg(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  const titleMargin = lg ? titleMbLg : CS_M_MEDIA_GAP
  const d = MOTION_PHONE_ROW_DEFAULTS

  if (!items.length) return null

  return (
    <section
      className={`${csBandGutter()}`}
      style={{
        ...sectionStyle(s.appearance, true, 'lg', '#999999', lightText),
        justifyContent: 'flex-start',
      }}
    >
      {s.sectionTitle && (
        <h2
          className={`text-center ${csSectionTitle()} ${textClass}`}
          style={{ marginBottom: titleMargin }}
        >
          {s.sectionTitle}
        </h2>
      )}

      {/* Mobile — 2+1 grid (Figma 4001:79990). */}
      <div
        className="mx-auto grid w-full grid-cols-2 lg:hidden"
        style={{
          maxWidth: d.mobileMaxWidth,
          columnGap: d.mobileColumnGap,
          rowGap: d.mobileRowGap,
        }}
      >
        {items.map((it, itemIndex) => (
          <PhoneRowMedia
            key={it._key ?? `phone-row-m-${itemIndex}`}
            item={it}
            phoneHeight={d.phoneHeightMobile}
            className="min-w-0"
            appearance={s.appearance}
          />
        ))}
      </div>

      {/* Desktop — centred phone strip + intro under the right mockup
          (Figma 4002:86609 / 4001:76571). */}
      <div
        className="mx-auto hidden w-full overflow-visible lg:block"
        style={{ maxWidth: d.bandMaxWidth }}
      >
        <div
          className="flex items-stretch justify-center"
          style={{ gap: d.columnGap, height: d.phoneHeightDesktop }}
        >
          {items.map((it, itemIndex) => (
            <PhoneRowMedia
              key={it._key ?? `phone-row-d-${itemIndex}`}
              item={it}
              phoneHeight={d.phoneHeightDesktop}
              className="min-w-0 flex-1"
              appearance={s.appearance}
            />
          ))}
        </div>
        {s.intro?.length ? (
          <div
            className={`text-left ${textClass}`}
            style={{
              marginTop: d.introMarginTopDesktop,
              marginLeft: d.introOffsetLeft,
              width: d.introMaxWidth,
            }}
          >
            <CaseStudyProse value={s.intro} className={csBodyText()} />
          </div>
        ) : null}
      </div>

      {s.intro?.length ? (
        <div
          className={`mx-auto w-full text-left lg:hidden ${textClass}`}
          style={{
            marginTop: d.introMarginTopMobile,
            maxWidth: d.mobileMaxWidth,
          }}
        >
          <CaseStudyProse value={s.intro} className={csBodyText()} />
        </div>
      ) : null}
    </section>
  )
}

function PhoneRowMedia({
  item,
  phoneHeight,
  className = '',
  appearance,
}: {
  item: MediaItem
  phoneHeight: number
  className?: string
  appearance?: Appearance
}) {
  const videoPoster = item.posterImage
  const videoSrc =
    typeof item.videoFile === 'string'
      ? item.videoFile
      : item.mediaType === 'video' && item.videoFile
        ? String(item.videoFile)
        : undefined
  const frame = motionRadiusFrame(
    motionRadiusPair(appearance, MOTION_RADIUS_SCALE.stacked),
  )
  const frameClass = `flex min-h-0 justify-center ${className}`
  /** Fixed px height — shorter PNGs scale up; width follows aspect ratio. */
  const mediaStyle = {
    height: phoneHeight,
    width: 'auto' as const,
    ...frame.style,
  }
  const mediaClass = `block w-auto ${frame.className}`
  if (videoSrc) {
    return (
      <div className={frameClass}>
        <CsOverviewVideo
          src={videoSrc}
          poster={videoPoster}
          showFrame={false}
          className={mediaClass}
          style={mediaStyle}
        />
      </div>
    )
  }
  if (item.image) {
    return (
      <div className={frameClass}>
        {/* eslint-disable-next-line @next/next/no-img-element -- case-study art */}
        <img
          src={item.image}
          alt={item.caption || ''}
          className={mediaClass}
          style={mediaStyle}
        />
      </div>
    )
  }
  return null
}

/** §07 crossFunctional — AR Handbook teal triptych (Figma 4152:122925 / 4152:125655). */
function MotionShowcaseCrossFunctionalBand({
  section: s,
  projectName,
}: {
  section: Of<'motionShowcase'>
  projectName: string
}) {
  const [popupOpen, setPopupOpen] = useState(false)
  const rows = (s.rows ?? []).slice(0, 3)
  const d = MOTION_CROSS_FUNCTIONAL_DEFAULTS
  const lightText = bandUsesLightText(s.appearance)
  const textClass = lightText ? 'text-white' : 'text-black'
  const viewMore = csExpandLabel(s.viewMoreLabel)
  const popupPages = s.viewMorePopups ?? []
  const hasPopup = popupPages.some(
    p =>
      p.popupBody?.length ||
      (p.popupTabs ?? []).some(t => (t.items?.length ?? 0) > 0),
  )
  const fallbackLabel =
    s.sectionTitle?.trim() || 'Cross Functional Experiences'
  const titleMbMobile =
    typeof s.titleMarginBottom === 'number' && s.titleMarginBottom >= 0
      ? s.titleMarginBottom
      : d.titleMarginBottomMobile
  const titleMbDesktop =
    typeof s.titleMarginBottomDesktop === 'number' &&
    s.titleMarginBottomDesktop >= 0
      ? s.titleMarginBottomDesktop
      : d.titleMarginBottomDesktop
  const [lg, setLg] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const sync = () => setLg(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  const titleMargin = lg ? titleMbDesktop : CS_M_MEDIA_GAP
  if (!rows.length) return null

  return (
    <>
      <section
        className="w-full max-w-full overflow-x-hidden"
        style={sectionStyle(s.appearance, true, 'lg', MOTION_BG, lightText)}
      >
      {s.sectionTitle && (
        <h2
          className={`text-center ${csSectionTitle()} ${csBandGutter()} ${textClass}`}
          style={{ marginBottom: titleMargin }}
        >
          {s.sectionTitle}
        </h2>
      )}

      {/* Mobile — Figma 4152:125655: centred phone, full-width tablet/RealWear + captions. */}
      <div
        className={`flex w-full flex-col lg:hidden ${csBandGutter()}`}
        style={{ gap: d.mobileStackGap }}
      >
        {rows.map((row, i) => (
          <CrossFunctionalRowStack
            key={row._key ?? `cross-functional-m-${i}`}
            row={row}
            textClass={textClass}
            captionGapPx={
              d.mobileCaptionGapPx[i] ??
              d.mobileCaptionGapPx[d.mobileCaptionGapPx.length - 1]
            }
            appearance={s.appearance}
          />
        ))}
      </div>

      {/* Desktop — Figma 4152:122925: full-bleed diagonal stagger (1440 canvas). */}
      <div className="relative hidden w-full max-w-none lg:block">
        <div
          className="relative w-full"
          style={{ aspectRatio: d.bandAspectRatio }}
        >
          {rows.map((row, i) => {
            const slot = d.slots[i] ?? d.slots[d.slots.length - 1]
            return (
              <div
                key={row._key ?? `cross-functional-d-${i}`}
                className="absolute flex flex-col"
                style={{
                  left: slot.left,
                  top: slot.top,
                  width: slot.width,
                  maxWidth: slot.width,
                  zIndex: slot.zIndex,
                }}
              >
                <CrossFunctionalDeviceMedia row={row} appearance={s.appearance} />
                {(row.label || row.caption) && (
                  // Israel's Final QA (AR row 109, Nov 27): captions like the
                  // Experian / Coral KPE ones — 13 px uppercase label, body-tier
                  // text 8 below (`MotionRowMobileItemStack`). Figma AR 6:50646 /
                  // 6:51081: the caption box is 454 wide at every device (wider
                  // than the phone, so it overflows the phone's slot).
                  <div
                    className={textClass}
                    style={{
                      width: `min(${slot.captionMaxWidth}px, ${(slot.captionMaxWidth / 14.4).toFixed(3)}vw)`,
                      marginTop: `${slot.captionGapVw}vw`,
                    }}
                  >
                    {row.label && (
                      <p className={`text-[13px] font-normal uppercase leading-[1.2] ${CS_M_TITLE} max-lg:!normal-case max-lg:!font-normal`}>
                        {row.label}
                      </p>
                    )}
                    {row.caption && (
                      <p className={`${csBodyText()} ${row.label ? 'mt-2' : ''}`}>
                        {row.caption}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

        {hasPopup ? (
          <div className={`${csBandGutter()} flex justify-center pb-12 pt-10 lg:pb-16 lg:pt-14`}>
            <button
              type="button"
              data-cursor="hover"
              onClick={() => setPopupOpen(true)}
              className={`font-grotesk shrink-0 normal-case leading-none underline underline-offset-4 transition-opacity hover:opacity-80 ${csUiText()} xl:text-[1.46vw] ${CS_M_EXPAND_BTN} ${textClass}`}
            >
              {viewMore}
            </button>
          </div>
        ) : null}
      </section>

      {hasPopup ? (
        <ViewMoreDeviceTabsModal
          open={popupOpen}
          onClose={() => setPopupOpen(false)}
          projectName={projectName}
          fallbackLabel={fallbackLabel}
          pages={popupPages}
          popupAppearance={s.popupAppearance}
          popupItemsBeforeViewMore={s.popupItemsBeforeViewMore}
          popupLoadMoreLabel={csLoadMoreLabel(s.popupLoadMoreLabel)}
          popupLoadLessLabel={csCollapseLabel(s.popupLoadLessLabel)}
        />
      ) : null}
    </>
  )
}

function CrossFunctionalRowStack({
  row,
  textClass,
  captionGapPx,
  appearance,
}: {
  row: MotionRow
  textClass: string
  captionGapPx: number
  appearance?: Appearance
}) {
  return (
    <div className="flex w-full flex-col">
      <CrossFunctionalDeviceMedia row={row} mobile appearance={appearance} />
      {(row.label || row.caption) && (
        <div
          className={`w-full text-left ${textClass}`}
          style={{ marginTop: captionGapPx }}
        >
          {row.label && (
            <p className={`text-[14px] font-normal leading-[1.2] ${CS_M_TITLE} max-lg:!font-normal`}>{row.label}</p>
          )}
          {row.caption && (
            <p className={`mt-1 text-[14px] font-normal leading-[1.2] ${CS_M_BODY} max-lg:!mt-2.5`}>
              {row.caption}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

function CrossFunctionalDeviceMedia({
  row,
  mobile = false,
  appearance,
}: {
  row: MotionRow
  mobile?: boolean
  appearance?: Appearance
}) {
  const item = (row.items ?? []).find(
    it => it.image || it.videoFile || it.videoUrl,
  )
  if (!item) return null
  const device = row.device ?? 'mobile'
  // Mobile: phone / tablet centred at Coral KPE sizes; RealWear / desktop full width.
  const mobileMax = !mobile
    ? undefined
    : device === 'mobile'
      ? MOTION_CROSS_FUNCTIONAL_DEFAULTS.mobilePhoneMaxWidth
      : device === 'tablet'
        ? MOTION_CROSS_FUNCTIONAL_DEFAULTS.mobileTabletMaxWidth
        : undefined
  const frameClass = mobileMax ? 'mx-auto w-full' : 'w-full'
  const frameStyle = mobileMax ? { maxWidth: mobileMax } : undefined
  const shadowClass =
    'drop-shadow-[0_2px_17px_rgba(0,0,0,0.25)] lg:drop-shadow-[0_10px_16px_rgba(0,0,0,0.18)]'
  const videoPoster = item.posterImage || row.posterImage
  const videoSrc =
    typeof item.videoFile === 'string'
      ? item.videoFile
      : item.mediaType === 'video' && item.videoFile
        ? String(item.videoFile)
        : undefined
  const radius = motionRadiusFrame(
    motionRadiusPair(appearance, MOTION_RADIUS_SCALE.stacked),
  )
  const mediaClass = `block h-auto w-full ${radius.className}`
  const mediaStyle = radius.style
  if (videoSrc) {
    return (
      <div
        className={`${frameClass} ${shadowClass}`}
        style={frameStyle}
      >
        <CsOverviewVideo
          src={videoSrc}
          poster={videoPoster}
          showFrame={false}
          className={mediaClass}
          style={mediaStyle}
        />
      </div>
    )
  }
  if (item.image) {
    return (
      <div
        className={`${frameClass} ${shadowClass}`}
        style={frameStyle}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- case-study art */}
        <img
          src={item.image}
          alt={row.label || row.caption || ''}
          className={mediaClass}
          style={mediaStyle}
        />
      </div>
    )
  }
  return null
}

function MotionShowcaseFeaturedBand({
  section: s,
  projectSlug,
}: {
  section: Of<'motionShowcase'>
  projectSlug?: string
}) {
  const row = s.rows?.[0]
  if (!row) return null
  const items = row.items ?? []
  const captionAlign = row.captionAlign ?? 'left'
  const titleMb =
    typeof s.titleMarginBottom === 'number' && s.titleMarginBottom >= 0
      ? s.titleMarginBottom
      : MOTION_SHOWCASE_BAND_DEFAULTS.titleMarginBottom
  const mobile =
    projectSlug === '2020-us-census-benefit-calculator'
      ? MOTION_FEATURED_MOBILE_CENSUS_DEFAULTS
      : MOTION_FEATURED_MOBILE_DEFAULTS
  // "Below device" = the Final Cleanup intro band (FDE): bold heading, body
  // runs the full 616 column instead of the old 353 cap.
  const captionBelow = captionAlign === 'below'
  const captionInset = featuredCaptionInset(
    captionAlign === 'right' ? 'right' : captionBelow ? 'below' : 'left',
  )
  // FAS CLOSING row 6 (Dec 4): Studio text colour reaches the text (inherited
  // from the band; FDE stores #000000 = unchanged). Empty: black on a light
  // band (today), white on a dark one.
  const textClass = colorToCss(s.appearance?.textColor)
    ? ''
    : bandUsesLightText(s.appearance)
      ? 'text-white'
      : 'text-black'
  return (
    // Mobile: the title's 50px margin is the only gap (Coral KPE = 50), not 50 + gap-6.
    <section
      className={`relative flex flex-col ${SECTION_GAP_CLASS} max-lg:gap-0 ${csBandGutter()} max-lg:px-6`}
      style={flexSectionStyle(
        s.appearance,
        true,
        'lg',
        MOTION_FEATURED_BAND_DEFAULTS.backgroundColor,
      )}
    >
      {s.sectionTitle && (
        <h2
          className={`text-center max-lg:!mb-[50px] ${csSectionTitle()} ${textClass}`}
          style={{ marginBottom: titleMb }}
        >
          {s.sectionTitle}
        </h2>
      )}
      {/* Mobile — Figma 3928:49325 / 3999:55762: centred phone + full-width caption below */}
      <div
        className="mx-auto flex w-full flex-col items-center lg:hidden"
        style={{
          maxWidth: mobile.contentMaxWidth,
          gap: mobile.stackGap,
        }}
      >
        {items.length > 0 && (
          <div
            className="drop-shadow-[0_2.335px_17.101px_rgba(0,0,0,0.25)]"
            style={{ width: mobile.mockupWidth, maxWidth: mobile.mockupWidth }}
          >
            {items.map((it, itemIndex) => (
              <FeaturedDeviceMedia
                key={it._key ?? `featured-mobile-${itemIndex}`}
                item={it}
                poster={row.posterImage}
                appearance={s.appearance}
              />
            ))}
          </div>
        )}
        {(row.label || row.caption) && (
          <div className={`w-full ${textClass}`}>
            {row.label && (
              <p className={`text-[14px] font-normal uppercase leading-[1.03] ${CS_M_TITLE} max-lg:!normal-case max-lg:!font-normal`}>
                {row.label}
              </p>
            )}
            {row.caption && (
              <p className={`mt-[21px] text-[16px] font-normal leading-[1.05] ${CS_M_BODY} max-lg:!mt-2.5`}>
                {row.caption}
              </p>
            )}
          </div>
        )}
      </div>
      {/* Desktop — Figma 2229:30253: centred phone + bottom inset caption */}
      <div className="hidden w-full lg:block">
        {items.length > 0 && (
          <div className="flex justify-center pt-2 pb-0">
            <div
              className="drop-shadow-[0_4px_26px_rgba(0,0,0,0.25)]"
              // Coral KPE phone size (MOTION_MOBILE_FLOW_STACK, Saqib Oct 26).
              style={{
                width: '100%',
                maxWidth: MOTION_MOBILE_FLOW_STACK.phoneMaxWidthDesktopPx,
              }}
            >
              {items.map((it, itemIndex) => (
                <FeaturedDeviceMedia
                  key={it._key ?? `featured-desktop-${itemIndex}`}
                  item={it}
                  poster={row.posterImage}
                  appearance={s.appearance}
                />
              ))}
            </div>
          </div>
        )}
        {(row.label || row.caption) && (
          <div
            className={`w-full pb-[min(51px,8%)] pt-8 ${textClass} ${captionBelow ? '' : csShell('!px-0')}`}
          >
            <div className="text-left" style={captionInset}>
              {row.label && (
                <p className={`text-[20px] ${captionBelow ? 'font-bold' : 'font-normal'} capitalize leading-normal`}>
                  {row.label}
                </p>
              )}
              {row.caption && (
                <p className={`mt-2.5 ${captionBelow ? '' : 'max-w-[353px]'} ${csBodyText()}`}>
                  {row.caption}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

function FeaturedDeviceMedia({
  item,
  poster,
  appearance,
}: {
  item: MediaItem
  poster?: string
  appearance?: Appearance
}) {
  const frame = motionRadiusFrame(
    motionRadiusPair(appearance, MOTION_RADIUS_SCALE.featured),
  )
  const videoPoster = item.posterImage || poster
  const videoSrc =
    typeof item.videoFile === 'string'
      ? item.videoFile
      : item.mediaType === 'video' && item.videoFile
        ? String(item.videoFile)
        : undefined
  if (videoSrc) {
    return (
      <CsOverviewVideo
        src={videoSrc}
        poster={videoPoster}
        showFrame={false}
        className={`block h-auto w-full ${frame.className}`}
        style={frame.style}
      />
    )
  }
  if (item.image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- case-study art
      <img
        src={item.image}
        alt={item.caption || ''}
        className={`block h-auto w-full ${frame.className}`}
        style={frame.style}
      />
    )
  }
  return null
}

/** Coral KPE — one phone + one tablet. Mobile `4551:31510`; desktop `4556:37938`. */
function MotionShowcaseMobileFlowStackBand({
  section: s,
}: {
  section: Of<'motionShowcase'>
}) {
  const rows = s.rows ?? []
  const light = isLight(s.appearance)
  const onDark = light ? 'text-[#e3e3db]' : ''
  const textClass = light ? onDark : 'text-black'
  const titleMb =
    typeof s.titleMarginBottom === 'number' && s.titleMarginBottom >= 0
      ? s.titleMarginBottom
      : MOTION_MOBILE_FLOW_STACK.titleMarginBottomMobile
  const titleMbLg =
    typeof s.titleMarginBottomDesktop === 'number' &&
    s.titleMarginBottomDesktop >= 0
      ? s.titleMarginBottomDesktop
      : MOTION_MOBILE_FLOW_STACK.titleMarginBottomDesktop
  const introMb =
    typeof s.introMarginBottom === 'number' && s.introMarginBottom >= 0
      ? s.introMarginBottom
      : MOTION_SHOWCASE_BAND_DEFAULTS.introMarginBottom
  const [lg, setLg] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const sync = () => setLg(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  const titleMargin = lg ? titleMbLg : CS_M_MEDIA_GAP
  if (!rows.length) return null

  return (
    <section
      className={`${csBandGutter()}`}
      style={{
        ...bandStyle(s.appearance, MOTION_BG),
        // Title 70 below the top (END DESIGN Coral / Census); Studio wins when set.
        ...sectionPadStyle(
          s.appearance,
          {
            paddingTop: MOTION_MOBILE_FLOW_STACK.bandPaddingTopDesktopPx,
            paddingBottom: MOTION_MOBILE_FLOW_STACK.bandPaddingBottomDesktopPx,
          },
          true,
        ),
      }}
    >
      {s.sectionTitle && (
        <h2
          className={`text-center ${csSectionTitle()} ${light ? onDark : ''}`}
          style={{ marginBottom: titleMargin }}
        >
          {s.sectionTitle}
        </h2>
      )}
      {s.intro && (
        <div
          className={`mx-auto max-w-[min(720px,100%)] max-lg:mx-0 max-lg:max-w-none max-lg:text-left lg:text-center ${csShell('!px-0')} ${onDark}`}
          style={{ marginBottom: introMb }}
        >
          <CaseStudyProse value={s.intro} className={csBodyText()} />
        </div>
      )}

      <div
        className="flex w-full flex-col lg:hidden"
        style={{ gap: MOTION_MOBILE_FLOW_STACK.betweenRowsGapPx }}
      >
        {rows.map((row, i) => (
          <MotionRowMobileItemStack
            key={row._key ?? `motion-flow-m-${i}`}
            row={row}
            textClass={textClass}
            appearance={s.appearance}
          />
        ))}
      </div>

      {/* Full band width (out of the 48px gutter): the columns are placed in vw
          from the band edge (QA X2, Nov 25 — see MotionRowMobileItemStack).
          Above 1440 the columns stop growing: the 1440 layout, centred. */}
      <div className="hidden lg:-mx-12 lg:block">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col">
          {rows.map((row, i) => (
            // Rows overlap (−72) only from 1280: at 1024–1279 the phone and laptop
            // columns meet, so the laptop covered the end of the phone caption
            // (Census QA #21, Nov 25 — Census, Coral, Experian, DVA, OC Navigator).
            <div
              key={row._key ?? `motion-flow-d-${i}`}
              className={i === 0 ? undefined : 'xl:mt-[var(--cs-kpe-row-gap)]'}
              style={
                i === 0
                  ? undefined
                  : {
                      ['--cs-kpe-row-gap' as string]: `${MOTION_MOBILE_FLOW_STACK.betweenRowsGapDesktopPx}px`,
                    }
              }
            >
              <MotionRowMobileItemStack
                row={row}
                textClass={textClass}
                appearance={s.appearance}
                desktop
                align={rows.length === 1 ? 'center' : i % 2 === 1 ? 'end' : 'start'}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/** width / height of a motion row's first asset: the video's size read on the
 *  server (VideoSizeContext), else the `-WxH` of its image / poster URL, else
 *  (`probe` only — a server read that missed its time budget) the video's
 *  metadata in the browser. Undefined until known. */
function useMotionItemAspect(
  item: MediaItem | undefined,
  rowPoster: string | undefined,
  probe: boolean,
) {
  const sizes = useContext(VideoSizeContext)
  const src = typeof item?.videoFile === 'string' ? item.videoFile : undefined
  const known = src ? sizes[src] : undefined
  let aspect = known ? known[0] / known[1] : undefined
  if (aspect === undefined) {
    for (const url of [item?.image, item?.posterImage, rowPoster]) {
      const { width, height } = sanityUrlImageSize(url)
      if (width && height) {
        aspect = width / height
        break
      }
    }
  }
  const metaAspect = useVideoAspect(
    probe && aspect === undefined ? src : undefined,
  )
  return aspect ?? metaAspect
}

/** One motion row — first device only, caption under it (mobileFlowStack). */
function MotionRowMobileItemStack({
  row,
  textClass,
  appearance,
  desktop = false,
  align = 'center',
}: {
  row: MotionRow
  textClass: string
  appearance?: Appearance
  desktop?: boolean
  align?: 'center' | 'start' | 'end'
}) {
  const first = row.items?.[0]
  const device = row.device ?? 'mobile'
  const d = MOTION_MOBILE_FLOW_STACK
  // Desktop: a landscape screen (laptop / desktop motion) gets Figma's 632 from
  // the band's centre, caption 632 (Israel's Final QA rows 77 / 97, Nov 26 —
  // Census, OC Navigator). Phones and portrait tablets (Coral) are unchanged.
  const aspect = useMotionItemAspect(
    first,
    row.posterImage,
    desktop && device !== 'mobile',
  )
  const wideScreen =
    desktop && device !== 'mobile' && aspect !== undefined && aspect > 1
  // 632 @1440, scaling below it so the columns keep their gap at 1280 (fixed
  // 632 left 8 px to the phone caption there).
  const wideMax = `min(${d.screenMaxWidthDesktopPx}px, ${d.screenWidthDesktopVw}vw)`
  const mediaMax = desktop
    ? device === 'mobile'
      ? d.phoneMaxWidthDesktopPx
      : d.tabletMaxWidthDesktopPx
    : device === 'mobile'
      ? d.phoneMaxWidthPx
      : d.tabletMaxWidthPx
  // Captions span the item column, not the device: mobile 301 (device
  // centered above), desktop 488 / 515 (device left-aligned in the item).
  // Desktop columns — Figma Final Cleanup, same on Coral 1:3678, Experian and
  // DVA (QA X2, Nov 25): left items at x 82 (5.69vw); right items in a 515 box
  // from x 853 (59.24vw), device at the box's left. Was a 1304 shell from x 68
  // with the right item right-aligned (phone x 884 in 488). The right box keeps
  // ≥ 5vw to the band edge (= 853 at 1440), so it never runs off narrower
  // windows; below 1280 the rows stack (Census QA #21), so the columns may
  // overlap horizontally there without touching. Above 1440 the values stop at
  // their 1440 px (82 / 72) inside the centred 1440 box (Xian, Nov 25).
  const rightColumn = desktop && align === 'end'
  const captionMax = desktop
    ? rightColumn
      ? d.captionMaxWidthDesktopTabletPx
      : device === 'mobile'
        ? d.captionMaxWidthDesktopPhonePx
        : d.captionMaxWidthDesktopTabletPx
    : d.captionMaxWidthPx
  // A landscape screen's caption spans the screen (Figma: both 632).
  const itemMax = wideScreen ? wideMax : Math.max(mediaMax, captionMax)
  const rowAlign = !desktop
    ? 'mx-auto'
    : align === 'end'
      ? wideScreen
        ? // Screen box from x 720 (50vw, 720 max inside the 1440 box), same
          // ≥ 5vw (72 max) to the band edge as the 515 box below.
          'lg:ml-[min(50vw,720px,calc(100%-min(632px,43.89vw)-min(5vw,72px)))]'
        : 'lg:ml-[min(59.24vw,calc(100%-515px-min(5vw,72px)))]'
      : align === 'start'
        ? 'lg:ml-[min(5.69vw,82px)]'
        : 'mx-auto'
  return (
    <div className="w-full">
      <div className={`w-full ${rowAlign}`} style={{ maxWidth: itemMax }}>
      {first && (
        <div
          className={`w-full drop-shadow-[0_2px_17px_rgba(0,0,0,0.25)] ${desktop ? '' : 'mx-auto'}`}
          style={{ maxWidth: wideScreen ? wideMax : mediaMax }}
        >
          <DeviceMedia item={first} poster={row.posterImage} device={device} />
        </div>
      )}
      {(row.label || row.caption) && (
        <div
          className={`w-full text-left ${textClass}`}
          style={{
            marginTop: desktop
              ? device === 'mobile'
                ? d.captionMarginTopDesktopPx
                : d.captionMarginTopDesktopTabletPx
              : d.captionMarginTopPx,
          }}
        >
          {row.label && (
            <p className={`text-[13px] font-normal uppercase leading-[1.2] ${CS_M_TITLE} max-lg:!normal-case max-lg:!font-normal`}>
              {row.label}
            </p>
          )}
          {row.caption && (
            // Body tier on every breakpoint (19 mobile / 22 desktop, light) —
            // Israel #2530: KPE captions "the same size as" body text.
            <p className={`${csBodyText()} ${row.label ? 'mt-2' : ''}`}>
              {row.caption}
            </p>
          )}
        </div>
      )}
      </div>
    </div>
  )
}

function MotionShowcaseStackedBand({
  section: s,
}: {
  section: Of<'motionShowcase'>
}) {
  const rows = s.rows ?? []
  const light = isLight(s.appearance)
  const onDark = light ? 'text-[#e3e3db]' : ''
  const titleMb =
    typeof s.titleMarginBottom === 'number' && s.titleMarginBottom >= 0
      ? s.titleMarginBottom
      : MOTION_SHOWCASE_BAND_DEFAULTS.titleMarginBottom
  const titleMbLg =
    typeof s.titleMarginBottomDesktop === 'number' &&
    s.titleMarginBottomDesktop >= 0
      ? s.titleMarginBottomDesktop
      : MOTION_SHOWCASE_BAND_DEFAULTS.titleMarginBottomDesktop
  const introMb =
    typeof s.introMarginBottom === 'number' && s.introMarginBottom >= 0
      ? s.introMarginBottom
      : MOTION_SHOWCASE_BAND_DEFAULTS.introMarginBottom
  const [lg, setLg] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const sync = () => setLg(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  const titleMargin = lg ? titleMbLg : CS_M_MEDIA_GAP
  if (!rows.length) return null
  return (
    <section
      className={`${csBandGutter()}`}
      style={sectionStyle(s.appearance, true, 'lg', MOTION_BG)}
    >
      {s.sectionTitle && (
        <h2
          className={`text-center ${csSectionTitle()} ${light ? onDark : ''}`}
          style={{ marginBottom: titleMargin }}
        >
          {s.sectionTitle}
        </h2>
      )}
      {s.intro && (
        <div
          className={`mx-auto max-w-[min(720px,100%)] max-lg:mx-0 max-lg:max-w-none max-lg:text-left lg:text-center ${csShell('!px-0')} ${onDark}`}
          style={{ marginBottom: introMb }}
        >
          <CaseStudyProse value={s.intro} className={csBodyText()} />
        </div>
      )}
      <div
        className={`mx-auto flex max-w-[min(1280px,100%)] flex-col max-lg:!max-w-full ${SECTION_GAP_CLASS} ${csShell('!px-0')}`}
        style={{
          ...sectionGapStyle(s.appearance, gapDefault('lg', false), true),
          ...(!lg ? { gap: MOTION_STACKED_MOBILE.betweenRowsGapPx } : undefined),
        }}
      >
        {rows.map((row, i) => (
          <MotionRowView
            key={row._key ?? `motion-row-${i}`}
            row={row}
            alignRight={rows.length === 1 ? false : i % 2 === 1}
            centerRow={rows.length === 1}
            light={light}
            inheritTextColor={!!s.appearance?.textColor?.hex}
            appearance={s.appearance}
            stackedMobile
          />
        ))}
      </div>
    </section>
  )
}

function isCssWhite(css?: string): boolean {
  if (!css) return false
  const h = css.replace('#', '').toLowerCase()
  return h === 'fff' || h === 'ffffff'
}

/** Pre-rounded PNGs — no white matte (same as CE full-frame). Band shows through alpha. */
function motionStackedFrameFill(rowTileBg?: SanityColor): string | undefined {
  const css = colorToCss(rowTileBg)
  if (!css || isCssWhite(css)) return undefined
  return css
}

/** Studio tileBorderRadius is desktop (lg+). Unset/0 = pre-rounded PNG, no CSS clip. */
function motionRadiusPair(
  appearance: Appearance | undefined,
  scale: { desktop: number; mobile: number },
): { desktop: number; mobile: number } {
  const explicit = appearance?.tileBorderRadius
  if (typeof explicit !== 'number' || explicit <= 0) {
    return { desktop: 0, mobile: 0 }
  }
  const scaled = Math.round(explicit * (scale.mobile / scale.desktop))
  return {
    desktop: explicit,
    mobile: Math.min(explicit, Math.max(scaled, 1)),
  }
}

function motionRadiusFrame(pair: { desktop: number; mobile: number }): {
  className: string
  style?: CSSProperties
} {
  if (pair.desktop <= 0 && pair.mobile <= 0) return { className: '' }
  return {
    className:
      'overflow-hidden rounded-[var(--cs-motion-r)] max-lg:!rounded-[var(--cs-motion-r-m)]',
    style: {
      ['--cs-motion-r' as string]: `${pair.desktop}px`,
      ['--cs-motion-r-m' as string]: `${pair.mobile}px`,
    },
  }
}

function MotionRowView({
  row,
  alignRight,
  centerRow = false,
  light,
  inheritTextColor,
  appearance,
  stackedMobile = false,
}: {
  row: MotionRow
  alignRight: boolean
  centerRow?: boolean
  light: boolean
  inheritTextColor: boolean
  appearance?: Appearance
  stackedMobile?: boolean
}) {
  const items = row.items ?? []
  const device = row.device ?? 'mobile'
  const [lg, setLg] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const sync = () => setLg(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  const frameRadius = motionRadiusFrame(
    motionRadiusPair(appearance, MOTION_RADIUS_SCALE.stacked),
  )
  const captionColor = inheritTextColor ? '' : light ? 'text-[#e3e3db]' : 'text-black'
  const rowWidthDefault = MOTION_ROW_DEFAULTS.rowWidthPercent
  const rowWidth =
    typeof row.rowWidthPercent === 'number' && row.rowWidthPercent > 0
      ? row.rowWidthPercent
      : rowWidthDefault
  const itemGap =
    typeof row.itemGapPercent === 'number' && row.itemGapPercent >= 0
      ? row.itemGapPercent
      : MOTION_ROW_DEFAULTS.itemGapPercent
  const captionMt =
    typeof row.captionMarginTop === 'number' && row.captionMarginTop >= 0
      ? row.captionMarginTop
      : MOTION_ROW_DEFAULTS.captionMarginTop
  const captionMtMobile = stackedMobile
    ? MOTION_STACKED_MOBILE.captionMarginTopPx
    : captionMt
  const tileBg = motionStackedFrameFill(row.tileBackgroundColor)
  const rowWidthCss = lg ? `${rowWidth}%` : '100%'
  const deviceGapStyle = lg
    ? { gap: `${itemGap}%` }
    : stackedMobile
      ? { gap: MOTION_STACKED_MOBILE.deviceGapPx }
      : { gap: `${itemGap}%` }
  return (
    <div
      className={`flex w-full ${centerRow ? 'justify-center' : alignRight ? 'lg:justify-end' : 'lg:justify-start'}`}
    >
      <div
        className="w-full lg:max-w-[var(--cs-motion-row)]"
        style={{ ['--cs-motion-row' as string]: rowWidthCss }}
      >
        <div
          className={`flex w-full drop-shadow-[0_2px_2px_rgba(0,0,0,0.25)] lg:drop-shadow-[0_10px_16px_rgba(0,0,0,0.18)]`}
          style={deviceGapStyle}
        >
          {items.map((it, itemIndex) => (
            <div
              key={it._key ?? `motion-${itemIndex}`}
              className={`min-w-0 flex-1 ${frameRadius.className}`}
              style={{
                backgroundColor: tileBg ?? 'transparent',
                ...frameRadius.style,
              }}
            >
              <DeviceMedia
                item={it}
                poster={row.posterImage}
                device={device}
              />
            </div>
          ))}
        </div>
        {(row.label || row.caption) && (
          <div
            className={`w-full max-w-none text-left lg:max-w-[min(325px,100%)] ${captionColor}`}
            style={{ marginTop: lg ? captionMt : captionMtMobile }}
          >
            {row.label && (
              <p className={`text-[20px] font-normal capitalize leading-normal ${CS_M_TITLE} max-lg:!font-normal`}>
                {row.label}
              </p>
            )}
            {row.caption && (
              <p
                className={`${csBodyText()} ${
                  row.label ? 'mt-2.5' : 'mt-0'
                }`}
              >
                {row.caption}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function DeviceMedia({
  item,
  poster,
}: {
  item: MediaItem
  poster?: string
  device?: 'mobile' | 'tablet' | 'desktop'
}) {
  const videoPoster = item.posterImage || poster
  const videoSrc =
    typeof item.videoFile === 'string'
      ? item.videoFile
      : item.mediaType === 'video' && item.videoFile
        ? String(item.videoFile)
        : undefined
  if (videoSrc) {
    return (
      <CsOverviewVideo
        src={videoSrc}
        poster={videoPoster}
        showFrame={false}
        className="block h-auto w-full"
      />
    )
  }
  if (item.mediaType === 'video' && item.videoUrl) {
    return (
      <iframe
        src={item.videoUrl}
        title={item.caption || 'Animation'}
        className="block aspect-video w-full"
        allow="autoplay; encrypted-media"
        allowFullScreen
      />
    )
  }
  if (item.image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- case-study art
      <img
        src={item.image}
        alt={item.caption || ''}
        className="block h-auto w-full"
      />
    )
  }
  return null
}

// Project Highlights: 3×2 grid (Coral), one static board (Experian Boost
// Figma 3778:130432), or one rotating card (Memory Tubes Figma 600:32123).
function highlightFrameUrls(cell: HighlightCell): string[] {
  if (cell.frames?.length) return cell.frames
  if (cell.posterImage) return [cell.posterImage]
  return []
}

function isHighlightGifUrl(src: string) {
  return /\.gif($|[?#])/i.test(src)
}

function highlightCellIsGif(cell: HighlightCell, src?: string) {
  if (cell.videoMime && /gif/i.test(cell.videoMime)) return true
  if (cell.videoFilename && /\.gif$/i.test(cell.videoFilename)) return true
  return !!src && isHighlightGifUrl(src)
}

function highlightCellMotionSrc(cell: HighlightCell): string | undefined {
  return cell.videoFile || cell.videoUrl || undefined
}

function HighlightReelBlock({ section: s }: { section: Of<'highlightReel'> }) {
  const layout = s.layout ?? 'grid'
  const cells = s.cells ?? []
  const composite = layout === 'composite'
  if (composite) {
    if (!s.compositeImage) return null
  } else if (!cells.length) {
    return null
  }
  const single = layout === 'single'
  // Single + a video in an item → one video card (Vuforia Chalk, Israel row
  // 127). Memory Tubes / AR Handbook hold stills only → cross-fading card.
  const singleVideoCell = single
    ? cells.find(c => !!highlightCellMotionSrc(c))
    : undefined
  const gridGap =
    typeof s.gridGap === 'number' && s.gridGap >= 0
      ? s.gridGap
      : HIGHLIGHT_REEL_GRID_DEFAULTS.gridGap
  const gridMatte =
    colorToCss(s.gridCellMatteColor) ?? HIGHLIGHT_REEL_GRID_DEFAULTS.cellMatteColor
  // Flush to the plate — Figma `4556:38244`. Ignore stored 14/12 from the old mint inset.
  const insetV = HIGHLIGHT_REEL_GRID_DEFAULTS.cellInsetVerticalPercent
  const insetH = HIGHLIGHT_REEL_GRID_DEFAULTS.cellInsetHorizontalPercent
  const singleMatte =
    colorToCss(s.singleCardMatteColor) ?? HIGHLIGHT_REEL_SINGLE_DEFAULTS.cardMatteColor
  const singlePad =
    typeof s.singleCardPadding === 'number' && s.singleCardPadding >= 0
      ? s.singleCardPadding
      : HIGHLIGHT_REEL_SINGLE_DEFAULTS.cardPadding
  const compositeMaxW =
    typeof s.compositeMaxWidth === 'number' && s.compositeMaxWidth >= 320
      ? s.compositeMaxWidth
      : HIGHLIGHT_REEL_COMPOSITE_DEFAULTS.maxWidth
  // Grid bands: Figma's desktop rhythm (156 / 156, title gap 50 —
  // HIGHLIGHT_REEL_BAND_DEFAULTS). Studio padding still wins when set.
  const grid = !composite && !single
  // Fas, Dec 7 call: a grid holds three or six highlights. Three (or fewer)
  // tiles = one desktop row, same tile size, no empty second row (Israel's
  // 3 × 1 in the call); 4+ keep the 3 × 2 grid. Counts the tiles that render
  // (HighlightCellView skips an item with no media).
  const gridOneRow =
    grid &&
    cells.filter(c => !!highlightCellMotionSrc(c) || !!c.frames?.[0]).length <= 3
  return (
    <section
      data-cs-m="highlights"
      className={csBandGutter()}
      style={
        grid
          ? {
              ...bandStyle(s.appearance),
              ...sectionPadStyle(s.appearance, HIGHLIGHT_REEL_BAND_DEFAULTS, true),
            }
          : sectionStyle(s.appearance, true, 'lg')
      }
    >
      {s.sectionTitle && (
        <h2
          className={`mb-[29px] text-center ${grid ? 'lg:mb-[50px]' : 'lg:mb-16'} ${csSectionTitle()}`}
        >
          {s.sectionTitle}
        </h2>
      )}
      {composite ? (
        <HighlightCompositeView
          desktopSrc={s.compositeImage!}
          mobileSrc={s.compositeImageMobile}
          maxWidth={compositeMaxW}
        />
      ) : singleVideoCell ? (
        <HighlightVideoCardView
          cell={singleVideoCell}
          matteColor={singleMatte}
          mattePadding={singlePad}
        />
      ) : single ? (
        <HighlightCardView
          frames={cells.flatMap(highlightFrameUrls)}
          matteColor={singleMatte}
          mattePadding={singlePad}
          onColouredBand={
            !!s.appearance?.backgroundColor?.hex &&
            (s.appearance.backgroundColor.alpha ?? 1) > 0.5 &&
            !sanityColorIsLight(s.appearance.backgroundColor)
          }
        />
      ) : (
        <>
          {/* Phones + tablet, Fas "three, two, one" (Nov 30 team call): 1 per row
              below 640, 2 per row 640–1023 filling the band (Fas at 743: "extend
              all the way here and make these bigger"), capped at 812 so a tile
              never passes the 1440 desktop tile (397). Side margins = the band
              gutter (20 / 32); gap = Studio "Grid gap" (18), as on desktop. All
              cells, no See more. ≥ 1024 uses the desktop grid below. */}
          <div
            className="mx-auto grid w-full grid-cols-1 sm:max-w-[812px] sm:grid-cols-2 lg:hidden"
            style={{ gap: gridGap }}
          >
            {cells.map((c, i) => (
              <HighlightCellView
                key={c._key ?? `highlight-m-${i}`}
                cell={c}
                matteColor={gridMatte}
                insetVertical={insetV}
                insetHorizontal={insetH}
              />
            ))}
          </div>
          {/* Desktop grid 1226 wide, centred (margins 107 @1440 → tiles ≈ 400 with
              Studio's 14px gap, 397 with Figma's 18): Figma Final Cleanup Coral
              25:24281, Census 261:47859 (was the band's 48px gutter, tiles 439).
              Three tiles → one row (gridOneRow). */}
          <div
            className={`mx-auto hidden w-full grid-cols-3 grid-flow-row ${gridOneRow ? 'grid-rows-1' : 'grid-rows-2'} lg:grid lg:max-w-[85.17vw] xl:gap-[1vw]`}
            style={{ gap: gridGap }}
          >
            {cells.map((c, i) => (
              <HighlightCellView
                key={c._key ?? `highlight-${i}`}
                cell={c}
                matteColor={gridMatte}
                insetVertical={insetV}
                insetHorizontal={insetH}
              />
            ))}
          </div>
        </>
      )}
    </section>
  )
}

// Composite layout (Experian Boost Figma 3778:130432): static board image(s).
function HighlightCompositeView({
  desktopSrc,
  mobileSrc,
  maxWidth,
}: {
  desktopSrc: string
  mobileSrc?: string
  maxWidth: number
}) {
  const imgClass = "h-auto w-full object-contain"
  if (mobileSrc) {
    return (
      <>
        <div className="mx-auto w-full lg:hidden">
          {/* eslint-disable-next-line @next/next/no-img-element -- highlight art */}
          <img src={mobileSrc} alt="" loading="lazy" className={imgClass} />
        </div>
        <div className="mx-auto hidden w-full lg:block" style={{ maxWidth }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- highlight art */}
          <img src={desktopSrc} alt="" loading="lazy" className={imgClass} />
        </div>
      </>
    )
  }
  return (
    <div className="mx-auto w-full" style={{ maxWidth }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- highlight art */}
      <img src={desktopSrc} alt="" loading="lazy" className={imgClass} />
    </div>
  )
}

// Single-video card (Vuforia Chalk, Figma "END DESIGN +DEV 2027" 9:39615 /
// 47:11927): one 1020 × 643 video box in a white outside stroke (Studio
// "Single card matte padding", 13 on Chalk; outer 1046 × 669), inner radius
// 24, centred, shadow. Below ~1040 px wide the matte and radius scale with the
// viewport (≈ 5 / 9 px at 375). The video fills the box (cover, like Figma's
// own stills); Sakib exports at the box's shape. Plays the first item with a
// video; no pager, no PLAY overlay.
function HighlightVideoCardView({
  cell,
  matteColor,
  mattePadding,
}: {
  cell: HighlightCell
  matteColor: string
  mattePadding: number
}) {
  const src = highlightCellMotionSrc(cell)
  if (!src) return null
  const pad = `min(${mattePadding}px, 1.25vw)`
  const radius = 'min(24px, 2.35vw)'
  const media = 'h-full w-full object-cover'
  return (
    <div className="mx-auto w-full" style={{ maxWidth: 1020 + 2 * mattePadding }}>
      <div
        className="w-full shadow-[0_12px_30px_rgba(0,0,0,0.22)]"
        style={{
          backgroundColor: matteColor,
          padding: pad,
          borderRadius: `calc(${radius} + ${pad})`,
        }}
      >
        <div
          className="relative aspect-1020/643 overflow-hidden"
          style={{ borderRadius: radius }}
        >
          <div className="absolute inset-0">
            {highlightCellIsGif(cell, src) ? (
              // eslint-disable-next-line @next/next/no-img-element -- animated GIF asset
              <img src={src} alt={cell.caption || ''} loading="lazy" className={media} />
            ) : cell.videoUrl && !cell.videoFile ? (
              <iframe
                src={cell.videoUrl}
                title={cell.caption || 'Highlight animation'}
                className="h-full w-full"
                allow="autoplay; encrypted-media"
                allowFullScreen
              />
            ) : (
              <CsOverviewVideo
                src={src}
                poster={cell.posterImage}
                showFrame={false}
                noSound
                className={media}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// Single-card layout (Figma 600:32123): one 887×503 card, thin white matte,
// centred on the band, cycling through every frame.
function HighlightCardView({
  frames,
  matteColor,
  mattePadding,
  onColouredBand = false,
}: {
  frames: string[]
  matteColor: string
  mattePadding: number
  /** Mid / dark band fill: the red pager vanished on AR Handbook's teal
   *  (1.0 : 1) and Memory Tubes' (1.8 : 1) — mobile QA R12. There it takes
   *  the band's text colour, like the title above it; light bands keep red. */
  onColouredBand?: boolean
}) {
  const pagerLink = onColouredBand ? '' : 'text-accent'
  const pagerCount = onColouredBand ? 'opacity-80' : 'text-black/55'
  const autoIndex = useFrameCycle(frames.length, 0)
  const [manualIndex, setManualIndex] = useState(0)
  const [mobileManual, setMobileManual] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)')
    const sync = () => setMobileManual(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  const i = mobileManual ? manualIndex : autoIndex
  const n = frames.length
  const canPage = n > 1
  if (!n) return null
  const go = (d: 1 | -1) =>
    setManualIndex(v => (v + d + n) % n)
  return (
    <div className="mx-auto w-full max-w-222">
      <div
        className="w-full rounded-lg shadow-[0_12px_30px_rgba(0,0,0,0.22)]"
        style={{ backgroundColor: matteColor, padding: mattePadding }}
      >
        <div className="relative aspect-887/503 overflow-hidden rounded-[5px]">
          {frames.map((src, idx) => (
            // eslint-disable-next-line @next/next/no-img-element -- highlight art
            <img
              key={idx}
              src={src}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-opacity duration-900 ease-in-out"
              style={{ opacity: idx === i ? 1 : 0 }}
            />
          ))}
        </div>
      </div>
      {canPage && (
        // Same size / weight as the case-study page pager (csUiText, regular).
        <div className="mt-4 flex items-center justify-between gap-4 lg:hidden">
          <button
            type="button"
            data-cursor="hover"
            onClick={() => go(-1)}
            className={`font-grotesk font-normal ${pagerLink} ${csUiText()}`}
          >
            {'< Previous'}
          </button>
          <span className={`font-grotesk text-[13px] ${pagerCount}`}>
            {i + 1} / {n}
          </span>
          <button
            type="button"
            data-cursor="hover"
            onClick={() => go(1)}
            className={`font-grotesk font-normal ${pagerLink} ${csUiText()}`}
          >
            {'Next >'}
          </button>
        </div>
      )}
    </div>
  )
}

// Cross-fade index for a frame set: holds on frame 0 for `delay` ms so grid
// cells stagger, then advances every 3.6s. Static when reduced motion is on.
function useFrameCycle(count: number, delay: number) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (count < 2) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    let id = 0
    const start = window.setTimeout(() => {
      id = window.setInterval(() => setI(v => (v + 1) % count), 3600)
    }, delay)
    return () => {
      window.clearTimeout(start)
      window.clearInterval(id)
    }
  }, [count, delay])
  return i
}

function HighlightCellView({
  cell,
  matteColor,
  insetVertical,
  insetHorizontal,
}: {
  cell: HighlightCell
  matteColor: string
  insetVertical: number
  insetHorizontal: number
}) {
  const frames = cell.frames ?? []
  const motionSrc = highlightCellMotionSrc(cell)
  const gifSrc =
    motionSrc && highlightCellIsGif(cell, motionSrc) ? motionSrc : undefined
  const stillSrc = !motionSrc ? frames[0] : undefined
  if (!gifSrc && !motionSrc && !stillSrc) return null

  const captionClass = `mt-2.5 max-w-none max-lg:text-left lg:max-w-64 lg:text-center font-normal leading-[1.245] ${csBodyText()}`
  const mediaClass = 'h-full w-full object-cover'

  return (
    <div className="flex flex-col items-center">
      <div
        className="relative aspect-303/203 w-full rounded-md"
        style={{ backgroundColor: matteColor }}
      >
        <div
          className="absolute overflow-hidden rounded-[3px]"
          style={{
            top: `${insetVertical}%`,
            bottom: `${insetVertical}%`,
            left: `${insetHorizontal}%`,
            right: `${insetHorizontal}%`,
          }}
        >
          {/* 1px overscan on every side (clipped by the box above). Tiles are
              fractional px tall (265.84 @1440), and Chrome on a Mac draws the
              video a hair short, so the matte under it showed as a light line
              along the tile's bottom edge (Fas QA Dec 6, N8: Forever's white
              matte under Sakib's black plates). */}
          <div className="absolute -inset-px">
          {gifSrc ? (
            // eslint-disable-next-line @next/next/no-img-element -- animated GIF asset
            <img
              src={gifSrc}
              alt={cell.caption || ''}
              loading="lazy"
              className={mediaClass}
            />
          ) : motionSrc ? (
            cell.videoUrl && !cell.videoFile ? (
              <iframe
                src={cell.videoUrl}
                title={cell.caption || 'Highlight animation'}
                className="h-full w-full"
                allow="autoplay; encrypted-media"
                allowFullScreen
              />
            ) : (
              <CsOverviewVideo
                src={motionSrc}
                poster={cell.posterImage || stillSrc}
                showFrame={false}
                noSound
                className={mediaClass}
              />
            )
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- highlight still
            <img
              src={stillSrc}
              alt={cell.caption || ''}
              loading="lazy"
              className={mediaClass}
            />
          )}
          </div>
        </div>
      </div>
      {cell.caption && <p className={captionClass}>{cell.caption}</p>}
    </div>
  )
}

function StatsBlock({
  section: s,
  scrollContainer,
}: {
  section: Of<'statsSection'>
  scrollContainer?: HTMLDivElement | null
}) {
  const items = s.items ?? []
  const [lg, setLg] = useState(false)
  /** ≥ 1280: the wider desktop gap (Nov 30 team call). 1024–1279 keep 56. */
  const [xl, setXl] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const mqXl = window.matchMedia('(min-width: 1280px)')
    const sync = () => {
      setLg(mq.matches)
      setXl(mqXl.matches)
    }
    sync()
    mq.addEventListener('change', sync)
    mqXl.addEventListener('change', sync)
    return () => {
      mq.removeEventListener('change', sync)
      mqXl.removeEventListener('change', sync)
    }
  }, [])
  if (!items.length) return null
  const metricCols =
    items.length === 1 ? 1 : items.length === 2 ? 2 : 3
  const gridMaxWidth =
    metricCols === 2
      ? Math.min(880, STATS_BAND_DEFAULTS.gridMaxWidth)
      : STATS_BAND_DEFAULTS.gridMaxWidth
  const desktopGap =
    typeof s.metricGridGapDesktop === 'number' && s.metricGridGapDesktop >= 0
      ? s.metricGridGapDesktop
      : STATS_BAND_DEFAULTS.metricGridGapDesktop
  // The wider gap is for the 3-number row only (Fas's ask: outer two out,
  // centre unchanged); 2-number bands keep 56 at every desktop width.
  const metricGap = xl && metricCols === 3
    ? desktopGap
    : lg
      ? Math.min(desktopGap, STATS_BAND_DEFAULTS.metricGridGapTablet)
      : typeof s.metricGridGap === 'number' && s.metricGridGap >= 0
        ? s.metricGridGap
        : STATS_BAND_DEFAULTS.metricGridGap
  const titleMb = lg
    ? typeof s.titleMarginBottomDesktop === 'number' &&
      s.titleMarginBottomDesktop >= 0
      ? s.titleMarginBottomDesktop
      : STATS_BAND_DEFAULTS.titleMarginBottomDesktop
    : typeof s.titleMarginBottom === 'number' && s.titleMarginBottom >= 0
      ? s.titleMarginBottom
      : STATS_BAND_DEFAULTS.titleMarginBottom
  const bodyMb =
    typeof s.bodyMarginBottom === 'number' && s.bodyMarginBottom >= 0
      ? s.bodyMarginBottom
      : STATS_BAND_DEFAULTS.bodyMarginBottom
  return (
    <section
      data-cs-m="impact"
      className={`${csBandGutter()} max-lg:text-left lg:text-center`}
      style={sectionStyle(s.appearance, true, 'lg')}
    >
      {s.sectionTitle && (
        <h2 className={csImpactTitle()} style={{ marginBottom: lg ? titleMb : STATS_BAND_DEFAULTS.titleMarginBottom }}>
          {s.sectionTitle}
        </h2>
      )}
      {s.body?.length ? (
        <div
          className="mx-auto max-w-[min(720px,100%)] max-lg:mx-0 max-lg:max-w-none"
          style={{ marginBottom: bodyMb }}
        >
          <CaseStudyProse value={s.body} className={csBodyText()} />
        </div>
      ) : null}
      <div
        className={`mx-auto grid w-full grid-cols-1 ${
          metricCols === 1
            ? 'lg:grid-cols-1'
            : metricCols === 2
              ? 'lg:grid-cols-2'
              : 'lg:grid-cols-3'
        }`}
        style={{
          gap: metricGap,
          maxWidth: `min(${gridMaxWidth}px, 100%)`,
        }}
      >
        {items.map((st, i) => (
          <Stat
            key={st._key ?? `stat-${i}`}
            stat={st}
            scrollContainer={scrollContainer}
          />
        ))}
      </div>
    </section>
  )
}

function BulletBlock({ section: s }: { section: Of<'bulletSection'> }) {
  const items = s.items ?? []
  if (!items.length) return null
  return (
    <section
      style={sectionStyle(s.appearance, true, 'md')}
    >
      <div className={csShell()}>
        <div className={`mx-auto ${true ? 'max-w-[min(720px,100%)]' : 'max-w-160'}`}>
          <Label light={isLight(s.appearance)}>
            {s.sectionTitle ?? 'Next Steps'}
          </Label>
          <ul className={`mt-5 list-disc space-y-3 pl-5 ${csBodyText()}`}>
            {items.map((it, i) => (
              <li key={i}>{it}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

// ── shared bits ───────────────────────────────────────────────────────────────
function imgUrls(items?: GalleryImage[]): string[] {
  return (items ?? []).map(i => i.image).filter((u): u is string => !!u)
}
function lightboxUrls(items?: GalleryImage[]): string[] {
  return (items ?? [])
    .map(i => i.expandImage ?? i.image)
    .filter((u): u is string => !!u)
}
function capList(items?: GalleryImage[]): (string | undefined)[] {
  return (items ?? []).map(i => i.caption)
}

function Label({
  children,
  center,
  light,
}: {
  children: React.ReactNode
  center?: boolean
  light?: boolean
}) {
  return (
    <h2
      className={`mb-5 font-bold ${csSectionTitle()} ${light ? 'text-white' : ''} ${center ? 'max-lg:text-left lg:text-center' : ''}`}
    >
      {children}
    </h2>
  )
}

/** Mobile QA round 2 R2 / R3, Nov 23: after a tap collapses content above `el`, scroll so
 *  `el` is back at `top` (its screen position before the tap). The page scrolls in
 *  `.cs-page-bands` on desktop and in the window on phones. */
function keepOnScreen(el: Element, top: number) {
  const d = el.getBoundingClientRect().top - top
  if (Math.abs(d) < 1) return
  const bands = el.closest('.cs-page-bands')
  const scroller =
    bands && bands.scrollHeight > bands.clientHeight && getComputedStyle(bands).overflowY !== 'visible'
      ? bands
      : window
  scroller.scrollBy({ top: d, behavior: 'instant' })
}

function Accordion({
  items,
  variant = 'process',
}: {
  items: AccordionEntry[]
  variant?: 'brought' | 'process'
}) {
  const initial = Math.max(
    0,
    items.findIndex(i => i.defaultOpen),
  )
  const [open, setOpen] = useState(initial === -1 ? 0 : initial)
  // Mobile QA round 2 R2, Nov 23: opening a row closes the open one above it; keep the
  // tapped row where the finger is (it jumped up 345–400 px, under the nav on Acme).
  const tapped = useRef<{ row: HTMLElement; top: number } | null>(null)
  useLayoutEffect(() => {
    const t = tapped.current
    if (!t) return
    tapped.current = null
    keepOnScreen(t.row, t.top)
    const id = requestAnimationFrame(() => keepOnScreen(t.row, t.top))
    return () => cancelAnimationFrame(id)
  }, [open])
  const headSize =
    variant === 'brought'
      ? 'max-lg:!text-[17px] max-lg:!leading-[1.25] max-lg:!font-normal lg:text-[21px]'
      : 'max-lg:!text-[17px] max-lg:!leading-[1.25] max-lg:!font-normal lg:text-[20px]'
  const bodySize =
    'text-[18px] font-light leading-normal lg:text-[19px] max-lg:!text-[19px] max-lg:!leading-[1.4] max-lg:!font-light'
  return (
    <div>
      {items.map((it, i) => {
        const isOpen = open === i
        return (
          <div key={it._key ?? `acc-${i}`} className="border-b-[0.4px] border-current">
            <button
              type="button"
              onClick={e => {
                tapped.current = {
                  row: e.currentTarget,
                  top: e.currentTarget.getBoundingClientRect().top,
                }
                setOpen(isOpen ? -1 : i)
              }}
              data-cursor="hover"
              className={`flex w-full items-center justify-between gap-6 py-2.5 text-left font-normal lg:py-5 ${headSize}`}
            >
              <span>{it.title}</span>
              {/* Thin hairline +/− per Figma (stroke 0.7625 on a 12u grid). */}
              <svg
                aria-hidden
                viewBox="0 0 12 12"
                fill="none"
                className="shrink-0 w-4 xl:w-[1.15vw]"
                style={{ height: 'auto' }}
              >
                <path
                  d={
                    isOpen
                      ? 'M11.0563 5.71876H0.381348'
                      : 'M5.71885 11.0563V0.381256M11.0563 5.71876H0.381348'
                  }
                  stroke="currentColor"
                  strokeWidth="0.7625"
                  strokeLinecap="round"
                />
              </svg>
            </button>
            {isOpen && it.body && (
              <CaseStudyProse
                value={it.body}
                className={`pb-5 pt-1.5 leading-normal lg:pb-6 lg:pt-0 ${bodySize}`}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

/** Desktop Research-slider plate shape: the most common slide shape in this
 *  slider (from the `-{w}x{h}.` in each Sanity URL), as a CSS aspect-ratio.
 *  Ties go to the earlier slide. Figma's 360 × 235 when no size can be read. */
function artifactPlateAspect(images: string[]): string {
  const shapes = new Map<string, { count: number; w: number; h: number }>()
  for (const src of images) {
    const { width, height } = sanityUrlImageSize(src)
    if (!width || !height) continue
    const key = (width / height).toFixed(2)
    const shape = shapes.get(key)
    if (shape) shape.count++
    else shapes.set(key, { count: 1, w: width, h: height })
  }
  let best: { count: number; w: number; h: number } | undefined
  for (const shape of shapes.values()) if (!best || shape.count > best.count) best = shape
  return best ? `${best.w} / ${best.h}` : '360 / 235'
}

/** Research-Artifacts slider (Coral redesign — Figma 600:12544): 3-up equal
 *  landscape cards on black, arrows top-right, infinite loop, tap-to-expand.
 *  No coverflow scaling/dimming — every card is shown at full opacity/size. */
function ArtifactSlider({
  images,
  scrollContainer,
  gap = SHOWCASE_ARTIFACT_DEFAULTS.sliderGap,
  gapVw,
  gutter = true,
  mobileInitial = 3,
  loadMore = 'Load More',
  loadLess = 'Load Less',
  light = true,
}: {
  images: string[]
  scrollContainer?: HTMLDivElement | null
  /** Band uses light text (controls follow). */
  light?: boolean
  gap?: number
  /** From 1024: the gap as a share of the window (vw) instead of `gap` px. */
  gapVw?: number
  /** Outer inset. False when the parent already provides the same gutter. */
  gutter?: boolean
  /** Mobile stack cap before expand (Oct 2026 QA). */
  mobileInitial?: number
  loadMore?: string
  loadLess?: string
}) {
  const n = images.length
  const [visible, setVisible] = useState(3)
  const [index, setIndex] = useState(n) // start in the middle copy
  const [noAnim, setNoAnim] = useState(false)
  const [lightbox, setLightbox] = useState<number | null>(null)
  const locked = useRef(false)
  const viewportRef = useRef<HTMLDivElement>(null)
  const [viewportW, setViewportW] = useState(0)
  const [windowW, setWindowW] = useState(0)
  const GAP = gapVw !== undefined && windowW >= 1024 ? (gapVw * windowW) / 100 : gap

  useEffect(() => {
    const update = () => {
      const w = window.innerWidth
      setVisible(w < 640 ? 1 : w < 1024 ? 2 : 3)
      setWindowW(w)
      if (viewportRef.current) setViewportW(viewportRef.current.clientWidth)
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  useEffect(() => {
    if (!viewportRef.current) return
    const ro = new ResizeObserver(() => {
      if (viewportRef.current) setViewportW(viewportRef.current.clientWidth)
    })
    ro.observe(viewportRef.current)
    return () => ro.disconnect()
  }, [])

  const go = (dir: 1 | -1) => {
    if (locked.current || n <= visible) return
    locked.current = true
    setIndex(i => i + dir)
    window.setTimeout(() => {
      locked.current = false
    }, 620)
  }
  /** Dot click: that artifact becomes the first one shown (middle copy). */
  const goTo = (real: number) => {
    if (locked.current || n <= visible) return
    const target = n + real
    if (target === index) return
    locked.current = true
    setIndex(target)
    window.setTimeout(() => {
      locked.current = false
    }, 620)
  }

  // Snap back into the middle copy once a transition lands in an edge copy.
  useEffect(() => {
    if (n < 1) return
    if (index >= 2 * n || index < n) {
      const t = window.setTimeout(() => {
        setNoAnim(true)
        setIndex(i => (i >= 2 * n ? i - n : i + n))
        requestAnimationFrame(() =>
          requestAnimationFrame(() => setNoAnim(false)),
        )
      }, 600)
      return () => window.clearTimeout(t)
    }
  }, [index, n])

  const loop = n > 0 ? [...images, ...images, ...images] : []
  const plateAspect = artifactPlateAspect(images)
  const itemW = viewportW > 0 ? (viewportW - (visible - 1) * GAP) / visible : 0
  const step = itemW + GAP
  const translateX = -index * step
  const fallbackW = `calc((100% - ${(visible - 1) * GAP}px) / ${visible})`
  const canPage = n > visible
  // QA X4 (Dec 6, Life of a Miner / DVA): drag or swipe as well as the arrows.
  const { dragging, dragProps, dragClass } = useDragSlide({
    enabled: canPage,
    onPrev: () => go(-1),
    onNext: () => go(1),
  })
  const cap = Math.max(1, mobileInitial)
  const [mobileExpanded, setMobileExpanded] = useState(false)
  // Mobile QA round 2 R3, Nov 23: Load Less shrinks the list above the button; keep the
  // button (now Load More) where it was on screen instead of leaving you ~2,200 px down.
  const mobileStackRef = useRef<HTMLDivElement>(null)
  const loadLessTop = useRef<number | null>(null)
  useLayoutEffect(() => {
    const top = loadLessTop.current
    const btn = mobileStackRef.current?.lastElementChild
    if (top == null || mobileExpanded || !btn) return
    loadLessTop.current = null
    keepOnScreen(btn, top)
  }, [mobileExpanded])
  const mobileStack = mobileExpanded ? images : images.slice(0, cap)
  // Follows the band like the title above it (FAS CLOSING row 6, Dec 4):
  // white on a dark band (all 16 live), the band's text colour on a light one.
  const mobileToggleClass =
    `mx-auto mt-2 border-b pb-0.5 text-[14px] font-normal normal-case ${light ? 'border-white text-white' : 'border-current'} transition-opacity hover:opacity-70 ${CS_M_EXPAND_BTN}`
  const canExpandMobile = images.length > cap

  return (
    <div className={`relative w-full ${gutter ? 'px-6 sm:px-10 xl:px-[3.5vw]' : ''}`}>
      {/* Mobile — Figma 344:19555: stacked list, no carousel. */}
      <div ref={mobileStackRef} className="flex flex-col items-stretch gap-10 lg:hidden">
        {mobileStack.map((src, i) => (
          <button
            key={`artifact-stack-${i}`}
            type="button"
            aria-label={`Expand artifact ${i + 1}`}
            onClick={() => setLightbox(i)}
            data-cursor="hover"
            className="w-full overflow-hidden shadow-[0_12px_40px_rgba(0,0,0,0.25)]"
          >
            {/* Israel's Final QA, Nov 27: no white mat round the slide (was
                bg-white + p-2; Figma 6:12962 has none). Whole slide, no crop. */}
            <div className="flex min-h-[140px] w-full items-center justify-center overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element -- case-study art */}
              <img
                src={src}
                alt=""
                className="h-auto max-h-[min(52vh,420px)] w-full object-contain"
              />
            </div>
          </button>
        ))}
        {canExpandMobile && !mobileExpanded ? (
          <button
            type="button"
            data-cursor="hover"
            onClick={() => setMobileExpanded(true)}
            className={mobileToggleClass}
          >
            {loadMore}
          </button>
        ) : null}
        {canExpandMobile && mobileExpanded ? (
          <button
            type="button"
            data-cursor="hover"
            onClick={e => {
              loadLessTop.current = e.currentTarget.getBoundingClientRect().top
              setMobileExpanded(false)
            }}
            className={mobileToggleClass}
          >
            {loadLess}
          </button>
        ) : null}
      </div>

      <div className="hidden lg:block">
        {/* Shared slide control in its Figma place — top right above the
            slides (600:12626); Nov 20: one pager style site-wide, positions kept
            (Xian: "don't change position"). */}
        {canPage && (
          <SliderControls
            className="mb-5 ml-auto"
            tone={light ? 'light' : 'dark'}
            count={n}
            active={((index % n) + n) % n}
            onPrev={() => go(-1)}
            onNext={() => go(1)}
            onSelect={goTo}
            labels={images.map((_, i) => `Artifact ${i + 1} of ${n}`)}
          />
        )}
        <div ref={viewportRef} className={`overflow-hidden ${dragClass}`} {...dragProps}>
          <div
            className="flex"
            style={{
              gap: GAP,
              transform: dragging
                ? `translateX(calc(${translateX}px + ${DRAG_X}))`
                : `translateX(${translateX}px)`,
              transition: noAnim || dragging ? 'none' : 'transform 600ms ease',
              willChange: 'transform',
            }}
          >
            {loop.map((src, i) => {
              const real = ((i % n) + n) % n
              return (
                <button
                  key={`artifact-${real}-${i}`}
                  type="button"
                  aria-label={`Expand artifact ${real + 1}`}
                  onClick={() => setLightbox(real)}
                  data-cursor="hover"
                  className="group shrink-0 overflow-hidden shadow-[0_12px_40px_rgba(0,0,0,0.25)]"
                  style={{ width: itemW > 0 ? `${itemW}px` : fallbackW }}
                >
                  {/* Israel's Final QA, Nov 27 ("no white outlines"): the slides
                      are designed at 1200 × 732 in Figma (6:106146 / 6:106067 /
                      6:106169), so the plate follows the slides' own shape (the
                      most common one in this slider) at the same column width:
                      no white, nothing cut. A slide of another shape in the same
                      slider is centred cover (trimmed slightly, never white). No
                      readable size → Figma's 360 × 235 plate (QA X13, Nov 25). */}
                  <div className="w-full overflow-hidden" style={{ aspectRatio: plateAspect }}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- case-study art */}
                    <img
                      src={src}
                      alt=""
                      draggable={false}
                      className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </div>
      {lightbox !== null && (
        <ArtifactLightbox
          images={images}
          index={lightbox}
          onIndex={setLightbox}
          onClose={() => setLightbox(null)}
          scrollContainer={scrollContainer}
        />
      )}
    </div>
  )
}

/** Cover-flow slider (Galderma showcase): 5-up centered carousel, autoplay,
 *  infinite loop, white prev/next arrows. */
function CenterSlider({
  images,
  lightboxImages,
  scrollContainer,
  light = true,
}: {
  images: string[]
  lightboxImages: string[]
  scrollContainer?: HTMLDivElement | null
  /** Band uses light text (controls follow). */
  light?: boolean
}) {
  const n = images.length
  const [visible, setVisible] = useState(5)
  const [desktop, setDesktop] = useState(false)
  const [index, setIndex] = useState(() => Math.max(n, 0))
  const [noAnim, setNoAnim] = useState(false)
  const [lightbox, setLightbox] = useState<number | null>(null)
  const locked = useRef(false)
  const viewportRef = useRef<HTMLDivElement>(null)
  const [viewportW, setViewportW] = useState(0)
  const canExpand = lightboxImages.length > 0

  useEffect(() => {
    const update = () => {
      const w = window.innerWidth
      setVisible(w < 575 ? 1 : w < 992 ? 3 : 5)
      setDesktop(w >= 1024)
      if (viewportRef.current) setViewportW(viewportRef.current.clientWidth)
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  useEffect(() => {
    if (!viewportRef.current) return
    setViewportW(viewportRef.current.clientWidth)
    const ro = new ResizeObserver(() => {
      if (viewportRef.current) setViewportW(viewportRef.current.clientWidth)
    })
    ro.observe(viewportRef.current)
    return () => ro.disconnect()
  }, [])

  const go = (dir: 1 | -1) => {
    if (locked.current || n < 2) return
    locked.current = true
    setIndex(i => i + dir)
    window.setTimeout(() => {
      locked.current = false
    }, 820)
  }

  useEffect(() => {
    if (n < 1) return
    if (index >= 2 * n || index < n) {
      const t = window.setTimeout(() => {
        setNoAnim(true)
        setIndex(i => (i >= 2 * n ? i - n : i < n ? i + n : i))
        requestAnimationFrame(() => {
          requestAnimationFrame(() => setNoAnim(false))
        })
      }, 800)
      return () => window.clearTimeout(t)
    }
  }, [index, n])

  // QA X4 (Dec 6): drag / swipe like the other sliders, phones too.
  const { dragging, dragProps, dragClass } = useDragSlide({
    enabled: n > 1,
    onPrev: () => go(-1),
    onNext: () => go(1),
  })

  // Autoplay stops while a drag is held and starts its 6 s over after it.
  useEffect(() => {
    if (n < 2 || dragging) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setInterval(() => {
      if (locked.current) return
      locked.current = true
      setIndex(i => i + 1)
      window.setTimeout(() => {
        locked.current = false
      }, 820)
    }, 6000)
    return () => window.clearInterval(id)
  }, [n, dragging])

  const loop = n > 0 ? [...images, ...images, ...images] : []
  // h / w per slide from the `-{w}x{h}.` in its Sanity URL (no wait for onLoad);
  // unknown → 0 = the full box, as before.
  const slideRatios = useMemo(
    () =>
      images.map(src => {
        const { width, height } = sanityUrlImageSize(src)
        return width && height ? height / width : 0
      }),
    [images],
  )
  // Desktop (QA G2, Nov 25 — Figma 1015:22317 @1440): slides 315 × 561, one
  // every 398.5 (51 apart), the centre one 380 × 677 (×1.2068), the outer ring
  // 280 × 498 (×0.8877) pulled 50 in so it also sits 51 from its neighbour.
  // Sized from the band width up to 1440, then the 1440 sizes stay (centred).
  // Phones (< 575, Dec 1 — mobile QA R10, Figma END DESIGN Galderma phone
  // `6:107067` / Final Cleanup `65:10844` @393): centre 227 × 404 (×1.2337 of
  // a 184 slide), one every 233, so both neighbours peek ~55 px with a ~28 px
  // gap; was one 385-wide slide cut at both edges. Tablets (575–1023) keep
  // the old 3-up slider.
  const phone = !desktop && visible === 1
  const geoW = Math.min(viewportW, 1440)
  const gapPx =
    viewportW > 0
      ? desktop
        ? geoW * 0.02892
        : phone
          ? viewportW * 0.06235
          : viewportW * 0.015
      : 0
  const slideW =
    viewportW > 0
      ? desktop
        ? geoW * 0.27674
        : phone
          ? viewportW * 0.5929
          : viewportW / visible
      : 0
  const translateX = viewportW > 0 ? viewportW / 2 - (index + 0.5) * slideW : 0
  const realIdx = n > 0 ? ((index % n) + n) % n : 0
  const slideTransform = (d: number) => {
    if (!desktop) return d === 0 ? (phone ? 'scale(1.2337)' : 'scale(1.15)') : 'scale(1)'
    if (d === 0) return 'scale(1.2068)'
    if (Math.abs(d) === 1) return 'scale(1)'
    return `translateX(${-Math.sign(d) * geoW * 0.03486}px) scale(0.8877)`
  }

  return (
    <div className="cs-center-slider relative w-full pt-[max(3.5vw,48px)] pb-[3vw] lg:pt-[min(15.56vw,224px)] lg:pb-[min(2.29vw,33px)]">
      <div
        ref={viewportRef}
        // Phones: room for the ×1.2337 centre above / below (9.75vw).
        className={`overflow-x-hidden overflow-y-visible lg:py-[min(4.03vw,58px)] ${phone ? 'py-[10vw]' : 'py-[2vw]'} ${dragClass}`}
        {...dragProps}
      >
        <div
          className="flex items-center"
          style={{
            transform: dragging
              ? `translateX(calc(${translateX}px + ${DRAG_X}))`
              : `translateX(${translateX}px)`,
            transition: noAnim || dragging ? 'none' : 'transform 800ms ease-in-out',
            willChange: 'transform',
          }}
        >
          {loop.map((src, i) => {
            const isCtr = i === index
            return (
              <button
                key={`${src}-${i}`}
                type="button"
                aria-label={`Slide ${(i % n) + 1}`}
                aria-current={isCtr ? 'true' : undefined}
                onClick={() => {
                  // Clicking the centered artifact opens the full-screen
                  // lightbox; clicking a side slide just centers it.
                  if (i === index) {
                    if (canExpand) setLightbox(realIdx)
                    return
                  }
                  if (locked.current || n < 1) return
                  const target = Math.floor(index / n) * n + (i % n)
                  locked.current = true
                  setIndex(target)
                  window.setTimeout(() => {
                    locked.current = false
                  }, 820)
                }}
                data-cursor="hover"
                className="relative shrink-0 overflow-visible bg-transparent p-0"
                style={{
                  width: slideW > 0 ? `${slideW}px` : `${100 / visible}%`,
                  paddingLeft: gapPx,
                  paddingRight: gapPx,
                  zIndex: isCtr ? 2 : 1,
                }}
              >
                <div
                  className={`relative w-full overflow-hidden transition-transform duration-800 ease-in-out lg:pt-[178.16%] ${phone ? 'pt-[178.16%]' : 'pt-[150%]'}`}
                  style={{ transform: slideTransform(i - index) }}
                >
                  {/* Dec 4 (Fas / Ade / Israel call): the card takes the image's
                      own height (width × h / w from the size in its Sanity URL),
                      capped at the old box (561 @1440 = 178.16 % of the width,
                      tablets 150 %), centred in the box (Xian, Dec 4: top-hung
                      looked lopsided); taller art is cut at the cap and keeps
                      the centre pan. The outer box keeps the band height. */}
                  <div
                    className={`absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden ${
                      phone
                        ? 'h-[min(100%,calc(var(--cf-r,9)*56.129%))]'
                        : 'h-[min(100%,calc(var(--cf-r,9)*66.667%))] lg:h-[min(100%,calc(var(--cf-r,9)*56.129%))]'
                    }`}
                    style={slideRatios[i % n] ? ({ '--cf-r': slideRatios[i % n] } as CSSProperties) : undefined}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- case-study art */}
                    <img
                      key={isCtr ? `c-${realIdx}` : `s-${i}`}
                      src={src}
                      alt=""
                      draggable={false}
                      className={`absolute inset-0 h-full w-full object-cover object-top ${isCtr ? 'cs-center-pan' : ''}`}
                    />
                    <div
                      className="pointer-events-none absolute inset-0 bg-black transition-opacity duration-500"
                      style={{ opacity: isCtr ? 0 : 0.85 }}
                      aria-hidden
                    />
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>
      {/* Shared slide control in its old place — top right corner (Nov 20:
          one pager style site-wide, positions kept; was two arrow images). */}
      <SliderControls
        // Desktop: Figma's arrows, centred at y 159, right edge 66 from the band edge.
        className="absolute top-0 right-[3vw] z-10 lg:top-[min(5.63vw,81px)] lg:right-[max(4.58vw,calc(50%-654px))]"
        tone={light ? 'light' : 'dark'}
        count={n}
        active={realIdx}
        onPrev={() => go(-1)}
        onNext={() => go(1)}
        onSelect={real => {
          if (real === realIdx || locked.current || n < 1) return
          locked.current = true
          setIndex(Math.floor(index / n) * n + real)
          window.setTimeout(() => {
            locked.current = false
          }, 820)
        }}
      />
      {canExpand && lightbox !== null && (
        <ArtifactLightbox
          images={lightboxImages}
          index={lightbox}
          onIndex={setLightbox}
          onClose={() => setLightbox(null)}
          scrollContainer={scrollContainer}
        />
      )}
    </div>
  )
}

type ViewportRect = { top: number; left: number; width: number; height: number }

/** Clip the artifact overlay to `.cs-page-bands` so the case-study header + footer stay. */
function measureScrollViewport(
  el: HTMLElement | null | undefined,
  useInternalScroll: boolean,
): ViewportRect | null {
  if (!useInternalScroll || !el) return null
  const r = el.getBoundingClientRect()
  return { top: r.top, left: r.left, width: r.width, height: r.height }
}

/** Figma 4576:26789 — inner white plate over the case-study band only. Just ✕. */
function ArtifactLightbox({
  images,
  index,
  onIndex,
  onClose,
  scrollContainer,
}: {
  images: string[]
  index: number
  onIndex: (i: number) => void
  onClose: () => void
  scrollContainer?: HTMLDivElement | null
}) {
  const n = images.length
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )
  const [pageInternal, setPageInternal] = useState(false)
  const [frame, setFrame] = useState<ViewportRect | null>(null)
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  // QA X4 (Dec 6): drag / swipe to the next image too (arrow keys unchanged).
  // A drag that ends on the dark surround doesn't close the viewer.
  const { dragging, dragProps, dragClass } = useDragSlide({
    enabled: n > 1,
    onPrev: () => onIndex((index - 1 + n) % n),
    onNext: () => onIndex((index + 1) % n),
  })

  useEffect(() => {
    setNatural(null)
    const el = imgRef.current
    if (el?.complete && el.naturalWidth && el.naturalHeight) {
      setNatural({ w: el.naturalWidth, h: el.naturalHeight })
    }
  }, [index, images])

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const sync = () => setPageInternal(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useLayoutEffect(() => {
    const update = () =>
      setFrame(measureScrollViewport(scrollContainer, pageInternal))
    update()
    if (!pageInternal) return
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    scrollContainer?.addEventListener('scroll', update, { passive: true })
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
      scrollContainer?.removeEventListener('scroll', update)
    }
  }, [scrollContainer, pageInternal])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight' && n > 1) onIndex((index + 1) % n)
      else if (e.key === 'ArrowLeft' && n > 1) onIndex((index - 1 + n) % n)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [index, n, onIndex, onClose])

  useEffect(() => {
    if (pageInternal) {
      const block = (e: Event) => e.preventDefault()
      scrollContainer?.addEventListener('wheel', block, { passive: false })
      scrollContainer?.addEventListener('touchmove', block, { passive: false })
      return () => {
        scrollContainer?.removeEventListener('wheel', block)
        scrollContainer?.removeEventListener('touchmove', block)
      }
    }
    const releaseScrollbar = keepScrollbarSpace()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
      releaseScrollbar()
    }
  }, [scrollContainer, pageInternal])

  if (!mounted || typeof document === 'undefined') return null

  const overlayStyle: CSSProperties = frame
    ? {
        position: 'fixed',
        top: frame.top,
        left: frame.left,
        width: frame.width,
        height: frame.height,
        zIndex: 60,
      }
    : { position: 'fixed', inset: 0, zIndex: 120 }

  const boxW = frame?.width ?? (typeof window !== 'undefined' ? window.innerWidth : 0)
  const boxH = frame?.height ?? (typeof window !== 'undefined' ? window.innerHeight : 0)
  /** Figma 4576:26789 — dark gutter on all sides; plate keeps its own aspect. */
  const insetX = pageInternal ? 48 : 20
  const insetY = pageInternal ? 48 : 20
  const availW = Math.max(0, boxW - insetX * 2)
  const availH = Math.max(0, boxH - insetY * 2)
  const scale =
    natural && availW > 0 && availH > 0
      ? Math.min(availW / natural.w, availH / natural.h)
      : null

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Research artifact"
      style={{
        ...overlayStyle,
        paddingTop: insetY,
        paddingBottom: insetY,
        paddingLeft: insetX,
        paddingRight: insetX,
      }}
      onClick={onClose}
      {...dragProps}
      className={`box-border flex items-center justify-center bg-[#1a1a1a] animate-[panel-in_0.2s_ease-out] ${dragClass}`}
    >
      <div
        // A new plate per image: the next one shows in place; only a short
        // drag that springs back eases home.
        key={index}
        className="relative bg-white leading-none"
        onClick={e => e.stopPropagation()}
        style={dragLeanStyle({ active: true, dragging, ms: 250, factor: 1 })}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- artifact art */}
        <img
          ref={imgRef}
          src={images[index]}
          alt=""
          draggable={false}
          className="block"
          style={
            scale != null && natural
              ? { width: natural.w * scale, height: natural.h * scale }
              : { maxWidth: availW || '100%', maxHeight: availH || '100%' }
          }
          onLoad={e => {
            const el = e.currentTarget
            if (el.naturalWidth && el.naturalHeight) {
              setNatural({ w: el.naturalWidth, h: el.naturalHeight })
            }
          }}
        />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          data-cursor="hover"
          // Tap target ≥ 44 × 44 (was the 9 × 22 glyph — mobile QA R6, Nov 24):
          // the padding grows the button, the equal negative margin keeps the
          // glyph's corner exactly where it was. ✕ at 22px like PopupShell and
          // the other popups (Xian, Nov 24; was × at 22 / 24px).
          // White tile behind it (D2 R8, Dec 8): the black ✕ sat on the image
          // and vanished on dark slides (Circle's #222 Research slides); now
          // black on white like the popup header's ✕, on any image. Same box,
          // so the glyph stays where it was; hover fades the glyph only.
          className="absolute right-5 top-5 z-10 -mx-[14px] -my-[11px] bg-white px-[14px] py-[11px] text-[22px] leading-none text-black transition-colors hover:text-black/60 sm:right-8 sm:top-6"
        >
          ✕
        </button>
      </div>
    </div>,
    document.body,
  )
}

function DeviceGallery({
  tabs,
  initial,
  loadMore,
  loadLess,
  tileBg,
  light,
  gridSize = 'default',
  gridColumnGap,
  gridRowGap,
  tileShadow = false,
}: {
  tabs: DeviceTab[]
  initial: number
  loadMore?: string
  loadLess?: string
  tileBg?: string
  light?: boolean
  gridSize?: 'default' | 'popup'
  gridColumnGap?: number
  gridRowGap?: number
  tileShadow?: boolean
}) {
  const [active, setActive] = useState(0)
  const tab = tabs[active]
  const showTabBar = tabs.length > 1
  const popupMode = gridSize === 'popup'

  const popupTabShortLabel = (label: string, i: number) => {
    const lower = label.toLowerCase()
    if (/\bmobile\b/.test(lower)) return 'Mobile'
    if (/\bipad\b|\btablet\b/.test(lower)) return 'iPad'
    if (/\bdesktop\b/.test(lower)) return 'Desktop'
    const m = label.match(/use\s*case\s*(\d+)/i)
    if (m) return `Use case ${m[1]}`
    return label.length > 28 ? `Use case ${i + 1}` : label
  }

  return (
    <div className={popupMode ? 'w-full' : 'mt-8'}>
      {showTabBar ? (
        <div
          className={
            popupMode
              ? // Phones: tabs are 17px (mobile type), so long labels ("Use case 1–3",
                // Acme) filled the 240 row with 2px gaps — the row now grows to keep
                // 32px between tabs; short ones (Mobile / iPad / Desktop) still spread
                // over 240 as before (mobile QA R14, Figma 4556:40715).
                'mx-auto flex w-full max-w-[240px] flex-nowrap items-end justify-between pb-1 max-lg:w-max max-lg:min-w-[240px] max-lg:max-w-full max-lg:gap-x-8 lg:max-w-[300px]'
              : 'mx-auto flex w-full max-lg:flex-col max-lg:items-stretch max-lg:gap-3 lg:flex-nowrap lg:justify-center gap-x-3 sm:flex-wrap sm:gap-8 xl:gap-[6vw]'
          }
        >
          {tabs.map((v, i) => (
            <button
              key={v._key}
              type="button"
              onClick={() => setActive(i)}
              data-cursor="hover"
              className={`shrink-0 leading-[1.03] ${
                popupMode
                  ? // Popup tabs: title case on every breakpoint (Israel #2530, Oct 19).
                    `normal-case text-center whitespace-nowrap text-[14px] ${CS_KICKER} ${CS_M_TITLE} max-lg:!font-normal`
                  : `uppercase text-left ${CS_KICKER} sm:text-[18px] xl:text-[1.1vw]`
              }`}
            >
              <span
                className={`relative inline-block whitespace-nowrap pb-1 after:absolute after:bottom-0 after:left-0 after:h-px after:bg-current after:transition-all after:duration-300 ${
                  active === i ? 'after:w-full' : 'after:w-0 hover:after:w-full'
                }`}
              >
                {popupMode ? popupTabShortLabel(v.label, i) : v.label}
              </span>
            </button>
          ))}
        </div>
      ) : null}
      <ImageGrid
        key={tab?._key}
        images={imgUrls(tab?.items)}
        initial={initial}
        loadMore={loadMore}
        loadLess={loadLess}
        tile
        tileBg={tileBg}
        light={light}
        size={gridSize}
        gridColumnGap={gridColumnGap}
        gridRowGap={gridRowGap}
        popupShadow={tileShadow}
      />
    </div>
  )
}

function ImageGrid({
  images,
  captions,
  initial = 4,
  loadMore = 'Load More',
  loadLess = 'Load Less',
  tile,
  tileBg,
  light,
  size = 'default',
  gridColumnGap,
  gridRowGap,
  popupShadow = false,
}: {
  images: string[]
  captions?: (string | undefined)[]
  initial?: number
  loadMore?: string
  loadLess?: string
  tile?: boolean
  tileBg?: string
  light?: boolean
  size?: 'default' | 'popup'
  gridColumnGap?: number
  gridRowGap?: number
  /** Popup plates get the page tiles' drop shadow (Israel #2721, AR: "they look a bit flat… try it"). */
  popupShadow?: boolean
}) {
  const STEP = 4
  const [shown, setShown] = useState(initial)
  const visible = images.slice(0, shown)
  const tileFill = tileBg ?? CS_TILE
  const popup = size === 'popup'
  const colGap =
    gridColumnGap ??
    (popup ? CORE_EXPERIENCE_POPUP_DEFAULTS.gridColumnGap : undefined)
  const rowGap =
    gridRowGap ?? (popup ? CORE_EXPERIENCE_POPUP_DEFAULTS.gridRowGap : undefined)
  const popupMobileRowGap = CORE_EXPERIENCE_POPUP_DEFAULTS.gridRowGapMobile

  const renderTile = (
    src: string,
    i: number,
    key?: string | number,
    mobileStack = false,
  ) =>
    tile ? (
      <div
        key={key ?? i}
        className={`flex min-w-0 items-center justify-center ${
          (popup && !popupShadow) || mobileStack
            ? ''
            : 'shadow-[0_0.5vw_0.8vw_rgba(0,0,0,0.4)]'
        } ${mobileStack ? 'w-full' : 'min-w-0 flex-1'}`}
        style={{ backgroundColor: tileFill }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- case-study art */}
        <img
          src={src}
          alt=""
          loading="lazy"
          className={
            popup || mobileStack
              ? 'block h-auto w-full object-contain'
              : 'h-[40vw] w-full object-contain xl:h-[20vw]'
          }
        />
      </div>
    ) : (
      <figure key={key ?? i}>
        {/* eslint-disable-next-line @next/next/no-img-element -- case-study art */}
        <img
          src={src}
          alt=""
          loading="lazy"
          className="block h-auto w-full object-cover"
        />
        {captions?.[i] && (
          <figcaption className={`mt-2 text-[15px] opacity-70 ${CS_M_BODY}`}>
            {captions[i]}
          </figcaption>
        )}
      </figure>
    )

  const gridToggleButton = (() => {
    const btnClass = `relative pb-1 normal-case leading-none after:absolute after:bottom-0 after:left-0 after:h-px after:w-full after:bg-current ${csUiText()} xl:text-[1.46vw] ${CS_M_EXPAND_BTN} ${light ? 'text-white' : ''}`

    if (shown < images.length) {
      return (
        <div className="mt-[42px] flex justify-center lg:mt-10">
          <button
            type="button"
            onClick={() =>
              setShown(popup && tile ? images.length : (n) => n + STEP)
            }
            data-cursor="hover"
            className={btnClass}
          >
            {loadMore}
          </button>
        </div>
      )
    }

    if (shown > initial && images.length > initial) {
      return (
        <div className="mt-[42px] flex justify-center lg:mt-10">
          <button
            type="button"
            onClick={() => setShown(initial)}
            data-cursor="hover"
            className={btnClass}
          >
            {loadLess}
          </button>
        </div>
      )
    }

    return null
  })()

  if (popup && tile) {
    return (
      <>
        {/* Mobile — single column (Figma 4556:39220; 32px under the tab text). */}
        <div
          className="mt-[28px] flex w-full flex-col lg:hidden"
          style={{ gap: popupMobileRowGap }}
        >
          {visible.map((src, i) => renderTile(src, i, undefined, true))}
        </div>
        {/* Desktop — 2-col grid; Sanity contentGap / contentGapInner. */}
        <div
          className="mt-5 hidden w-full grid-cols-2 lg:grid"
          style={{
            columnGap: colGap,
            rowGap: rowGap,
          }}
        >
          {visible.map((src, i) => renderTile(src, i))}
        </div>
        {gridToggleButton}
      </>
    )
  }

  const flatGrid = (
    <div
      className={`grid grid-cols-1 sm:grid-cols-2 ${
        popup ? 'mt-5' : 'mt-8 gap-y-10'
      }`}
      style={{
        columnGap: colGap ?? '5vw',
        rowGap: rowGap ?? (popup ? 24 : 40),
      }}
    >
      {visible.map((src, i) => renderTile(src, i))}
    </div>
  )

  return (
    <>
      {flatGrid}
      {gridToggleButton}
    </>
  )
}

/**
 * Space between the number and a word suffix ("3 Priorities", "5 Days",
 * "2020 Pre-Census Pilot"). Units and symbols stay attached ("65%", "20M+",
 * "$4M", "3.2×", "15hrs", "13pts", "3mins"). Word = capital + lowercase letter.
 */
function statSuffixGap(suffix?: string) {
  return suffix && /^[A-Z][a-z]/.test(suffix) ? ' ' : ''
}

function Stat({
  stat,
  scrollContainer,
}: {
  stat: StatItem
  scrollContainer?: HTMLDivElement | null
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [n, setN] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let raf = 0
    let done = false
    const run = () => {
      if (done) return
      done = true
      const start = performance.now()
      const dur = 1500
      const tick = (t: number) => {
        const k = Math.min(1, (t - start) / dur)
        setN(Math.floor(k * stat.value))
        if (k < 1) raf = requestAnimationFrame(tick)
        else setN(stat.value)
      }
      raf = requestAnimationFrame(tick)
    }
    const pageInternal = window.matchMedia('(min-width: 1024px)').matches
    const root = pageInternal && scrollContainer ? scrollContainer : null
    const io = new IntersectionObserver(
      entries => {
        if (!entries[0].isIntersecting) return
        io.disconnect()
        run()
      },
      { threshold: 0.5, root },
    )
    io.observe(el)
    const scrollTarget: HTMLElement | Window = root ?? window
    const onScroll = () => {
      if (done) return
      const vh = root ? root.clientHeight : window.innerHeight
      const rootTop = root ? root.getBoundingClientRect().top : 0
      const top = el.getBoundingClientRect().top - rootTop
      if (top < vh * 0.85) {
        io.disconnect()
        run()
      }
    }
    scrollTarget.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => {
      io.disconnect()
      scrollTarget.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [stat.value, scrollContainer])

  // QA X14 (Nov 25): the value stays on one line ("3 Services" / "5 Days"
  // wrapped at 128px). A value wider than its column (the hidden copies below,
  // at the full size: the final number and the "0" it counts up from — the
  // digits differ in width) is scaled down just enough to fit; the others
  // keep the full size. Phones keep their fixed 54px. Interim until Israel
  // picks a smaller style for word suffixes (Q25).
  const fullText = `${stat.prefix ?? ''}${stat.value}${statSuffixGap(stat.suffix)}${stat.suffix ?? ''}`
  const zeroText = `${stat.prefix ?? ''}0${statSuffixGap(stat.suffix)}${stat.suffix ?? ''}`
  const measureRef = useRef<HTMLSpanElement>(null)
  const [fit, setFit] = useState(1)
  useEffect(() => {
    const box = ref.current
    const probe = measureRef.current
    if (!box || !probe) return
    const ro = new ResizeObserver(() => {
      const cs = getComputedStyle(box)
      const avail =
        box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
      const need = probe.getBoundingClientRect().width
      setFit(avail > 0 && need > avail ? Math.floor((avail / need) * 1000) / 1000 : 1)
    })
    ro.observe(box)
    ro.observe(probe) // the web font arriving changes the text width
    return () => ro.disconnect()
  }, [fullText, zeroText])
  const valueClass =
    'whitespace-nowrap font-normal leading-none max-lg:!text-[54px] max-lg:!leading-none max-lg:font-thin lg:font-light'
  return (
    <div
      ref={ref}
      className="relative mx-auto flex w-full max-w-[min(400px,100%)] flex-col items-center px-2 text-center max-lg:max-w-none max-lg:items-start max-lg:px-0 max-lg:text-left sm:max-w-none sm:px-3 lg:items-center lg:text-center"
    >
      {/* Clipped so the hidden copy never widens the page. */}
      <span aria-hidden className="pointer-events-none invisible absolute inset-0 overflow-hidden">
        <span
          ref={measureRef}
          className={`inline-flex flex-col items-start ${valueClass}`}
          style={{ fontSize: STATS_BAND_DEFAULTS.valueFontSize }}
        >
          <span>{fullText}</span>
          <span>{zeroText}</span>
        </span>
      </span>
      {/* Impact number — mobile 54px Thin `4551:32024`; desktop light 8.9vw
          (Figma Final Cleanup, all 4 frames). */}
      <p
        className={valueClass}
        style={
          fit < 1
            ? {
                fontSize: `calc(${STATS_BAND_DEFAULTS.valueFontSize} * ${fit})`,
                // Same line box as the full-size values, so the labels line up.
                lineHeight: STATS_BAND_DEFAULTS.valueFontSize,
              }
            : { fontSize: STATS_BAND_DEFAULTS.valueFontSize }
        }
      >
        {stat.prefix}
        {n}
        {statSuffixGap(stat.suffix)}
        {stat.suffix}
      </p>
      <p className="mt-[13px] max-w-[min(360px,100%)] text-[19px] font-bold leading-[1.25] sm:max-w-none lg:mt-5 lg:text-[22px] lg:leading-[1.245]">
        {stat.label}
      </p>
      {stat.note && (
        // Label baseline → note top 39 @1440 (Figma Coral 25:24265; was 25).
        <p className={`max-w-[min(360px,100%)] font-normal leading-[1.245] sm:max-w-none lg:mt-[1.63vw] ${csBodyText()}`}>
          {stat.note}
        </p>
      )}
    </div>
  )
}

