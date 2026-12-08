import { defineQuery } from "next-sanity";

import { SANITY_IMAGE_PROJ } from "./image";

const img = SANITY_IMAGE_PROJ;

const appearanceFields = `backgroundColor, textColor, paddingTop, paddingBottom, paddingLeft, paddingRight, contentGap, contentGapInner, contentAlignment, maxWidth, tileBackgroundColor, tileBorderRadius, introMaxWidth, containerMaxWidth`;

const appearanceProj = `appearance{ ${appearanceFields} }`;

// Image fields keep crop/hotspot — resolveSanityImages() in fetch.ts applies them.
const sectionsProj = `sections[]{
  _type,
  _key,
  ${appearanceProj},
  _type == "heroSection" => {
    "image": image${img},
    "imageMobile": imageMobile${img},
    caption,
    headingOverride
  },
  _type == "overviewSection" => {
    sectionTitle, body, serviceCategoryLabel, serviceList, duration, team,
    details[]{ _key, label, value },
    confidentialityNote, ctaLabel, ctaUrl,
    "sideImage": sideImage${img},
    "sideVideo": sideVideo.asset->url,
    sideVideoCard, sideVideoFill,
    sideImageFit, sideImageBackgroundColor,
    mediaPosition,
    copyPaddingTop, copyPaddingBottom, copyPaddingLeft, copyPaddingRight,
    mediaPaddingTop, mediaPaddingBottom, mediaPaddingLeft, mediaPaddingRight,
    mediaPaddingTopMobile, mediaPaddingBottomMobile, mediaWidthMobile,
    columnGap
  },
  _type == "accordionSection" => {
    variant, sectionTitle, sideTitle, sideBody, accordionBackgroundColor, accordionTextColor,
    items[]{ _key, title, body, defaultOpen }
  },
  _type == "proseSection" => { sectionTitle, body },
  _type == "problemContextSection" => {
    problemHeading, problemBody, broughtHeading, broughtBody, supportingCopy
  },
  _type == "reflectionSection" => {
    reflectionHeading, reflectionBody, nextStepsHeading, nextStepsItems
  },
  _type == "coreExperience" => {
    sectionTitle, body, layoutVariant, previewColumns, previewRowStagger, viewMoreLabel,
    screenShadow, largeCaptions,
    previewScreens[]{
      _key, label, description, imageWidth, imageHeight,
      "image": image${img},
      appearance{ ${appearanceFields} }
    },
    previewAppearance{ ${appearanceFields} },
    popupKicker, popupTitle,
    popupBody,
    popupAppearance{ ${appearanceFields} },
    popupItemsBeforeViewMore, popupLoadMoreLabel, popupLoadLessLabel,
    popupTabs[]{
      _key, label,
      items[]{ _key, caption, "image": image${img} }
    },
    "image": image${img},
    "imageMobile": imageMobile${img}
  },
  _type == "mediaSection" => {
    sectionTitle, body,
    items[]{
      _key, mediaType, videoUrl,
      "videoFile": videoFile.asset->url,
      "image": image${img},
      "posterImage": posterImage${img},
      embedUrl, caption
    }
  },
  _type == "desktopMotionShowcase" => {
    sectionTitle, body, caption, ctaLabel, ctaUrl, layoutVariant, pairSize,
    videoUrl,
    "videoFile": videoFile.asset->url,
    "posterImage": posterImage${img},
    slides[]{ _key, alt, "image": image${img} },
    carousels[]{
      _key, title, body,
      slides[]{ _key, alt, "image": image${img}, "video": video.asset->url }
    }
  },
  _type == "gallerySection" => {
    sectionTitle, body, useDeviceTabs, showCaptions, itemsBeforeViewMore, loadMoreLabel,
    tabs[]{ _key, label, items[]{ _key, "image": image${img}, caption } },
    items[]{ _key, "image": image${img}, caption }
  },
  _type == "showcaseGallery" => {
    sectionTitle, introBody, expandable, sliderStyle,
    items[]{ _key, "image": image${img}, caption, "expandImage": expandImage${img} }
  },
  _type == "interventionCarousel" => {
    sectionTitle, introBody,
    slides[]{ _key, title, body, "image": image${img} }
  },
  _type == "interventionGrid" => {
    sectionTitle, introBody, initialVisibleCount, readMoreLabel,
    popupAppearance{ ${appearanceFields} },
    items[]{ _key, "image": image${img}, caption, "expandImage": expandImage${img} }
  },
  _type == "motionShowcase" => {
    sectionTitle, intro, layoutVariant,
    viewMoreLabel,
    popupAppearance{ ${appearanceFields} },
    popupItemsBeforeViewMore, popupLoadMoreLabel, popupLoadLessLabel,
    viewMorePopups[]{
      _key, popupKicker, popupTitle, popupBody,
      popupTabs[]{
        _key, label,
        items[]{ _key, caption, "image": image${img} }
      }
    },
    rows[]{
      _key, device, label, caption, captionAlign, rowWidthPercent,
      "posterImage": posterImage${img},
      items[]{
        _key, mediaType, videoUrl,
        "videoFile": videoFile.asset->url,
        "image": image${img},
        "posterImage": posterImage${img},
        embedUrl, caption
      }
    }
  },
  _type == "highlightReel" => {
    sectionTitle, layout, compositeMaxWidth,
    gridCellMatteColor, gridCellInsetVerticalPercent, gridCellInsetHorizontalPercent, gridGap,
    singleCardMatteColor, singleCardPadding,
    "compositeImage": compositeImage${img},
    "compositeImageMobile": compositeImageMobile${img},
    cells[]{
      _key, caption,
      "videoFile": videoFile.asset->url,
      "videoMime": videoFile.asset->mimeType,
      "videoFilename": videoFile.asset->originalFilename,
      videoUrl,
      "posterImage": posterImage${img},
      "frames": frames[]${img}
    }
  },
  _type == "statsSection" => {
    sectionTitle, body, items[]{ _key, value, prefix, suffix, label, note }
  },
  _type == "bulletSection" => { sectionTitle, items }
}`;

