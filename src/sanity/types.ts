import type { PortableTextBlock } from "@portabletext/types";

import type { LegacyPaddingToken, SpacingValue } from "@/lib/appearanceSpacing";
import type { BuildSectionTitles } from "@/lib/build";

export interface SanityColor {
  hex: string;
  alpha?: number;
}

export type AlignToken = "left" | "center" | "right";
export type WidthToken = "narrow" | "default" | "wide" | "full";

/** @deprecated Legacy enum — still read for old Sanity documents. Prefer px numbers. */
export type PaddingToken = LegacyPaddingToken;

export interface Appearance {
  backgroundColor?: SanityColor;
  textColor?: SanityColor;
  paddingTop?: SpacingValue;
  paddingBottom?: SpacingValue;
  paddingLeft?: SpacingValue;
  paddingRight?: SpacingValue;
  contentGap?: SpacingValue;
  contentGapInner?: SpacingValue;
  contentAlignment?: AlignToken;
  maxWidth?: WidthToken;
  /** Image tile / nested card fill (popups, grids). */
  tileBackgroundColor?: SanityColor;
  /** Preview tile / §07 motion (desktop lg+; mobile scales down) / §08 mockup corner radius in px. */
  tileBorderRadius?: number;
  /** Intro / headline column max width in px. */
  introMaxWidth?: number;
  /** Outer content container max width in px. */
  containerMaxWidth?: number;
}

export interface GalleryImage {
  _key: string;
  image?: string;
  caption?: string;
  expandImage?: string;
}

export interface InterventionSlide {
  _key: string;
  title?: string;
  body?: PortableTextBlock[];
  image?: string;
}

export interface CoreExperienceScreen {
  _key: string;
  image?: string;
  label?: string;
  description?: string;
  imageWidth?: number;
  imageHeight?: number;
  appearance?: Appearance;
}

export interface MotionRow {
  _key: string;
  device?: "mobile" | "tablet" | "desktop";
  rowWidthPercent?: number;
  itemGapPercent?: number;
  captionMarginTop?: number;
  tileBackgroundColor?: SanityColor;
  label?: string;
  caption?: string;
  captionAlign?: "below" | "left" | "right";
  posterImage?: string;
  items?: MediaItem[];
}

export interface MediaItem {
  _key: string;
  mediaType: "video" | "image" | "prototype";
  videoUrl?: string;
  videoFile?: string;
  image?: string;
  posterImage?: string;
  embedUrl?: string;
  caption?: string;
}

export interface HighlightCell {
  _key: string;
  videoFile?: string;
  videoMime?: string;
  videoFilename?: string;
  videoUrl?: string;
  posterImage?: string;
  frames?: string[];
  caption?: string;
}

export interface DeviceTab {
  _key: string;
  label: string;
  items?: GalleryImage[];
}

export interface ViewMorePopupPage {
  _key: string;
  popupKicker?: string;
  popupTitle?: string;
  popupBody?: PortableTextBlock[];
  popupTabs?: DeviceTab[];
}

export interface StatItem {
  _key: string;
  value: number;
  prefix?: string;
  suffix?: string;
  label: string;
  note?: string;
}

export interface AccordionEntry {
  _key: string;
  title: string;
  body?: PortableTextBlock[];
  defaultOpen?: boolean;
}

interface Base {
  _key: string;
  appearance?: Appearance;
}

