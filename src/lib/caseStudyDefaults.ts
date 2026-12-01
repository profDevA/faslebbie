/** Template defaults (Figma Coral) — used when Sanity appearance fields are empty. */

export const REFLECTION_DEFAULTS = {
  backgroundColor: "#171717",
  paddingTop: 63,
  paddingBottom: 63,
  /** Reflection text → Next Steps heading, desktop (phones: `max-lg:!gap-[60px]`).
   *  49 = END DESIGN Coral `6:28529` (text ends 10444, heading 10493); Israel's
   *  Final QA, Nov 26 ("match the spacing in Figma"). Was 66. Dec 1. Also
   *  Studio's initial value; the 18 studies store 66 (template prefill). */
  contentGap: 49,
  contentGapInner: 20,
} as const;

export const OVERVIEW_SIDE_TEAL = "#52747e";

/** Overview copy-column fill (Coral). Empty Studio color inherits `.cs-page` white. */
export const OVERVIEW_BAND_BACKGROUND = "#e3e3db";

export const OVERVIEW_COPY_COLUMN_PAD = {
  paddingTop: 56,
  paddingBottom: 80,
  paddingLeft: 0,
  paddingRight: 0,
} as const;

/** Full-page route (`/work/[slug]`) — Figma Acme overview gutters. Left 30
 *  (Dec 1; was 48): the Overview copy starts at x 30 @1440 like the hero
 *  caption and My Approach (Fas's Nov 24 QA, CSQA X3; END DESIGN Coral
 *  `6:27182` x 30, Final Cleanup Snapback `65:12947`). Desktop only (phones
 *  use `max-lg:!px-5`). Also Studio's initial value for a new Overview;
 *  the 18 studies store 48 (template prefill), so they need the data change. */
export const OVERVIEW_COPY_COLUMN_PAD_PAGE = {
  paddingTop: 56,
  paddingBottom: 80,
  paddingLeft: 30,
  paddingRight: 64,
} as const;

export const OVERVIEW_MEDIA_COLUMN_PAD = {
  paddingTop: 0,
  paddingBottom: 0,
  paddingLeft: 0,
  paddingRight: 0,
} as const;

export const OVERVIEW_MEDIA_COLUMN_PAD_PAGE = {
  paddingTop: 0,
  paddingBottom: 0,
  paddingLeft: 0,
  paddingRight: 0,
} as const;

/** Overlay mobile media inset when left/right Studio fields are empty. */
export const OVERVIEW_MEDIA_MOBILE_INSET = 0;

/**
 * Overview mobile device (Figma `4551:31160`) — 167×362 phone, 82px above/below.
 * Studio mediaPadding is desktop-only; do not reuse those numbers here.
 */
export const OVERVIEW_MEDIA_MOBILE_PHONE = {
  widthPx: 167,
  paddingTop: 82,
  paddingBottom: 82,
} as const;

/**
 * Overview desktop side video (Figma `4556:37605`) — 286px phone in the 1440
 * frame, as vw so it scales with the window. Studio media padding still applies.
 */
export const OVERVIEW_MEDIA_DESKTOP_VIDEO_WIDTH_VW = (286 / 1440) * 100;

/**
 * Same, for a landscape (desktop / tablet screen) video — OC Links Overview
 * desktop screen (Figma `4004:113285`), 499px in the 1440 frame. The phone cap
 * made Acme / OC Links unreadable (Saqib, Nov 1).
 */
export const OVERVIEW_MEDIA_DESKTOP_LANDSCAPE_VIDEO_WIDTH_VW = (499 / 1440) * 100;

/**
 * Same, on phones, as % of the band (mobile QA round 2 R1, Nov 23): the mean
 * laptop width of the mobile Figma frames, 288 of 393 — OC Links `559:39633`
 * ≈ 270, OC Navigator `559:43635` ≈ 283, Acme `239:28621` ≈ 294, Vuforia Chalk
 * `51:145848` ≈ 303. Portrait phone videos keep `OVERVIEW_MEDIA_MOBILE_PHONE`.
 */