const cardProj = `
  "slug": slug.current,
  "name": title,
  tagline,
  from,
  to,
  "categories": coalesce(categories[]->title, []),
  "image": cardThumbnail${img},
  "imageLqip": cardThumbnail.asset->metadata.lqip,
  "imageMotion": cardThumbnailMotion.asset->url,
  "imageMotionMime": cardThumbnailMotion.asset->mimeType,
  "imageMotionFilename": cardThumbnailMotion.asset->originalFilename,
  "heroImage": sections[_type == "heroSection"][0].image${img},
  "creditNames": cardCreditNames,
  "tags": cardTags,
  accent,
  span,
  passwordProtected,
  "hasOwnPassword": passwordProtected == true && defined(accessPassword) && accessPassword != ""
`;

const seoProj = `seo{
  title, description, ogImageAlt,
  "ogImage": ogImage${img},
  "ogImageWidth": ogImage.asset->metadata.dimensions.width,
  "ogImageHeight": ogImage.asset->metadata.dimensions.height
}`;

// All studies with full section content, ordered — powers the case-study pages
// (findStudy: the study + its neighbours). /work uses STUDY_CARDS_QUERY (Dec 7).
export const ALL_STUDIES_QUERY = defineQuery(`*[_type == "caseStudy" && !(_id in path("drafts.**"))] | order(orderRank asc){
  ${cardProj},
  ${seoProj},
  ${sectionsProj}
}`);

// Lightweight card list — the /work wall + .txt links (getStudyCards).
export const STUDY_CARDS_QUERY = defineQuery(`*[_type == "caseStudy" && !(_id in path("drafts.**"))] | order(orderRank asc){
  ${cardProj}
}`);

export const CATEGORIES_QUERY = defineQuery(`*[_type == "category"] | order(orderRank asc).title`);