export type Section =
  | (Base & {
      _type: "heroSection";
      image?: string;
      imageMobile?: string;
      caption?: string;
      headingOverride?: string;
    })
  | (Base & {
      _type: "overviewSection";
      sectionTitle?: string;
      body?: PortableTextBlock[];
      serviceCategoryLabel?: string;
      serviceList?: string;
      duration?: string;
      team?: string;
      /** Studio "More details" rows — "Label: text" under Team (Company, Photographers…; Nov 20). */
      details?: { _key: string; label?: string; value?: string }[];
      confidentialityNote?: string;
      ctaLabel?: string;
      ctaUrl?: string;
      sideImage?: string;
      sideVideo?: string;
      sideVideoCard?: boolean;
      /** Video replaces the side image at the image's size (image = poster). */
      sideVideoFill?: boolean;
      sideImageFit?: "cover" | "contain";
      sideImageBackgroundColor?: SanityColor;
      mediaPosition?: "left" | "right";
      copyPaddingTop?: number;
      copyPaddingBottom?: number;
      copyPaddingLeft?: number;
      copyPaddingRight?: number;
      mediaPaddingTop?: number;
      mediaPaddingBottom?: number;
      mediaPaddingTopMobile?: number;
      mediaPaddingBottomMobile?: number;
      mediaWidthMobile?: number;
      mediaPaddingLeft?: number;
      mediaPaddingRight?: number;
      columnGap?: number;
    })
  | (Base & {
      _type: "accordionSection";
      variant: "centered" | "split";
      sectionTitle?: string;
      sideTitle?: string;
      sideBody?: PortableTextBlock[];
      accordionBackgroundColor?: SanityColor;
      accordionTextColor?: SanityColor;
      items?: AccordionEntry[];
    })
  | (Base & {
      _type: "proseSection";
      sectionTitle?: string;
      body?: PortableTextBlock[];
    })
  | (Base & {
      _type: "problemContextSection";
      problemHeading?: string;
      problemBody?: PortableTextBlock[];
      broughtHeading?: string;
      broughtBody?: PortableTextBlock[];
      supportingCopy?: PortableTextBlock[];
    })
  | (Base & {
      _type: "reflectionSection";
      reflectionHeading?: string;
      reflectionBody?: PortableTextBlock[];
      nextStepsHeading?: string;
      nextStepsItems?: string[];
    })
  | (Base & {
      _type: "coreExperience";
      sectionTitle?: string;
      body?: PortableTextBlock[];
      layoutVariant?: "mobileRow" | "desktopGrid";
      previewColumns?: number;
      previewRowStagger?: number;
      viewMoreLabel?: string;
      /** Mobile row, desktop widths: subtle drop shadow under each screen (FDX, Israel Nov 27). */
      screenShadow?: boolean;
      /** Desktop grid, desktop widths: 16 px captions that wrap, at the screen's left edge (OC Links / OC Navigator, Israel Nov 27). */
      largeCaptions?: boolean;
      previewScreens?: CoreExperienceScreen[];
      previewAppearance?: Appearance;
      /** @deprecated horizontal-scroll popup */
      popupScreens?: CoreExperienceScreen[];
      popupKicker?: string;popupTitle?: string;
      popupBody?: PortableTextBlock[];
      popupAppearance?: Appearance;
      popupTabs?: DeviceTab[];
      popupItemsBeforeViewMore?: number;
      popupLoadMoreLabel?: string;
      popupLoadLessLabel?: string;
      /** @deprecated Legacy single band export */
      image?: string;
      /** @deprecated Legacy mobile crop */
      imageMobile?: string;
    })
  | (Base & {
      _type: "mediaSection";
      sectionTitle?: string;
      body?: PortableTextBlock[];
      items?: MediaItem[];
    })
  | (Base & {
      _type: "desktopMotionShowcase";
      sectionTitle?: string;
      layoutVariant?: "single" | "staggeredPair" | "captionBelow" | "oldVsNew";
      /** Staggered pair only: "large" = Galderma KPE geometry (Figma 1015:23688). */
      pairSize?: "coral" | "large";
      body?: PortableTextBlock[];
      videoUrl?: string;
      videoFile?: string;
      posterImage?: string;
      slides?: {
        _key?: string;
        alt?: string;
        image?: string;
        /** Carousel slides only — MP4 that plays in place of the image. */
        video?: string;
      }[];
      carousels?: {
        _key?: string;
        /** Old vs New rows only — the label above the caption. */
        title?: string;
        body?: PortableTextBlock[];
        slides?: {
          _key?: string;
          alt?: string;
          image?: string;
          video?: string;
        }[];
      }[];
      caption?: string;
      ctaLabel?: string;
      ctaUrl?: string;
    })
  | (Base & {
      _type: "gallerySection";
      sectionTitle?: string;
      body?: PortableTextBlock[];
      useDeviceTabs?: boolean;
      showCaptions?: boolean;
      itemsBeforeViewMore?: number;
      loadMoreLabel?: string;
      tabs?: DeviceTab[];
      items?: GalleryImage[];
    })
  | (Base & {
      _type: "showcaseGallery";
      sectionTitle?: string;
      introBody?: PortableTextBlock[];
      expandable?: boolean;
      /** Non-expandable slider: "coverflow" (default, Galderma) or "cards" (Life of a Miner). */
      sliderStyle?: "coverflow" | "cards";
      sliderGap?: number;
      items?: GalleryImage[];
    })
  | (Base & {
      _type: "interventionCarousel";
      sectionTitle?: string;
      introBody?: PortableTextBlock[];
      slides?: InterventionSlide[];
    })
  | (Base & {
      _type: "interventionGrid";
      sectionTitle?: string;
      introBody?: PortableTextBlock[];
      initialVisibleCount?: number;
      readMoreLabel?: string;
      /** View All popup colours (FAS CLOSING row 6, Dec 4); empty = CE popup defaults. */
      popupAppearance?: Appearance;
      items?: GalleryImage[];
    })
  | (Base & {
      _type: "motionShowcase";
      sectionTitle?: string;
      intro?: PortableTextBlock[];
      layoutVariant?:
        | "stacked"
        | "featured"
        | "phoneRow"
        | "crossFunctional"
        | "mobileFlowStack";
      titleMarginBottom?: number;
      titleMarginBottomDesktop?: number;
      introMarginBottom?: number;
      rows?: MotionRow[];
      viewMoreLabel?: string;
      viewMorePopups?: ViewMorePopupPage[];
      popupAppearance?: Appearance;
      popupItemsBeforeViewMore?: number;
      popupLoadMoreLabel?: string;
      popupLoadLessLabel?: string;
    })
  | (Base & {
      _type: "highlightReel";
      sectionTitle?: string;
      layout?: "grid" | "single" | "composite";
      compositeImage?: string;
      compositeImageMobile?: string;
      compositeMaxWidth?: number;
      gridCellMatteColor?: SanityColor;
      gridCellInsetVerticalPercent?: number;
      gridCellInsetHorizontalPercent?: number;
      gridGap?: number;
      singleCardMatteColor?: SanityColor;
      singleCardPadding?: number;
      cells?: HighlightCell[];
    })
  | (Base & {
      _type: "statsSection";
      sectionTitle?: string;
      body?: PortableTextBlock[];
      metricGridGap?: number;
      metricGridGapDesktop?: number;
      titleMarginBottom?: number;
      titleMarginBottomDesktop?: number;
      bodyMarginBottom?: number;
      items?: StatItem[];
    })
  | (Base & {
      _type: "bulletSection";
      sectionTitle?: string;
      items?: string[];
    });

