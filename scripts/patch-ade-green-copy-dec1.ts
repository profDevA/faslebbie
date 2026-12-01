/**
 * Ade's GREEN (final) case-study copy that never reached the site (Dec 1
 * open-items audit #19–#22, #24, #25). Source: Ade's per-study docs, Drive
 * "Perplexity Final case Studies" (Nov 19–23), extracted in
 * docs/reference/ade-case-studies-2026-11-23/text/ (GREEN = final, RED = still
 * in progress; Fas, Nov 22 call). Ade's Copy Review tab marks every one of these
 * "Copy already updated on the live site" (Done), but live still has the old
 * text (checked Dec 1). Hand-over lists: docs/meetings/2026-11-24-case-study-qa.md
 * § Content hand-over. Only GREEN lines are used, except `kpis-typo` (below).
 *
 * Groups (`-- --only=a,b`):
 *   reflections       Closing heading "Reflection" → "Reflections" (GREEN in each doc) on
 *                     Design Assist, OC Links, Life of a Miner, Vuforia Chalk, Vuforia Editor,
 *                     Galderma (Copy Review rows 238 / 101 / 520 / 485 / 614 / 583).
 *                     Acme, AR Handbook, Snapback, Coral keep "Reflection" (their GREEN /
 *                     master text says so), so the site stays mixed, as in Ade's docs.
 *   oclinks-stat      OC Links Impact stat 3: "3 Services · One Platform" → "3 · Services on
 *                     One Platform" (GREEN "3 · Services on one platform"; Title Case like the
 *                     band's other two labels, which Studio already title-cases).
 *   ar-impact         AR Handbook Impact: "40%" → "Up to 40%", "$10M" → "About $10M" (GREEN).
 *                     The X14 auto-fit keeps each value on one line, so these two values
 *                     render smaller than "30%" at 1440 (~0.55–0.6×); phones keep 54 px.
 *                     Israel's style for word values (Q25) is still open.
 *   ar-titles         AR Handbook Design Process rows "Baseline Information" → "Baseline",
 *                     "Prototyping & Implementation Strategy" → "Prototyping & Implementation".
 *   mt-titles         Memory Tubes Design Process rows "Summary of Findings" → "Summary and
 *                     Findings", "Prototyping & Implementation Strategy" → "Provotyping &
 *                     Deployment Strategy" (GREEN #10 / #12; "provotype" is the study's word).
 *   fde-20m           Financial Data Exchange Impact "20M+" → "20M" (GREEN Impact table).
 *   forever-overview  Forever a Surfer Overview body: the old WordPress paragraph ("Launched in
 *                     October 2017…") → the doc's 3 GREEN paragraphs (Copy Review row 381).
 *   kpis              Design Process row "Defining Design KPI's" → "Defining Design KPIs" on the
 *                     11 studies whose doc has that row GREEN (Acme, Design Assist, DVA, FDX,
 *                     Life of a Miner, Memory Tubes, OC Links, OC Navigator, AR Handbook,
 *                     US Census, Vuforia Chalk).
 *   kpis-typo         The same apostrophe typo on Coral (master doc, uncoloured, spelled
 *                     "KPIs"), Experian, Galderma, Circle (their Design Process headings are
 *                     RED / renamed in Ade's docs, waiting on Fas). Typo only, not new copy;
 *                     separate so Xian can leave it out.
 *
 * NOT here (see the Dec 1 report): Acme demo band (#23; Ade's newer text in the doc,
 * Copy Review row 53 "Not started"); Circle Lorem ipsum (RED); AR Cross Functional
 * captions (no copy); "Old VS New" (#17, needs code first).
 *
 * Dry by default; refuses on an open draft or if a field isn't the pinned value;
 * `-- --apply` backs up, writes one transaction with ifRevisionId, reads back.
 *   npx sanity exec scripts/patch-ade-green-copy-dec1.ts --with-user-token -- --dry
 *   npx sanity exec scripts/patch-ade-green-copy-dec1.ts --with-user-token -- --apply --only=reflections,kpis
 */
import { main, pt, run, type Change } from "./lib/pinned-field-patch";

const changes: Change[] = [];