export const WORK_PAGE_QUERY = defineQuery(`*[_type == "workPage"][0]{
  sectionTitle, intro, enableTextView, enableImageView,
  toolStackPerRow,
  toolStack[]{
    label,
    "src": logo${img},
    "width": logo.asset->metadata.dimensions.width,
    "height": logo.asset->metadata.dimensions.height
  },
  ${appearanceProj},
  ${seoProj}
}`);

export const HOME_PAGE_QUERY = defineQuery(`*[_type == "homePage"][0]{
  hero, storyHref,
  ${seoProj}
}`);

export const SITE_SETTINGS_QUERY = defineQuery(`*[_type == "siteSettings"][0]{
  logoName, logoSuffix,
  "homePortrait": homePortrait${img},
  "masterPortrait": masterPortrait${img},
  navItems[]{ label, href },
  mobileNavItems[]{ label, href },
  projectNavItems[]{ label, href },
  contactDrawerTitle, contactHeading, contactSubmitLabel,
  contactSuccessTitle, contactSuccessBody, contactSendAnotherLabel,
  "contactPortrait": contactPortrait${img},
  siteTitle, siteDescription, ogTitle, ogDescription, ogImageAlt,
  "favicon": favicon${img},
  "ogImage": ogImage${img},
  "ogImageWidth": ogImage.asset->metadata.dimensions.width,
  "ogImageHeight": ogImage.asset->metadata.dimensions.height,
  "introCardVideo": introCardVideo.asset->url,
  "introCardThumbnail": introCardThumbnail${img},
  introCardKicker, introCardText, introCardButtonLabel, introCardButtonHref,
  introCardHidden
}`);

// Sitemap: published studies with the fields the sitemap needs (no sections).
export const SITEMAP_STUDIES_QUERY = defineQuery(`*[_type == "caseStudy" && !(_id in path("drafts.**")) && defined(slug.current)] | order(orderRank asc){ "slug": slug.current, passwordProtected, _updatedAt }`);

export const STUDY_SLUGS_QUERY = defineQuery(`*[_type == "caseStudy" && !(_id in path("drafts.**")) && defined(slug.current)].slug.current`);

const researchProseProj = `{
  ...,
  children[]{
    ...,
    _type == "aboutPhoto" => { "src": image${img}, alt }
  }
}`;

export const RESEARCH_PAGE_QUERY = defineQuery(`*[_type == "researchPage"][0]{
  areas[]{ kicker, "body": body[]${researchProseProj} },
  "closing": closing[]${researchProseProj},
  paradigms{ label, intro, "image": image${img}, items[]{ title, body } },
  principles{ label, intro, "image": image${img}, items[]{ title, body }, conclusionKicker, conclusionBody },
  modalities{ kicker, statement, "image": image${img}, items, groups[]{ title, items }, footnote },
  showModalities,
  manifesto,
  showFieldNotes,
  fieldNotes[]{ place, quote, methodology, themes, insight, "image": image${img} },
  ${seoProj}
}`);

// D3 (Dec 7): `pdfUrl` only for unlocked items — a locked item's file address
// stays on the server; the page links to /api/file/teaching/<_key> instead.
export const TEACHING_PAGE_QUERY = defineQuery(`*[_type == "teachingPage"][0]{
  intro,
  materials[]{
    _key, label, href, passwordProtected,
    "pdfUrl": select(passwordProtected != true => pdf.asset->url),
    "hasPdf": defined(pdf.asset),
    "hasOwnPassword": passwordProtected == true && defined(password) && password != ""
  },
  sections[]{ kicker, body, actionKind, actionText },
  students[]{
    id, title, headline, description, span, tint, lightArt,
    "images": images[]${img}
  },
  studentsWorkIntro,
  exhibitionTitle,
  exhibitionHeading,
  exhibitionIntro,
  exhibitionCta,
  exhibitionTiles[]{
    tint, label, span, posX, posXAnchor, posY, posYAnchor,
    "image": image${img}
  },
  ${seoProj}
}`);