export interface StudyCard {
  slug: string;
  name: string;
  tagline?: string;
  /** Before/after framing — shown in the hero and on the .img card. */
  from?: string;
  to?: string;
  categories: string[];
  image?: string;
  imageLqip?: string;
  /** Optional GIF/MP4 on the Work `.img` card — plays instead of the still. */
  imageMotion?: string;
  imageMotionMime?: string;
  imageMotionFilename?: string;
  heroImage?: string;
  creditNames?: string[];
  tags?: string[];
  accent?: SanityColor;
  span?: "sm" | "md" | "lg";
  /** When true, Work opens the access password gate first (Fas 08/09). */
  passwordProtected?: boolean;
  /** Protected with its own password, not the shared one (the value stays server-side). */
  hasOwnPassword?: boolean;
}

export interface SanityPageSeo {
  title?: string;
  description?: string;
  ogImage?: string;
  ogImageWidth?: number;
  ogImageHeight?: number;
  ogImageAlt?: string;
}

export interface Study extends StudyCard {
  seo?: SanityPageSeo;
  sections: Section[];
}

/** A video's width × height, read from the file (`src/sanity/videoSize.ts`);
 *  a third value `true` when the file has a sound track (sound button, Dec 1). */
export type VideoSize = readonly [width: number, height: number, hasSound?: true];
/** Video URL → size, for every video in a study (QA X1, Nov 25). */
export type VideoSizes = Record<string, VideoSize>;

