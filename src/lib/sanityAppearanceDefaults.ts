/**
 * Figma / template defaults as Sanity appearance objects — single source for
 * schema initialValue and backfill patches. Render fallbacks stay in
 * caseStudyDefaults.ts + appearanceSpacing.ts until fields are stored.
 */
import {
  CORE_EXPERIENCE_BAND_DESKTOP_DEFAULTS,
  CORE_EXPERIENCE_BAND_MOBILE_DEFAULTS,
  CORE_EXPERIENCE_POPUP_DEFAULTS,
  HIGHLIGHT_REEL_BAND_DEFAULTS,
  REFLECTION_DEFAULTS,
} from "@/lib/caseStudyDefaults";
import { gapDefault, padDefaults } from "@/lib/appearanceSpacing";

export type SanityColorValue = {
  _type: "color";
  hex: string;
  alpha: number;
  hsl: {
    _type: "hslaColor";
    h: number;
    s: number;
    l: number;
    a: number;
  };
  hsv: {
    _type: "hsvaColor";
    h: number;
    s: number;
    v: number;
    a: number;
  };
  rgb: {
    _type: "rgbaColor";
    r: number;
    g: number;
    b: number;
    a: number;
  };
};

function hexChannel(hex: string) {
  const h = hex.replace("#", "");
  const full =
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h.slice(0, 6);
  const int = parseInt(full, 16);
  return {
    r: (int >> 16) & 255,
    g: (int >> 8) & 255,
    b: int & 255,
  };
}

function rgbToHsl(r: number, g: number, b: number, a: number) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
        break;
      case gn:
        h = ((bn - rn) / d + 2) / 6;
        break;
      default:
        h = ((rn - gn) / d + 4) / 6;
        break;
    }
  }
  return { h: h * 360, s, l, a };
}

function rgbToHsv(r: number, g: number, b: number, a: number) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const v = max;
  const d = max - min;
  const s = max === 0 ? 0 : d / max;
  let h = 0;
  if (max !== min) {
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return { h: h * 360, s, v, a };
}

/** Full @sanity/color-input shape — hex-only objects break the Studio picker (renders blank). */
export function sanityColor(hex: string, alpha = 1): SanityColorValue {
  const { r, g, b } = hexChannel(hex);
  const hsl = rgbToHsl(r, g, b, alpha);
  const hsv = rgbToHsv(r, g, b, alpha);
  return {
    _type: "color",
    hex,
    alpha,
    hsl: { _type: "hslaColor", ...hsl },
    hsv: { _type: "hsvaColor", ...hsv },
    rgb: { _type: "rgbaColor", r, g, b, a: alpha },
  };
}

const mdOverlay = padDefaults("md", false);
const lgOverlay = padDefaults("lg", false);
const mdPage = padDefaults("md", true);

/** §11 Reflection — Figma 2110:41713 */
export const REFLECTION_APPEARANCE_DEFAULTS = {
  backgroundColor: sanityColor(REFLECTION_DEFAULTS.backgroundColor),
  textColor: sanityColor("#ffffff"),
  paddingTop: REFLECTION_DEFAULTS.paddingTop,
  paddingBottom: REFLECTION_DEFAULTS.paddingBottom,
  contentGap: REFLECTION_DEFAULTS.contentGap,
  contentGapInner: REFLECTION_DEFAULTS.contentGapInner,
  contentAlignment: "center" as const,
  maxWidth: "default" as const,
};

/** §07 Key Product Experiences — slate band */
export const MOTION_SHOWCASE_APPEARANCE_DEFAULTS = {
  backgroundColor: sanityColor("#52747e"),
  paddingTop: lgOverlay.paddingTop,
  paddingBottom: lgOverlay.paddingBottom,
  contentGap: gapDefault("lg", false),
  contentAlignment: "center" as const,
  maxWidth: "default" as const,
};

/** §05 Design Process split band — sage tint */
export const ACCORDION_APPEARANCE_DEFAULTS = {
  backgroundColor: sanityColor("#99B29D", 0.4),
  paddingTop: mdOverlay.paddingTop,
  paddingBottom: mdOverlay.paddingBottom,
  contentGap: gapDefault("md", false),
  contentAlignment: "left" as const,
  maxWidth: "default" as const,
};