export const OVERVIEW_MEDIA_MOBILE_LANDSCAPE_VIDEO_WIDTH_PCT = (288 / 393) * 100;

export const OVERVIEW_COLUMN_GAP = 40;

/** Accordion split panel (Design Process column). */
export const ACCORDION_PANEL_BACKGROUND = "#ffffff";

/** Acme Lending full-page — Design Process accordion panel (Figma Holistic). */
export const ACME_ACCORDION_PANEL_BACKGROUND = "#4c79c8";

/** Case studies authored for the full-page template first (also render in Work overlay). */
export const PAGE_TEMPLATE_SLUGS = ["acme-lending"] as const;

/** §10 Highlight reel — tiles fill the cell (Figma `4556:38244`). */
export const HIGHLIGHT_REEL_GRID_DEFAULTS = {
  cellMatteColor: "#d4e9d7",
  cellInsetVerticalPercent: 0,
  cellInsetHorizontalPercent: 0,
  gridGap: 14,
} as const;

/**
 * §10 Highlight reel, grid layout — desktop band rhythm (Dec 1; Fas's Nov 24
 * QA, CSQA Census #28 / Nov 27 audit). Figma "END DESIGN +DEV 2027" @1440:
 * title 157 below the band top, grid 74 below the title's top (24 title +
 * 50), 156 under the grid — Coral `6:27826`, Acme `6:18303` (Census
 * `11:57665` 166 / 115 / 166 is its own 3 × 3). Was the 'lg' preset 96 / 96
 * and a 64 title gap (title 96, grid 185). Phones keep the `data-cs-m`
 * padding (59 / 69) and the 29 title gap. Single / composite keep 96 / 64.
 */
export const HIGHLIGHT_REEL_BAND_DEFAULTS = {
  paddingTop: 156,
  paddingBottom: 156,
  titleMarginBottomDesktop: 50,
} as const;

/** §10 Highlight reel — single rotating card (Memory Tubes, AR Handbook). */
export const HIGHLIGHT_REEL_SINGLE_DEFAULTS = {
  cardMatteColor: "#ffffff",
  cardPadding: 4,
} as const;

/** §10 Highlight reel — one static board image (Experian Boost Figma 3778:130432). */
export const HIGHLIGHT_REEL_COMPOSITE_DEFAULTS = {
  maxWidth: 973,
} as const;

/** §04 Core Experience — per-screen card fallback when band preview appearance is empty. */
export const CORE_EXPERIENCE_SCREEN_APPEARANCE = {
  tileBackgroundColor: "#ffffff",
} as const;

/** §09 Impact — metric grid gaps (Figma 2110:40267). */
/** Mobile title → media/grid/stats gap on every case-study band (Fas Oct 13). */
export const CS_M_MEDIA_GAP = 50;

export const STATS_BAND_DEFAULTS = {
  /** Mobile — Figma `4551:32024` (65 between stats, 43 under title). */
  metricGridGap: 65,
  /** Desktop from 1280 (Nov 30 team call: Fas wants the outer two numbers
   *  further out, centre unchanged; Israel "just 50px" → 56 + 50). Was 56 =
   *  Figma `4556:38231`. The Studio gap / margin fields aren't in the page
   *  query (queries.ts statsSection), so these defaults are what renders. */
  metricGridGapDesktop: 106,
  /** 1024–1279 keep the Figma 56: the desktop gap is capped at this there,
   *  so a 106 from Studio doesn't squeeze the iPad / small-laptop columns. */
  metricGridGapTablet: 56,
  titleMarginBottom: 43,
  titleMarginBottomDesktop: 64,
  bodyMarginBottom: 48,
  /** Mobile number box `4551:32024` is 54px. Desktop: 128 light @1440 =
   *  8.9vw (Figma Final Cleanup Coral 25:24265 / Census 261:47843: a "3" is
   *  90 px of ink; Reckless Light 128 gives 90). Was WP 8.5vw regular (85). */
  valueFontSizeMobile: 54,
  valueFontSize: "clamp(60px, 8.9vw, 168px)",
  /** 3-number grid cap. Was 1280; 1344 = the whole band at 1440 (1440 − 2 ×
   *  48 gutter), so the wider gap moves the outer numbers out instead of only
   *  narrowing the columns (Nov 30). Below 1280 the band is narrower than
   *  either cap, so nothing changes there. */
  gridMaxWidth: 1344,
} as const;