export interface ToolStackItem {
  label?: string;
  src?: string;
  width?: number;
  height?: number;
}

export interface WorkPageConfig {
  sectionTitle?: string;
  /** Work ".txt" narrative as Portable Text (workProse marks). */
  intro?: PortableTextBlock[];
  enableTextView?: boolean;
  enableImageView?: boolean;
  loadMoreLabel?: string;
  toolStack?: ToolStackItem[];
  toolStackPerRow?: number;
  appearance?: Appearance;
  seo?: SanityPageSeo;
}

export interface SanityNavLink {
  label?: string;
  href?: string;
}

export interface SanityHomePage {
  hero?: PortableTextBlock[];
  storyHref?: string;
  seo?: SanityPageSeo;
}

export interface SanitySiteSettings {
  logoName?: string;
  logoSuffix?: string;
  homePortrait?: string;
  masterPortrait?: string;
  navItems?: SanityNavLink[];
  mobileNavItems?: SanityNavLink[];
  projectNavItems?: SanityNavLink[];
  contactDrawerTitle?: string;
  contactHeading?: string;
  contactPortrait?: string;
  contactSubmitLabel?: string;
  contactSuccessTitle?: string;
  contactSuccessBody?: string;
  contactSendAnotherLabel?: string;
  siteTitle?: string;
  siteDescription?: string;
  favicon?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogImageWidth?: number;
  ogImageHeight?: number;
  ogImageAlt?: string;
  /** Intro video card (Nov 23): video file URL + resolved thumbnail URL. */
  introCardVideo?: string;
  introCardThumbnail?: string;
  introCardKicker?: string;
  introCardText?: string;
  introCardButtonLabel?: string;
  introCardButtonHref?: string;
  introCardHidden?: boolean;
}

// --- Research page (raw Sanity shape) -------------------------------------
// Hero prose / closing / manifesto come back as Portable Text blocks; the
// interactive marks (highlight / sectionLink / link) live in each block's
// markDefs. `src/lib/researchFromSanity.ts` maps this into the render shapes.
export interface SanityResearchArea {
  kicker?: string;
  body?: PortableTextBlock[];
}

export interface SanityNumberedItem {
  title?: string;
  body?: string;
}

export interface SanityResearchPage {
  areas?: SanityResearchArea[];
  closing?: PortableTextBlock[];
  paradigms?: {
    label?: string;
    intro?: string;
    image?: string;
    items?: SanityNumberedItem[];
  };
  principles?: {
    label?: string;
    intro?: string;
    image?: string;
    items?: SanityNumberedItem[];
    conclusionKicker?: string;
    conclusionBody?: string;
  };
  modalities?: {
    kicker?: string;
    statement?: string;
    image?: string;
    items?: string[];
    groups?: { title?: string; items?: string[] }[];
    footnote?: string;
  };
  /** Studio "Show modalities on site"; unset = hidden (Nov 25 evening). */
  showModalities?: boolean;
  manifesto?: PortableTextBlock[];
  /** Studio "Show field notes on site"; unset = hidden (Nov 25). */
  showFieldNotes?: boolean;
  fieldNotes?: {
    place?: string;
    quote?: string;
    methodology?: string;
    themes?: string;
    insight?: string;
    image?: string;
  }[];
  seo?: SanityPageSeo;
}

// --- Teaching / Build / Leadership (raw Sanity shapes) ---------------------
// Prose fields come back as Portable Text; the interactive marks (pill /
// expandPill / term / ref / action / link) live in each block's markDefs. The
// `lib/*FromSanity.ts` mappers turn these into each page's token dialect.
export type SpanTier = "sm" | "md" | "lg";

export interface SanityStudentProject {
  id?: string;
  title?: string;
  headline?: string;
  description?: string;
  span?: SpanTier;
  tint?: string;
  lightArt?: boolean;
  images?: string[];
}