/** §06 Research Artifacts — dark band #171717 (Israel #2721: not pure black) */
export const SHOWCASE_GALLERY_APPEARANCE_DEFAULTS = {
  backgroundColor: sanityColor("#171717"),
  textColor: sanityColor("#ffffff"),
  paddingTop: mdOverlay.paddingTop,
  paddingBottom: mdOverlay.paddingBottom,
  contentGap: gapDefault("lg", false),
  contentAlignment: "left" as const,
  maxWidth: "default" as const,
};

/** §03 Problem Context — centred prose (overlay baseline) */
export const PROBLEM_CONTEXT_APPEARANCE_DEFAULTS = {
  paddingTop: mdOverlay.paddingTop,
  paddingBottom: mdOverlay.paddingBottom,
  contentGap: gapDefault("md", false),
  contentAlignment: "center" as const,
  maxWidth: "default" as const,
};

/** §03 full-page route uses taller prose band */
export const PROBLEM_CONTEXT_PAGE_APPEARANCE_DEFAULTS = {
  ...PROBLEM_CONTEXT_APPEARANCE_DEFAULTS,
  paddingTop: mdPage.paddingTop,
  paddingBottom: mdPage.paddingBottom,
  contentGap: gapDefault("md", true),
};

function bandAppearance(padLevel: "md" | "lg") {
  const pad = padDefaults(padLevel, false);
  return {
    paddingTop: pad.paddingTop,
    paddingBottom: pad.paddingBottom,
    contentGap: gapDefault(padLevel, false),
    contentAlignment: "left" as const,
    maxWidth: "default" as const,
  };
}

/** §04 Core Experience band */
export const CORE_EXPERIENCE_BAND_APPEARANCE_DEFAULTS = bandAppearance("md");

/** §04 View More popup — layout/colors stored in Sanity; intro width stays in caseStudyDefaults. */
export const CORE_EXPERIENCE_POPUP_APPEARANCE_DEFAULTS = {
  contentAlignment: CORE_EXPERIENCE_POPUP_DEFAULTS.contentAlignment,
  paddingTop: CORE_EXPERIENCE_POPUP_DEFAULTS.paddingTop,
  paddingBottom: CORE_EXPERIENCE_POPUP_DEFAULTS.paddingBottom,
  paddingLeft: CORE_EXPERIENCE_POPUP_DEFAULTS.paddingLeft,
  paddingRight: CORE_EXPERIENCE_POPUP_DEFAULTS.paddingRight,
  contentGap: CORE_EXPERIENCE_POPUP_DEFAULTS.contentGap,
  contentGapInner: CORE_EXPERIENCE_POPUP_DEFAULTS.contentGapInner,
  tileBackgroundColor: sanityColor(
    CORE_EXPERIENCE_POPUP_DEFAULTS.tileBackgroundColor,
  ),
};

/** §07 cross-functional View More — Figma 4290:23592 sage band, dark tiles. */
export const MOTION_SHOWCASE_POPUP_APPEARANCE_DEFAULTS = {
  contentAlignment: CORE_EXPERIENCE_POPUP_DEFAULTS.contentAlignment,
  paddingTop: CORE_EXPERIENCE_POPUP_DEFAULTS.paddingTop,
  paddingBottom: CORE_EXPERIENCE_POPUP_DEFAULTS.paddingBottom,
  paddingLeft: CORE_EXPERIENCE_POPUP_DEFAULTS.paddingLeft,
  paddingRight: CORE_EXPERIENCE_POPUP_DEFAULTS.paddingRight,
  contentGap: CORE_EXPERIENCE_POPUP_DEFAULTS.contentGap,
  contentGapInner: CORE_EXPERIENCE_POPUP_DEFAULTS.contentGapInner,
  backgroundColor: sanityColor("#bbcdbe"),
  textColor: sanityColor("#000000"),
  tileBackgroundColor: sanityColor("#4d585a"),
};

export function coreExperiencePreviewAppearanceDefaults(
  layoutVariant?: string,
) {
  const mobile = layoutVariant !== "desktopGrid";
  return {
    contentGap: mobile
      ? CORE_EXPERIENCE_BAND_MOBILE_DEFAULTS.columnGap
      : CORE_EXPERIENCE_BAND_DESKTOP_DEFAULTS.columnGap,
    contentGapInner: mobile
      ? undefined
      : CORE_EXPERIENCE_BAND_DESKTOP_DEFAULTS.rowGap,
    tileBackgroundColor: sanityColor(
      mobile
        ? CORE_EXPERIENCE_BAND_MOBILE_DEFAULTS.cardBackground
        : CORE_EXPERIENCE_BAND_DESKTOP_DEFAULTS.cardBackground,
    ),
  };
}