// ── reflections ────────────────────────────────────────────────────────────
for (const [doc, key, study, row] of [
  ["cs-design-assist-ai", "c7cd28b137b8", "Design Assist AI", 238],
  ["cs-oc-links", "c2d0250e2590", "OC Links", 101],
  ["cs-life-of-a-miner-vr", "1122be37de0d", "Life of a Miner VR", 520],
  ["cs-vuforia-chalk", "292575163a54", "Vuforia Chalk", 485],
  ["cs-vuforia-expert-capture", "c42de778766b", "Vuforia Editor", 614],
  ["cs-galderma", "e8083633e4a5", "Galderma", 583],
] as const) {
  changes.push({
    group: "reflections",
    doc,
    path: `sections[_key=="${key}"].reflectionHeading`,
    label: `${study} · Reflection band · heading (Copy Review row ${row})`,
    sectionType: "reflectionSection",
    from: "Reflection",
    to: "Reflections",
  });
}

// ── oclinks-stat ───────────────────────────────────────────────────────────
const OCL_STAT = 'sections[_key=="e3d3de5a0a4b"].items[_key=="0c5d21109ae7"]';
changes.push(
  {
    group: "oclinks-stat",
    doc: "cs-oc-links",
    path: `${OCL_STAT}.suffix`,
    label: "OC Links · Impact · stat 3 · value suffix",
    sectionType: "statsSection",
    from: "Services",
    to: undefined,
    effect: 'number reads "3" (was "3 Services")',
  },
  {
    group: "oclinks-stat",
    doc: "cs-oc-links",
    path: `${OCL_STAT}.label`,
    label: "OC Links · Impact · stat 3 · label",
    sectionType: "statsSection",
    from: "One Platform",
    to: "Services on One Platform",
  },
);

// ── ar-impact ──────────────────────────────────────────────────────────────
const AR = "cs-remote-assistant-object-detection";
changes.push(
  {
    group: "ar-impact",
    doc: AR,
    path: 'sections[_key=="e2451f8b346c"].items[_key=="99719dc8d8f3"].prefix',
    label: "AR Handbook · Impact · stat 1 (Faster Part Recognition) · prefix",
    sectionType: "statsSection",
    from: undefined,
    to: "Up to ",
    effect: '"40%" → "Up to 40%" (scaled to fit its column at desktop)',
  },
  {
    group: "ar-impact",
    doc: AR,
    path: 'sections[_key=="e2451f8b346c"].items[_key=="3b696ee0b8a5"].prefix',
    label: "AR Handbook · Impact · stat 3 (Contract Value) · prefix",
    sectionType: "statsSection",
    from: "$",
    to: "About $",
    effect: '"$10M" → "About $10M" (scaled to fit its column at desktop)',
  },
);

// ── ar-titles / mt-titles ──────────────────────────────────────────────────
for (const [group, doc, acc, item, study, from, to] of [
  ["ar-titles", AR, "64c743edb9af", "428612dbb306", "AR Handbook", "Baseline Information", "Baseline"],
  ["ar-titles", AR, "64c743edb9af", "5a89d72f91bd", "AR Handbook", "Prototyping & Implementation Strategy", "Prototyping & Implementation"],
  ["mt-titles", "cs-memory-tubes", "84408c235c05", "34678c1e1f0a", "Memory Tubes", "Summary of Findings", "Summary and Findings"],
  ["mt-titles", "cs-memory-tubes", "84408c235c05", "2d5de1180576", "Memory Tubes", "Prototyping & Implementation Strategy", "Provotyping & Deployment Strategy"],
] as const) {
  changes.push({
    group,
    doc,
    path: `sections[_key=="${acc}"].items[_key=="${item}"].title`,
    label: `${study} · Design Process · row title`,
    sectionType: "accordionSection",
    from,
    to,
  });
}

// ── fde-20m ────────────────────────────────────────────────────────────────
changes.push({
  group: "fde-20m",
  doc: "cs-financial-data-exchange",
  path: 'sections[_key=="79b97c8df4b6"].items[_key=="f9dd48fd8c75"].suffix',
  label: "Financial Data Exchange · Impact · stat 3 (Mint accounts protected) · suffix",
  sectionType: "statsSection",
  from: "M+",
  to: "M",
  effect: '"20M+" → "20M"',
});

