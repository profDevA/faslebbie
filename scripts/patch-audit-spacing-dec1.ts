/**
 * Dec 1 spacing defaults that the Studio data hides (Israel's END DESIGN / Fas's Nov 24 QA).
 *
 * The Dec 1 code changed four case-study spacing defaults (`src/lib/caseStudyDefaults.ts`,
 * `sanityAppearanceDefaults.ts`, `CaseStudyView.tsx`), but the studies STORE the old value as
 * a number (template prefill from patch-case-study-template-defaults.ts / Studio initial
 * values), and a stored number beats the default. This script UNSETS each field that holds
 * exactly the old value, so the code default applies. It never writes the new number
 * (project rule: never store Figma 1440-artboard gaps as CSS px). All four are desktop-only
 * (≥ 1024): phones / tablets use their own spacing (`max-lg:` classes, `data-cs-m` CSS).
 *
 *   overview-pad    Overview · `copyPaddingLeft`: 48 → empty = code 30
 *                   (OVERVIEW_COPY_COLUMN_PAD_PAGE.paddingLeft; END DESIGN Coral `6:27182` x 30)
 *   reflection-gap  Reflection · `appearance.contentGap` (Reflection text → Next Steps
 *                   heading): 66 → empty = code 49 (REFLECTION_DEFAULTS.contentGap; Coral `6:28529`)
 *   highlights-pad  Project Highlights (grid) · `appearance.paddingTop` / `paddingBottom`:
 *                   96 → empty = code 156 / 156 (HIGHLIGHT_REEL_BAND_DEFAULTS; Coral `6:27826`)
 *   kpe-top         Key Product Experiences (Coral KPE layout = one device per row) ·
 *                   `appearance.paddingTop`: 96 → empty = code 70; bottom stays 96
 *                   (MOTION_MOBILE_FLOW_STACK.bandPaddingTopDesktopPx; Coral `6:27520`)
 *
 * Pinned (read Dec 1): the section keys below and the old value. A pinned field holding
 * another number was customised in Studio: it is SKIPPED with a note (not refused). A field
 * already empty shows as "already". A missing section / wrong `_type` refuses the run.
 * Highlights / KPE are skipped (note) if the band no longer renders with the new default
 * (highlights: not `grid`; KPE: not one device per row). Extra sections that hold the old
 * value but aren't pinned are listed, never touched.
 *
 * APPLY ORDER: only AFTER the code deploy that ships these defaults. Applied before it, the
 * live (old) code falls back to its old defaults 48 / 66 / 96 / 96 = the values stored now,
 * so nothing changes on the page (harmless), but nothing improves either until the code is
 * live. Don't re-run patch-case-study-template-defaults.ts afterwards: it fills empty fields
 * with the code defaults as numbers again.
 *
 * Runner `lib/pinned-field-patch.ts`: dry by default; refuses on an open draft of any selected
 * study; `-- --apply` backs up, writes one transaction (ifRevisionId), reads back.
 *   npx sanity exec scripts/patch-audit-spacing-dec1.ts --with-user-token -- --dry
 *   npx sanity exec scripts/patch-audit-spacing-dec1.ts --with-user-token -- --apply --only=overview-pad,reflection-gap,highlights-pad,kpe-top
 */
import {
  HIGHLIGHT_REEL_BAND_DEFAULTS,
  MOTION_MOBILE_FLOW_STACK,
  OVERVIEW_COPY_COLUMN_PAD_PAGE,
  REFLECTION_DEFAULTS,
} from "../src/lib/caseStudyDefaults";
import { client, main, run, type Change } from "./lib/pinned-field-patch";

type GroupName = "overview-pad" | "reflection-gap" | "highlights-pad" | "kpe-top";