/** §06 Research Artifacts expandable slider. */
export const SHOWCASE_ARTIFACT_DEFAULTS = {
  sliderGap: 20,
  /** Research Artifacts slider from 1024 (Figma Final Cleanup, same on all 4
   *  frames — Coral 25:23886: 360-wide slides at x 140 / 540 / 940 @1440):
   *  gap 40 = 2.78vw, side margins 140 = 9.72vw. Was 20px / 3.5vw. */
  sliderGapDesktopVw: 2.78,
} as const;

/** §07 Motion showcase band. */
export const MOTION_SHOWCASE_BAND_DEFAULTS = {
  /** Mobile — Figma 4507:23964 (50 under the title). */
  titleMarginBottom: 50,
  /** Coral KPE (Figma 4556:37938), was 56. The Studio title-margin fields
   *  aren't in the GROQ projection, so this default is what renders. */
  titleMarginBottomDesktop: 105,
  introMarginBottom: 40,
} as const;

/**
 * §07 Stacked motion — non-Coral phones/tablets in a simple row (Experian etc.).
 */
export const MOTION_STACKED_MOBILE = {
  deviceGapPx: 11,
  betweenRowsGapPx: 48,
  captionMarginTopPx: 20,
} as const;

/**
 * §07 `mobileFlowStack` — Coral KPE.
 * One phone + one tablet (first item of each row).
 * Mobile Figma `4551:31510` — phone 167×362, tablet 292×396; both captions span
 * the full 301px column (not the device width).
 * Desktop Figma `4556:37938` — phone 286×620 in a 488px item, tablet 438×593 in
 * a 515px item; captions span the item. The tablet item starts 72px above the
 * end of the phone item (side-by-side stagger). Israel #2530, Oct 19.
 */
export const MOTION_MOBILE_FLOW_STACK = {
  betweenRowsGapPx: 105,
  phoneMaxWidthPx: 167,
  tabletMaxWidthPx: 292,
  captionMarginTopPx: 50,
  captionMaxWidthPx: 301,
  titleMarginBottomMobile: 40,
  titleMarginBottomDesktop: 105,
  phoneMaxWidthDesktopPx: 286,
  tabletMaxWidthDesktopPx: 438,
  /**
   * Landscape screen (laptop / desktop motion, wider than tall) — Israel's
   * Final QA rows 77 / 97 (Nov 26: "make the desktop mockup a bit bigger"),
   * Figma "END DESIGN +DEV 2027" Census `11:57452` / OC Navigator `6:40824`:
   * 632 wide from x 720 (the band's centre) with its caption 632 wide below.
   * Portrait tablets (Coral's iPad) keep the 438 above.
   */
  screenMaxWidthDesktopPx: 632,
  /** 632 / 1440 — the screen scales below 1440 (columns keep their gap at 1280). */
  screenWidthDesktopVw: 43.89,
  captionMaxWidthDesktopPhonePx: 488,
  captionMaxWidthDesktopTabletPx: 515,
  captionMarginTopDesktopPx: 29,
  captionMarginTopDesktopTabletPx: 44,
  /** Negative = the next row starts before the previous one ends. */
  betweenRowsGapDesktopPx: -72,
  /**
   * KPE bands built from desktop-motion carousels / mockups (OC Links, Circle,
   * Acme — Saqib Oct 26: match Coral KPE). Laptop / desktop screens use the
   * Coral tablet size above. Circle's slides are two phones side by side
   * (each ≈ 0.489 of the image width), so these make each phone ≈ 286 / 167.
   */
  phonePairMaxWidthDesktopPx: 585,
  phonePairMaxWidthPx: 341,
  /**
   * Desktop band padding when Studio's is empty (Dec 1; Fas's Nov 24 QA,
   * CSQA Census #22). END DESIGN Coral `6:27520` and Census `11:57229`: title
   * 70 below the band top (was the 'lg' preset 96); title → device 130 = live
   * already. Bottom stays 96 (Figma: Coral 159, Census 79). Phones use the
   * `data-cs-m` default (68).
   */
  bandPaddingTopDesktopPx: 70,
  bandPaddingBottomDesktopPx: 96,
} as const;