export interface SanityTeachingSection {
  kicker?: string;
  body?: PortableTextBlock[];
  actionKind?: "students" | "exhibition";
  actionText?: string;
}

export interface SanityExhibitionTile {
  tint?: string;
  image?: string;
  label?: string;
  span?: SpanTier;
  posX?: number;
  posXAnchor?: "left" | "right";
  posY?: number;
  posYAnchor?: "top" | "center" | "bottom";
}

export interface SanityTeachingPage {
  intro?: PortableTextBlock[];
  /** Teaching statement & related materials (PDF or link). */
  materials?: {
    _key?: string;
    label?: string;
    href?: string;
    /** CDN URL of the uploaded PDF — unlocked items only (D3, Dec 7). */
    pdfUrl?: string | null;
    /** A PDF is uploaded (locked items get /api/file/teaching/<_key>). */
    hasPdf?: boolean | null;
    /** Locked behind the password dialog (Fas QA Dec 6 N2). */
    passwordProtected?: boolean | null;
    /** The item's own password is set (the value stays server-side). */
    hasOwnPassword?: boolean | null;
  }[];
  sections?: SanityTeachingSection[];
  students?: SanityStudentProject[];
  studentsWorkIntro?: string;
  exhibitionTitle?: string;
  exhibitionHeading?: string;
  exhibitionIntro?: string;
  exhibitionCta?: string;
  exhibitionTiles?: SanityExhibitionTile[];
  seo?: SanityPageSeo;
}

export interface BuildCaseStudyDetail {
  statusLabel?: string;
  trigger?: string;
  observation?: string;
  hypothesis?: string;
  value?: string;
  experiment?: string;
  statusBody?: string;
  checklist?: { done?: boolean; text?: string }[];
  whoFor?: string;
  howItWorks?: string[];
  insights?: string[];
}

export interface SanityBuildProject {
  id?: string;
  title?: string;
  /** Studio "Hide on site" — left out of the Build page entirely. */
  hidden?: boolean;
  tech?: string[];
  span?: SpanTier;
  tint?: string;
  lightArt?: boolean;
  kicker?: string;
  subtitle?: string;
  blurb?: string;
  caseStudyDetail?: BuildCaseStudyDetail;
  images?: string[];
  /** Studio "Popup image (left panel)" — empty = the card image. */
  popupImage?: string;
  outputVisual?: string;
  conceptPreview?: string;
  /** Studio "Popup image panel colour" — empty = #133034. */
  panelColor?: SanityColor;
  /** Studio "Popup image size" — empty = padded. */
  panelImageFit?: "padded" | "fill";
  /** Studio "Live site link" — empty = no link block in the popup. */
  liveUrl?: string;
  /** Studio "Live site link text" — empty = the address without https:// . */
  liveLabel?: string;
}

export interface SanityBuildPage {
  intro?: PortableTextBlock[];
  projects?: SanityBuildProject[];
  /** Studio "Popup section titles" — one set for every project popup. */
  sectionTitles?: Partial<Record<keyof BuildSectionTitles, string>>;
  seo?: SanityPageSeo;
}

export interface SanityLeadershipPage {
  sections?: SanityApproachSection[];
  contactText?: string;
  seo?: SanityPageSeo;
}

export interface SanityApproachSection {
  title?: string;
  static?: boolean;
  blocks?: SanityApproachBlock[];
}

export interface SanityApproachBlock {
  subheading?: string;
  body?: PortableTextBlock[];
}

export interface SanityAboutExpansion {
  keyword?: string;
  body?: PortableTextBlock[];
}

export interface SanityAboutLink {
  _key?: string;
  label?: string;
  href?: string;
  /** CDN URL of the uploaded PDF — only when "Password protected" is
   *  explicitly off (D3, Dec 7); locked links go through /api/file/about/…. */
  pdfUrl?: string | null;
  /** A PDF is uploaded on this link. */
  hasPdf?: boolean | null;
  /** When true, About opens the access password gate before the link. */
  passwordProtected?: boolean | null;
}