const GROUPS: {
  group: GroupName;
  sectionType: string;
  fields: { path: string; name: string }[];
  old: number;
  /** New code default (checked against this checkout's code). */
  next: number;
  code: number;
  what: string;
  effect: string;
  /** Pinned [doc, section _key]. */
  pinned: [string, string][];
}[] = [
  {
    group: "overview-pad",
    sectionType: "overviewSection",
    fields: [{ path: "copyPaddingLeft", name: "copy padding left" }],
    old: 48,
    next: 30,
    code: OVERVIEW_COPY_COLUMN_PAD_PAGE.paddingLeft,
    what: "Overview",
    effect: "with the Dec 1 code: desktop Overview text starts 30 from the column edge, not 48",
    pinned: [
      ["cs-2020-us-census-benefit-calculator", "fecacd42c230"],
      ["cs-acme-lending", "31f36f7f2d20"],
      ["cs-circle", "ff27e8d7770a"],
      ["cs-coral-health", "f56b8c341dbf"],
      ["cs-design-assist-ai", "1ebafafec97d"],
      ["cs-diamond-valuation-ai", "1a48d65cf8d3"],
      ["cs-experian-boost", "2670df368bd9"],
      ["cs-financial-data-exchange", "cc7497d615db"],
      ["cs-forever-a-surfer", "904356fd45f3"],
      ["cs-galderma", "607094ab741e"],
      ["cs-life-of-a-miner-vr", "6d7f6983842d"],
      ["cs-memory-tubes", "ea04b79141fd"],
      ["cs-oc-digital-resource-navigator", "06fa4d2d4920"],
      ["cs-oc-links", "78ea468be728"],
      ["cs-remote-assistant-object-detection", "1c9613d2688d"],
      ["cs-snapback-lifestyle", "07dc0d0ed2d2"],
      ["cs-vuforia-chalk", "f59f81ecc196"],
      ["cs-vuforia-expert-capture", "6dbb20f02a1c"],
    ],
  },
  {
    group: "reflection-gap",
    sectionType: "reflectionSection",
    fields: [{ path: "appearance.contentGap", name: "content gap (text → Next Steps)" }],
    old: 66,
    next: 49,
    code: REFLECTION_DEFAULTS.contentGap,
    what: "Reflection",
    effect: "with the Dec 1 code: desktop Next Steps heading 49 below the Reflection text, not 66",
    pinned: [
      ["cs-2020-us-census-benefit-calculator", "3467c99eac09"],
      ["cs-acme-lending", "03c0cb4ceb49"],
      ["cs-circle", "19f733de8359"],
      ["cs-coral-health", "36972663ce87"],
      ["cs-design-assist-ai", "c7cd28b137b8"],
      ["cs-diamond-valuation-ai", "e89aa9678b16"],
      ["cs-experian-boost", "1d5d8864c15a"],
      ["cs-financial-data-exchange", "7af6b72d2c54"],
      ["cs-forever-a-surfer", "24f6405eab92"],
      ["cs-galderma", "e8083633e4a5"],
      ["cs-life-of-a-miner-vr", "1122be37de0d"],
      ["cs-memory-tubes", "3f0f51399527"],
      ["cs-oc-digital-resource-navigator", "879082842f6b"],
      ["cs-oc-links", "c2d0250e2590"],
      ["cs-remote-assistant-object-detection", "fae2cf463794"],
      ["cs-snapback-lifestyle", "d0020175e68c"],
      ["cs-vuforia-chalk", "292575163a54"],
      ["cs-vuforia-expert-capture", "c42de778766b"],
    ],
  },
  {
    group: "highlights-pad",
    sectionType: "highlightReel",
    fields: [
      { path: "appearance.paddingTop", name: "padding top" },
      { path: "appearance.paddingBottom", name: "padding bottom" },
    ],
    old: 96,
    next: 156,
    code: HIGHLIGHT_REEL_BAND_DEFAULTS.paddingTop,
    what: "Project Highlights",
    effect: "with the Dec 1 code: desktop grid band 156 instead of 96 (as the 10 grid bands already empty)",
    pinned: [
      ["cs-coral-health", "b6a0dbfe695c"],
      ["cs-experian-boost", "fcca7acf339e"],
      ["cs-financial-data-exchange", "bbd7377944ac"],
    ],
  },
  {
    group: "kpe-top",
    sectionType: "motionShowcase",
    fields: [{ path: "appearance.paddingTop", name: "padding top" }],
    old: 96,
    next: 70,
    code: MOTION_MOBILE_FLOW_STACK.bandPaddingTopDesktopPx,
    what: "Key Product Experiences",
    effect: "with the Dec 1 code: desktop KPE title 70 below the band top, not 96 (bottom stays 96)",
    pinned: [
      ["cs-coral-health", "224981ecc65a"],
      ["cs-experian-boost", "65b19252b7f5"],
      ["cs-diamond-valuation-ai", "9f2d1de9871a"],
    ],
  },
];

type Sec = {
  _key: string;
  _type: string;
  copyPaddingLeft?: unknown;
  layout?: string | null;
  layoutVariant?: string | null;
  rowItems?: (number | null)[] | null;
  appearance?: { paddingTop?: unknown; paddingBottom?: unknown; contentGap?: unknown } | null;
};
type Study = { _id: string; title?: string; sections?: Sec[] | null };

const get = (sec: Sec, path: string): unknown =>
  path.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), sec);

/** Same choice as CaseStudyView's motion dispatch: 'stacked' + one device per row = Coral KPE band. */
function kpeLayout(s: Sec): string {
  const raw = s.layoutVariant ?? "stacked";
  const rows = s.rowItems ?? [];
  if (!rows.length) return `${raw}, no rows (band not shown)`;
  return raw === "stacked" && rows.every((n) => (n ?? 0) <= 1) ? "mobileFlowStack" : raw;
}
/** Does the band render with the new default? */
function usesNewDefault(group: GroupName, s: Sec): string | null {
  if (group === "highlights-pad") {
    const layout = s.layout ?? "grid";
    return layout === "grid" ? null : `layout "${layout}" keeps the 96 default`;
  }
  if (group === "kpe-top") {
    const layout = kpeLayout(s);
    return layout === "mobileFlowStack" ? null : `renders as ${layout}, default stays 96`;
  }
  return null;
}