/** §07 Motion row — device strip + caption. */
export const MOTION_ROW_DEFAULTS = {
  /** Work popup desktop row — Figma Census 2229:30437 (~728px in 1099 modal). */
  rowWidthPercentOverlayDesktop: 66,
  /** Work popup featured mobile — Figma Census 2229:30257 (~245px in 1099 modal). */
  rowWidthPercentOverlayFeaturedMobile: 22,
  rowWidthPercent: 54,
  itemGapPercent: 3,
  captionMarginTop: 28,
  tileBackgroundColor: "#ffffff",
} as const;

/** §07 — assets are pre-rounded PNGs; CSS radius is off unless Studio sets a clip. */
export const MOTION_RADIUS_SCALE = {
  stacked: { desktop: 14, mobile: 4 },
  featured: { desktop: 24, mobile: 12 },
} as const;

/** §07 Featured motion band — cream mobile (Figma Census 2229:30253). */
export const MOTION_FEATURED_BAND_DEFAULTS = {
  backgroundColor: "#e3e3db",
} as const;

/** §07 Cross-functional motion band — AR Handbook (Figma 4152:122925 desktop / 4152:125655 mobile). */
export const MOTION_CROSS_FUNCTIONAL_DEFAULTS = {
  /**
   * Desktop canvas, full viewport width. Figma 1440×2256 minus the empty
   * 8.83% above the first device (Oct 26) — so title → first device = 105,
   * like Coral KPE (was 69 + ~199 = 266). Slot tops re-based to this height.
   */
  bandAspectRatio: "1440 / 2057",
  titleMarginBottomMobile: 50,
  titleMarginBottomDesktop: 105,
  mobileStackGap: 80,
  /** Centred phone in the mobile stack — Coral KPE 167 (was 141, Figma 4152:125660). */
  mobilePhoneMaxWidth: 167,
  /** Centred tablet in the mobile stack — Coral KPE 292 (was full width). RealWear / desktop stay full width. */
  mobileTabletMaxWidth: 292,
  /** @deprecated stack is full width within band gutter on mobile — kept for Studio overrides if needed. */
  mobileDeviceMaxWidth: 323,
  /** Device → caption gap on mobile stack (Figma 4152:125659–667 @ 323px). */
  mobileCaptionGapPx: [20, 34, 34] as const,
  /** Slot anchors (% of the 1440×2057 canvas — Figma 4152:122925, re-based Oct 26). */
  slots: [
    {
      left: "7.05%",
      /** Was 8.83% of 2256 (empty space above, removed). */
      top: "0%",
      /** 286 / 1440 — Coral KPE phone (was 16.33%). */
      width: "19.86%",
      /** Caption box — Figma AR 6:50769 (454 wide; was 270 from 6:50313). Desktop only. */
      captionMaxWidth: 454,
      /** Phone's bottom (689) → caption (724.3) @ 1440, Figma 6:50646 (Israel
       *  row 109, Nov 27; was 713 − 684.5 from 6:50313) — vw so the gap scales
       *  with the full-bleed band width. */
      captionGapVw: 2.451,
      zIndex: 30,
    },
    {
      /**
       * iPad — Israel's Final QA row 111 (Nov 26: "make the iPad view a bit
       * bigger"). Figma "END DESIGN +DEV 2027" AR `6:50313` / `6:50646` /
       * `6:51081`: the device (bezel included, as in the exports) is 593 wide
       * from x 743, its top 571 below the phone's. Was 438 at 61.72% / 28.29%
       * (Coral KPE tablet, Oct 26).
       */
      left: "51.6%",
      /** 571 / 2057 */
      top: "27.76%",
      /** 593 / 1440 */
      width: "41.18%",
      /** Figma 6:50772 (was 351). */
      captionMaxWidth: 454,
      /** Bezel bottom (1195) → caption (1244.1), Figma 6:50646 (was 1220 − 1187.7). */
      captionGapVw: 3.403,
      zIndex: 10,
    },
    {
      left: "6.96%",
      /** (66.49% − 8.83%) × 2256 / 2057 */
      top: "63.24%",
      width: "49.66%",
      /** Figma 6:50775 (was 366). */
      captionMaxWidth: 454,
      /** Screen bottom (1977) → caption (2016.05), Figma 6:50646 (was 2003 − 1976.7). */
      captionGapVw: 2.712,
      zIndex: 20,
    },
  ] as const,
} as const;