export const BUILD_PAGE_QUERY = defineQuery(`*[_type == "buildPage"][0]{
  intro,
  projects[]{
    id, title, hidden, tech, span, tint, lightArt, kicker, subtitle, blurb,
    panelColor, panelImageFit, liveUrl, liveLabel,
    caseStudyDetail{
      statusLabel, trigger, observation, hypothesis, value, experiment, statusBody,
      checklist[]{ done, text },
      whoFor, howItWorks, insights
    },
    "images": images[]${img},
    "popupImage": popupImage${img},
    "outputVisual": outputVisual${img},
    "conceptPreview": conceptPreview${img}
  },
  sectionTitles{
    trigger, observation, hypothesis, value, experiment, status, checklist,
    whoFor, howItWorks, outputVisuals, insights, liveSite
  },
  ${seoProj}
}`);

export const LEADERSHIP_PAGE_QUERY = defineQuery(`*[_type == "leadershipPage"][0]{
  sections[]{
    title,
    static,
    blocks[]{ subheading, body }
  },
  contactText,
  ${seoProj}
}`);

// About's bio is Portable Text carrying INLINE objects (logo chips, cycling
// tags, a photo). Blocks come back raw, so the photo's asset ref has to be
// resolved to a URL inside `children` — hence the projection into the block's
// children rather than a flat field select.
const aboutProseProj = `{
  ...,
  children[]{
    ...,
    _type == "aboutPhoto" => { "src": image${img} }
  }
}`;

// D3 (Dec 7): links[].pdfUrl only when "Password protected" is explicitly off;
// a locked link (or an unset one, which CV / Resume treat as locked) links to
// /api/file/about/... instead (lib/aboutFromSanity).
export const ABOUT_PAGE_QUERY = defineQuery(`*[_type == "aboutPage"][0]{
  headline,
  "intro": intro[]${aboutProseProj},
  "bio": bio[]${aboutProseProj},
  expansions[]{
    keyword,
    "body": body[]${aboutProseProj}
  },
  links[]{
    _key, label, href, passwordProtected,
    "pdfUrl": select(passwordProtected == false => pdf.asset->url),
    "hasPdf": defined(pdf.asset)
  },
  "cvHasOwnPassword": defined(cvPassword) && cvPassword != "",
  "resumeHasOwnPassword": defined(resumePassword) && resumePassword != "",
  ${seoProj}
}`);

// Server-only — never project `accessPassword` into client page props.
export const ACCESS_PASSWORD_QUERY = defineQuery(
  `*[_type == "siteSettings"][0]{ accessPassword }`,
);

// Server-only (/api/access) — a case study's own password, if it has one.
export const STUDY_ACCESS_PASSWORD_QUERY = defineQuery(
  `*[_type == "caseStudy" && slug.current == $slug && !(_id in path("drafts.**"))][0]{ passwordProtected, accessPassword }`,
);

// Server-only (/api/access) — the About CV / Resume own passwords, if set.
export const ABOUT_LINK_PASSWORDS_QUERY = defineQuery(
  `*[_type == "aboutPage" && !(_id in path("drafts.**"))][0]{ cvPassword, resumePassword }`,
);

// Server-only (/api/access) — a locked Teaching material's own password, if
// set (Studio → Teaching Page → "Teaching statement & materials", N2 Dec 6).
export const TEACHING_MATERIAL_PASSWORD_QUERY = defineQuery(
  `*[_type == "teachingPage" && !(_id in path("drafts.**"))][0].materials[_key == $key][0]{ passwordProtected, password }`,
);

// Server-only (/api/file) — everything the file route needs for an About
// link: where the file is and which password opens it.
export const ABOUT_FILE_QUERY = defineQuery(
  `*[_type == "aboutPage" && !(_id in path("drafts.**"))][0]{
    links[]{ _key, label, href, passwordProtected, "pdfUrl": pdf.asset->url, "pdfMime": pdf.asset->mimeType },
    cvPassword,
    resumePassword
  }`,
);