// ── forever-overview ───────────────────────────────────────────────────────
changes.push({
  group: "forever-overview",
  doc: "cs-forever-a-surfer",
  path: 'sections[_key=="904356fd45f3"].body',
  label: "Forever a Surfer · Overview · body",
  sectionType: "overviewSection",
  from: pt([
    [
      "7a25dda0a8a3",
      "3e21cd0ee39b",
      "Launched in October 2017, this two-month initiative connected local surfers with social justice activism through FAS Movement brand ambassadors. The campaign increased brand awareness, improved engagement across all channels, and established a sustainable network of surfer partnerships dedicated to social change, integrating humanitarian action with the promotion of surf culture. The initiative leveraged surf workshops and clinics into fundraising opportunities, raising $50,000 for a surf clinic in Sierra Leone. Through integrated lifestyle branding, the campaign successfully bridged recreational surfing with meaningful nonprofit impact.",
    ],
  ]),
  to: pt([
    [
      "fsov1dec1p1",
      "fsov1dec1s1",
      "Forever a Surfer was a 2017 Fas Project campaign connecting surf culture with opportunities to teach surfing and skateboarding in Sierra Leone.",
    ],
    [
      "fsov1dec1p2",
      "fsov1dec1s2",
      "I directed the campaign’s positioning and creative work, developed ambassador relationships, and coordinated fundraising and clinics. Photography and film introduced the people behind the campaign. Teaching gave the invitation a practical form.",
    ],
    [
      "fsov1dec1p3",
      "fsov1dec1s3",
      "The work connected two communities I belonged to: the surf and skate culture of California and Hawaii, and the communities I remained connected to in Sierra Leone.",
    ],
  ]),
  effect: "1 WordPress paragraph (83 words) → the doc's 3 GREEN paragraphs (81 words)",
});

// ── kpis / kpis-typo ───────────────────────────────────────────────────────
for (const [group, doc, acc, item, study] of [
  ["kpis", "cs-acme-lending", "134afb0afeda", "b1685e79b2c2", "Acme Lending"],
  ["kpis", "cs-design-assist-ai", "f62143d7eaca", "e14e89caf6c8", "Design Assist AI"],
  ["kpis", "cs-diamond-valuation-ai", "09fcd8063e79", "7c2361282d3e", "Diamond Valuation AI"],
  ["kpis", "cs-financial-data-exchange", "19c98f6fc95c", "3317b47eec75", "Financial Data Exchange"],
  ["kpis", "cs-life-of-a-miner-vr", "1567000bf2e5", "a7978d1f1788", "Life of a Miner VR"],
  ["kpis", "cs-memory-tubes", "84408c235c05", "886a1f021e6c", "Memory Tubes"],
  ["kpis", "cs-oc-links", "9a070bc7122b", "f91011ff1670", "OC Links"],
  ["kpis", "cs-oc-digital-resource-navigator", "a5de9ce873b7", "5793af6ecccb", "OC Resource Navigator"],
  ["kpis", AR, "64c743edb9af", "4ef4e94bf048", "AR Handbook"],
  ["kpis", "cs-2020-us-census-benefit-calculator", "792006d6a7c7", "eb1beda6f037", "US Census"],
  ["kpis", "cs-vuforia-chalk", "e85e08287c31", "5624a112ddfa", "Vuforia Chalk"],
  ["kpis-typo", "cs-coral-health", "341b3e54e40a", "90adfb1ebfe9", "Coral Health"],
  ["kpis-typo", "cs-experian-boost", "84894d2af4f1", "6cfeab9f9d57", "Experian Boost"],
  ["kpis-typo", "cs-galderma", "9509be8eda77", "c1fdef59f3da", "Galderma"],
  ["kpis-typo", "cs-circle", "357c1e4f812f", "c9cf71dd7810", "Circle"],
] as const) {
  changes.push({
    group,
    doc,
    path: `sections[_key=="${acc}"].items[_key=="${item}"].title`,
    label: `${study} · Design Process · row title`,
    sectionType: "accordionSection",
    from: "Defining Design KPI's",
    to: "Defining Design KPIs",
  });
}

main(() =>
  run({
    name: "patch-ade-green-copy-dec1",
    title: "Ade's GREEN case-study copy not yet on the site (audit #19–#22, #24, #25)",
    changes,
  }),
);