/** §07 Featured motion band — mobile stack (Figma FDX 3928:49325 / 3928:49660). */
export const MOTION_FEATURED_MOBILE_DEFAULTS = {
  contentMaxWidth: 344,
  /** Coral KPE phone (MOTION_MOBILE_FLOW_STACK.phoneMaxWidthPx), was 148. */
  mockupWidth: 167,
  stackGap: 79,
  sectionPaddingY: 66,
  mockupRadius: 12,
  captionTitleSize: 14,
  captionBodySize: 16,
} as const;

/** §07 Motion showcase — phone row (Figma DVA 4001:76397 / 4001:79990). */
export const MOTION_PHONE_ROW_DEFAULTS = {
  /** Desktop strip — 3 × ~286 phones + 2 gaps (was Figma 4002:86609 ~802px). */
  bandMaxWidth: 960,
  columnGap: 45,
  /** Mobile 2+1 grid — Figma 4001:79990 content ~345px. */
  mobileMaxWidth: 345,
  mobileColumnGap: 31,
  mobileRowGap: 31,
  /**
   * All phones scale to this px height. 628 makes DVA's frames (~0.455 w/h)
   * ≈ 286 wide = Coral KPE phone (Saqib Oct 26); was 512 (Figma 4002:86612).
   */
  phoneHeightDesktop: 628,
  /** Figma 4002:87856 frame height at 393. */
  phoneHeightMobile: 350,
  /** Desktop intro — Figma 4001:76571 (440×105 at x=957 on 1440). */
  introMaxWidth: 440,
  /** Copy sits under the right mockup, 73px in from its left edge (as at 802 / 638). */
  introOffsetLeft: 742,
  introMarginTopDesktop: 56,
  introMarginTopMobile: 32,
} as const;

/** §07 Featured motion band — US Census mobile (Figma 3999:55762). */
export const MOTION_FEATURED_MOBILE_CENSUS_DEFAULTS = {
  contentMaxWidth: 344,
  /** Coral KPE phone (MOTION_MOBILE_FLOW_STACK.phoneMaxWidthPx), was 135. */
  mockupWidth: 167,
  stackGap: 57,
  sectionPaddingY: 66,
  mockupRadius: 15,
  captionTitleSize: 14,
  captionBodySize: 16,
} as const;

/** /work page shell — optional band tint (empty = page default). */
export const WORK_PAGE_APPEARANCE_DEFAULTS = {
  paddingTop: 0,
  paddingBottom: 0,
} as const;

/** Vertical stack gap on mobile bands — not page-template contentGap (96px desktop). */
export const BAND_STACK_GAP_MOBILE = 24;

/** Oct 2026 mobile QA — CE, artifacts, highlights, intervention grids (Fas: ~4 + expand). */
export const MOBILE_DENSE_GRID_CAP = 4;

/** §03 Problem Context → What I Brought (Figma 3719:64934 desktop, 4001:79393 mobile). */
export const PROBLEM_CONTEXT_SUBSECTION_GAP = {
  mobile: 32,
  desktop: 60,
} as const;