// Server-only (/api/file) — one Teaching item: its file and password.
export const TEACHING_FILE_QUERY = defineQuery(
  `*[_type == "teachingPage" && !(_id in path("drafts.**"))][0].materials[_key == $key][0]{
    _key, label, href, passwordProtected, password, "pdfUrl": pdf.asset->url, "pdfMime": pdf.asset->mimeType
  }`,
);

// "What people are saying" testimonials, ordered — powers the About modal.
export const TESTIMONIALS_QUERY = defineQuery(`*[_type == "testimonial"] | order(orderRank asc){
  name, role, quote, "avatar": photo${img}
}`);

// Body "Image (legacy)" blocks (_type "image") are projected without "...":
// a spread block keeps its top-level asset ref, resolveSanityImages() then
// takes the whole block for an image and swaps it for a URL string, and
// PortableText drops it ("Unknown block type") — Ade, Dec 1: inline blog
// images never showed. "url" resolves to a CDN URL string.
export const BLOGS_PAGE_QUERY = defineQuery(`*[_type == "blogsPage"][0]{
  posts[]{ slug, category, meta, title, categories, kicker, description, body[]{
    _type == "image" => { _type, _key, alt, "url": @${img} },
    _type != "image" => {
      ...,
      markDefs[]{ ... },
      _type == "blogBodyImage" => {
        "url": image${img},
        alt,
        caption,
        size,
        align
      },
      _type == "blogDivider" => { style },
      _type == "blogCodeBlock" => { language, filename, code },
      _type == "blogVideoEmbed" => { url, caption, aspect },
      _type == "blogCta" => { label, href, style, blank },
      _type == "blogPullQuote" => { quote, attribution, cite },
      _type == "blogTable" => {
        caption,
        headerRow,
        rows[]{ cells[] }
      },
      _type == "blogCallout" => {
        tone,
        title,
        body[]{ ..., markDefs[]{ ... } }
      }
    }
  }, url, publishedAt, authorName, "authorAvatar": authorAvatar${img}, coverBg, panelBg, panelText, "cover": cover${img} },
  currentProjects[]{ title, tag, year, href, linkLabel, "cover": cover${img}, categories },
  books[]{ title, tag, year, href, linkLabel, "cover": cover${img}, categories },
  journals[]{ title, tag, year, href, linkLabel, "cover": cover${img} },
  mediaFeatured{
    title, listingBlurb, tag, comingSoonTitle, comingSoonBody,
    earlyAccessLabel, earlyAccessUrl,
    "heroImage": heroImage${img}
  },
  media[]{ slug, format, title, platform, year, source, detail, description, themes, video, "videoFile": videoFile.asset->url, "thumb": thumb${img}, featured },
  ${seoProj}
}`);

// Design Again podcast page (/blogs/media/design-again-podcast = About,
// …/episodes, …/articles). One hero image since Dec 1 (heroLogo dropped);
// the episode upload takes audio or video, told apart by its mimeType.
export const PODCAST_PAGE_QUERY = defineQuery(`*[_type == "podcastPage"][0]{
  showPage,
  "heroImage": heroImage${img},
  tagline,
  episodes[]{
    _key, number, title, kind, duration,
    guests[]{ name, role, "photo": photo${img} },
    about, videoUrl,
    "audioFile": audioFile.asset->url,
    "audioFileType": audioFile.asset->mimeType,
    audioUrl
  },
  articles[]{ _key, title, excerpt, author, date, "thumbnail": thumbnail${img}, url },
  articlesEmpty{ title, body, followLabel, followUrl },
  about{ title, "image": image${img}, "video": video.asset->url, body },
  "patternImage": patternImage${img},
  hosts[]{ _key, label, name, role, "photo": photo${img}, bio, focus, background, connect[]{ _key, label, url } },
  showSponsors,
  sponsorsHeading,
  sponsors[]{ _key, name, "logo": logo${img}, url },
  closing{ heading, body, contactLabel, playLabel }
}`);