/** §08 Desktop motion */
export const DESKTOP_MOTION_APPEARANCE_DEFAULTS = bandAppearance("md");

function interventionBandAppearance(bg: string) {
  return {
    backgroundColor: sanityColor(bg),
    textColor: sanityColor("#000000"),
    paddingTop: mdOverlay.paddingTop,
    paddingBottom: mdOverlay.paddingBottom,
    contentGap: gapDefault("lg", false),
    contentAlignment: "left" as const,
    maxWidth: "wide" as const,
  };
}

/** Design Assist carousel — Figma 3719:64984 */
export const INTERVENTION_CAROUSEL_APPEARANCE_DEFAULTS =
  interventionBandAppearance("#e9eef7");

/** Design Assist grid — Figma 3719:65044 */
export const INTERVENTION_GRID_APPEARANCE_DEFAULTS =
  interventionBandAppearance("#d5cfdd");

/** @deprecated use INTERVENTION_CAROUSEL_APPEARANCE_DEFAULTS */
export const INTERVENTION_BAND_APPEARANCE_DEFAULTS =
  INTERVENTION_CAROUSEL_APPEARANCE_DEFAULTS;

/** §09 Impact */
export const STATS_APPEARANCE_DEFAULTS = {
  ...bandAppearance("lg"),
  contentGapInner: 48,
};

/** §10 Highlight reel */
/** A new highlights band starts as a grid: Figma's 156 / 156 (Dec 1; was the
 *  'lg' preset 96 / 96). Render fallback: HIGHLIGHT_REEL_BAND_DEFAULTS. */
export const HIGHLIGHT_REEL_APPEARANCE_DEFAULTS = {
  ...bandAppearance("lg"),
  paddingTop: HIGHLIGHT_REEL_BAND_DEFAULTS.paddingTop,
  paddingBottom: HIGHLIGHT_REEL_BAND_DEFAULTS.paddingBottom,
};

/** Section _type → band appearance defaults (overlay / Coral popup baseline). */
export const SECTION_APPEARANCE_DEFAULTS: Record<
  string,
  Record<string, unknown>
> = {
  reflectionSection: REFLECTION_APPEARANCE_DEFAULTS,
  motionShowcase: MOTION_SHOWCASE_APPEARANCE_DEFAULTS,
  accordionSection: ACCORDION_APPEARANCE_DEFAULTS,
  showcaseGallery: SHOWCASE_GALLERY_APPEARANCE_DEFAULTS,
  problemContextSection: PROBLEM_CONTEXT_APPEARANCE_DEFAULTS,
  coreExperience: CORE_EXPERIENCE_BAND_APPEARANCE_DEFAULTS,
  desktopMotionShowcase: DESKTOP_MOTION_APPEARANCE_DEFAULTS,
  interventionCarousel: INTERVENTION_CAROUSEL_APPEARANCE_DEFAULTS,
  interventionGrid: INTERVENTION_GRID_APPEARANCE_DEFAULTS,
  statsSection: STATS_APPEARANCE_DEFAULTS,
  highlightReel: HIGHLIGHT_REEL_APPEARANCE_DEFAULTS,
  proseSection: PROBLEM_CONTEXT_APPEARANCE_DEFAULTS,
  bulletSection: bandAppearance("md"),
  mediaSection: bandAppearance("md"),
};

/** Nested appearance keys on specific section types. */
export const SECTION_NESTED_APPEARANCE_DEFAULTS: Record<
  string,
  { field: string; defaults: Record<string, unknown> | ((section: Record<string, unknown>) => Record<string, unknown>) }[]
> = {
  coreExperience: [
    {
      field: "popupAppearance",
      defaults: CORE_EXPERIENCE_POPUP_APPEARANCE_DEFAULTS,
    },
    {
      field: "previewAppearance",
      defaults: (section) =>
        coreExperiencePreviewAppearanceDefaults(
          section.layoutVariant as string | undefined,
        ),
    },
  ],
};

export function mergeAppearanceDefaults(
  existing: Record<string, unknown> | undefined | null,
  defaults: Record<string, unknown>,
): { next: Record<string, unknown>; changed: string[] } {
  const next: Record<string, unknown> = {
    _type: "appearance",
    ...(existing ?? {}),
  };
  const changed: string[] = [];

  for (const [key, value] of Object.entries(defaults)) {
    if (value === undefined) continue;
    const cur = next[key];
    if (cur !== null && cur !== undefined) continue;
    next[key] = value;
    changed.push(key);
  }

  return { next, changed };
}