/** §08 Desktop motion showcase — centred mockup + bottom-right copy. */
export const DESKTOP_MOTION_SHOWCASE_DEFAULTS = {
  /** Census Figma 2229:30432 */
  mockupMaxWidth: 762,
  /** Acme Figma 3795:152730 — art includes frame, shadow, and radius */
  mockupMaxWidthWide: 873,
  /**
   * Coral Marketing Website laptop on a 1440 artboard (Figma 2110:40096 /
   * Israel “third desktop section”). 762 looked small vs KPE + Figma.
   * Studio `appearance.containerMaxWidth` overrides.
   */
  mockupMaxWidthMarketing: 1176,
  /** Staggered-pair sliders — Figma 4004:116820 mockups 578/1444; scale with the band, no px cap. */
  /** Poster carousel slide (AR Handbook KPE sliders) */
  slideTransitionMs: 780,
  /** CSS easing — smooth deceleration (track translateX) */
  slideTransitionEasing: "cubic-bezier(0.45, 0.05, 0.15, 1)",
} as const;

/** Core Experience band — desktop staggered rows (Figma 2271:58148 Acme / 3999:59093 Census). */
export const CORE_EXPERIENCE_BAND_DESKTOP_DEFAULTS = {
  columns: 2,
  columnGap: 43,
  /** Acme 2271:58148 row blocks — 87px. Census 3999:59093 uses 116px (Sanity contentGapInner). */
  rowGap: 87,
  rowStagger: 145,
  cardBackground: "#ffffff",
  cardBorderRadius: 25,
  /** Mobile stack for desktopGrid bands (Figma 3928:7320). */
  mobileStackGap: 40,
  mobileStackBorderRadius: 12,
  mobileTileMaxWidth: 323,
  imageAspectWidth: 762,
  imageAspectHeight: 467,
} as const;

/** desktopGrid band shell rhythm — Figma 3999:59093 / 2271:58148 (Acme shares layout; row gap via Sanity). */
/**
 * CE desktop grid tiles. Band padding and title / View All gaps come from
 * Studio like every CE band (Coral 60 / 40) — the old 120 / 64 / 96 overrides
 * were dropped Oct 21.
 */
export const CORE_EXPERIENCE_DESKTOP_GRID_BAND_GAPS = {
  /** Tile bottom → caption (Figma ~38px). */
  captionGap: 38,
} as const;

/** Core Experience band — mobile phone row (Coral). */
export const CORE_EXPERIENCE_BAND_MOBILE_DEFAULTS = {
  columnGap: 32,
  cardBackground: "#ffffff",
  /** Coral mobile row — rounded-xl. Override per study in previewAppearance. */
  tileBorderRadius: 12,
  imageAspectWidth: 210,
  imageAspectHeight: 483,
} as const;

/** Core Experience band — mobile 2-col rows (Figma 3928:15359 Experian / 3928:29088 Coral). */
export const CORE_EXPERIENCE_BAND_MOBILE_GRID_DEFAULTS = {
  columns: 2,
  /** Figma mobile band content width. */
  maxWidth: 330,
  columnGap: 37,
  /** Figma 3928:15359 — ~22px between row groups (not 50). */
  rowGap: 22,
  captionGap: 27,
  /** 375px QA — one horizontal inset + tighter rhythm (not Figma 37px gutter at full shell width). */
  mobileViewport: {
    /** ~22.5px each side @375 → 330px artboard. */
    shellPaddingX: 22,
    /** Coral mobile template 4507:23693 — 37 / 105 / 27. */
    columnGap: 37,
    rowGap: 105,
    captionGap: 27,
    shellStackGap: 16,
    bandPaddingY: 40,
  },
  /** Figma column ~139.12px. */
  tileMaxWidth: 139,
  tileBorderRadius: 10,
} as const;

/** Core Experience View More popup — full width by default; tune in popupAppearance.
 *  introMaxWidth is template render-only (caseStudyDefaults); not stored in Sanity. */
export const CORE_EXPERIENCE_POPUP_DEFAULTS = {
  contentAlignment: "left" as const,
  paddingTop: 40,
  paddingBottom: 48,
  paddingLeft: 20,
  paddingRight: 20,
  contentGap: 24,
  contentGapInner: 12,
  tileBackgroundColor: "#4f6b76",
  introMaxWidth: 960,
  gridColumnGap: 16,
  gridRowGap: 24,
  /** Mobile single-column stack (Figma 4556:39220) — not Sanity contentGapInner. */
  gridRowGapMobile: 42,
  /** Popup device tab bar — Figma 3928:22982. */
  tabGap: 46,
} as const;