main(async () => {
  // This checkout must hold the Dec 1 defaults the patch exists for.
  const wrong = GROUPS.filter((g) => g.code !== g.next);
  if (wrong.length)
    throw new Error(
      `code defaults in this checkout aren't the Dec 1 ones (${wrong.map((g) => `${g.group} ${g.code} ≠ ${g.next}`).join(", ")}) — nothing to apply`,
    );

  const studies = await client.fetch<Study[]>(
    `*[_type == "caseStudy" && !(_id in path("drafts.**"))] | order(_id) {
      _id, title,
      "sections": sections[_type in $types]{
        _key, _type, copyPaddingLeft, layout, layoutVariant,
        "rowItems": rows[]{ "n": count(items) }.n,
        "appearance": appearance{ paddingTop, paddingBottom, contentGap }
      }
    }`,
    { types: GROUPS.map((g) => g.sectionType) },
  );
  const byId = new Map(studies.map((s) => [s._id, s]));
  const name = (id: string) => byId.get(id)?.title ?? id;

  const changes: Change[] = [];
  const notes: string[] = [
    "APPLY ORDER: apply only AFTER the code deploy that ships the Dec 1 defaults (30 / 49 / 156 / 70). Before it, live falls back to the OLD code defaults 48 / 66 / 96 / 96 = today's stored values: no change on the page (harmless), and no effect until the code is live.",
    `code defaults in this checkout: Overview copy left ${OVERVIEW_COPY_COLUMN_PAD_PAGE.paddingLeft}, Reflection gap ${REFLECTION_DEFAULTS.contentGap}, Highlights grid ${HIGHLIGHT_REEL_BAND_DEFAULTS.paddingTop} / ${HIGHLIGHT_REEL_BAND_DEFAULTS.paddingBottom}, KPE top ${MOTION_MOBILE_FLOW_STACK.bandPaddingTopDesktopPx} (bottom ${MOTION_MOBILE_FLOW_STACK.bandPaddingBottomDesktopPx})`,
    "desktop only (≥ 1024); phones / tablets keep their own spacing",
  ];

  for (const g of GROUPS) {
    const pinnedKeys = new Set(g.pinned.map(([doc, key]) => `${doc}/${key}`));
    for (const [doc, key] of g.pinned) {
      const sec = byId.get(doc)?.sections?.find((s) => s._key === key);
      // Missing section / doc: let the runner refuse (sectionType check).
      if (sec) {
        const why = usesNewDefault(g.group, sec);
        if (why) {
          notes.push(`SKIP [${g.group}] ${name(doc)} ${key}: ${why} — not touched`);
          continue;
        }
      }
      for (const f of g.fields) {
        const cur = sec ? get(sec, f.path) : undefined;
        if (sec && cur !== undefined && cur !== null && cur !== g.old) {
          notes.push(`SKIP [${g.group}] ${name(doc)} · ${g.what} ${key} · ${f.name} = ${JSON.stringify(cur)} (customised, not ${g.old}) — not touched`);
          continue;
        }
        changes.push({
          group: g.group,
          doc,
          path: `sections[_key=="${key}"].${f.path}`,
          label: `${name(doc)} · ${g.what} · ${f.name}`,
          sectionType: g.sectionType,
          from: g.old,
          to: undefined,
          effect: g.effect,
        });
      }
    }
    // Not pinned: listed only.
    const extraOld: string[] = [];
    const extraEmpty: string[] = [];
    for (const st of studies) {
      for (const sec of st.sections ?? []) {
        if (sec._type !== g.sectionType || pinnedKeys.has(`${st._id}/${sec._key}`)) continue;
        if (usesNewDefault(g.group, sec)) {
          if (g.fields.some((f) => get(sec, f.path) === g.old))
            notes.push(`left alone [${g.group}] ${name(st._id)} ${sec._key} holds ${g.old}: ${usesNewDefault(g.group, sec)}`);
          continue;
        }
        const vals = g.fields.map((f) => get(sec, f.path));
        if (vals.some((v) => v === g.old)) extraOld.push(`${name(st._id)} ${sec._key}`);
        else if (vals.every((v) => v === undefined || v === null)) extraEmpty.push(name(st._id));
      }
    }
    if (extraOld.length)
      notes.push(`NOT PINNED [${g.group}] also hold ${g.old} (not touched; add them if wanted): ${extraOld.join(", ")}`);
    if (extraEmpty.length)
      notes.push(`[${g.group}] already empty, move with the code deploy alone (${extraEmpty.length}): ${extraEmpty.join(", ")}`);
  }

  await run({
    name: "patch-audit-spacing-dec1",
    title: "unset the old spacing values so the Dec 1 code defaults apply (Overview 30, Reflection 49, Highlights 156, KPE top 70)",
    changes,
    notes,
  });
  console.log(
    "\n  APPLY ORDER: after the code deploy that ships the Dec 1 defaults. Before it the page doesn't change (old defaults = stored values); after the deploy without this patch it doesn't change either (stored values win).",
  );
});