export interface SanityAboutPage {
  headline?: string | null;
  intro?: PortableTextBlock[];
  bio?: PortableTextBlock[];
  expansions?: SanityAboutExpansion[];
  links?: SanityAboutLink[];
  /** "CV password" / "Resume password" are set (the values stay server-side). */
  cvHasOwnPassword?: boolean;
  resumeHasOwnPassword?: boolean;
  seo?: SanityPageSeo;
}

export interface SanityTestimonial {
  name: string;
  role: string | null;
  quote: string;
  avatar: string | null;
}

export interface SanityBlogPostItem {
  slug?: string;
  category?: string;
  meta?: string;
  title?: string;
  /** "Categories (filter)": "Design" | "Extractives" | "Research" (Dec 8). */
  categories?: string[] | null;
  kicker?: string;
  description?: string;
  body?: PortableTextBlock[];
  url?: string;
  publishedAt?: string;
  authorName?: string;
  authorAvatar?: string | null;
  cover?: string | null;
  coverBg?: string;
  panelBg?: string;
  panelText?: string;
}

export interface SanityMediaEntry {
  slug?: string;
  format?: string;
  title?: string;
  platform?: string;
  year?: string;
  source?: string;
  detail?: string;
  description?: string;
  themes?: string[];
  video?: string | null;
  videoFile?: string | null;
  thumb?: string | null;
  /** Studio "Feature on the Media page" (Dec 1): takes the .media panel. */
  featured?: boolean | null;
}

export interface SanityPublicationItem {
  title?: string;
  year?: string;
  tag?: string;
  href?: string;
  linkLabel?: string;
  cover?: string;
  /** "Categories (filter)": "Design" | "Extractives" | "Research" (Dec 8). */
  categories?: string[] | null;
}

export interface SanityMediaFeatured {
  title?: string;
  listingBlurb?: string;
  tag?: string;
  comingSoonTitle?: string;
  comingSoonBody?: string;
  earlyAccessLabel?: string;
  earlyAccessUrl?: string | null;
  heroImage?: string | null;
}

export interface SanityBlogsPage {
  posts?: SanityBlogPostItem[];
  currentProjects?: SanityPublicationItem[];
  books?: SanityPublicationItem[];
  journals?: SanityPublicationItem[];
  mediaFeatured?: SanityMediaFeatured | null;
  media?: SanityMediaEntry[];
  seo?: SanityPageSeo;
}

/** Design Again podcast page (PODCAST_PAGE_QUERY; images resolved to URLs). */
export interface SanityPodcastPage {
  /** "Show podcast page" — only `true` turns the page on (podcastPageOn). */
  showPage?: boolean | null;
  /** One image (texture + wordmark); heroLogo was dropped Dec 1. */
  heroImage?: string | null;
  tagline?: string;
  episodes?: {
    _key?: string;
    number?: number;
    title?: string;
    kind?: "video" | "audio";
    duration?: string;
    guests?: { name?: string; role?: string; photo?: string | null }[];
    about?: string;
    videoUrl?: string;
    /** Uploaded audio or video file (URL) and its mimeType (Dec 1). */
    audioFile?: string | null;
    audioFileType?: string | null;
    audioUrl?: string;
  }[];
  articles?: {
    _key?: string;
    title?: string;
    excerpt?: string;
    author?: string;
    date?: string;
    thumbnail?: string | null;
    url?: string;
  }[];
  articlesEmpty?: { title?: string; body?: string; followLabel?: string; followUrl?: string } | null;
  /** `video`: the looping clip in the red card (Dec 2). */
  about?: { title?: string; image?: string | null; video?: string | null; body?: string } | null;
  patternImage?: string | null;
  hosts?: {
    _key?: string;
    label?: string;
    name?: string;
    role?: string;
    photo?: string | null;
    bio?: string;
    /** "More info" columns (Dec 2). */
    focus?: string | null;
    background?: string | null;
    connect?: { _key?: string; label?: string | null; url?: string | null }[] | null;
  }[];
  showSponsors?: boolean;
  sponsorsHeading?: string;
  sponsors?: { _key?: string; name?: string; logo?: string | null; url?: string }[];
  closing?: { heading?: string; body?: string; contactLabel?: string; playLabel?: string } | null;
}
