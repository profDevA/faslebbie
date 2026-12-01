/**
 * Israel's Final QA leftovers that are Studio data (Dec 1 open-items audit #13, #15).
 *
 * merge-*  Final QA doc comments #17 (Snapback Reflection), #21 (Memory Tubes Problem
 *          Context), #45 (AR Handbook What I Brought): "Remove the extra text gaps and
 *          match the spacing in Figma" = 2 paragraphs → 1, the same fix Ade made in
 *          Studio on the other studies (e.g. Life of a Miner Nov 30 16:20 UTC, Vuforia
 *          Editor Nov 28 22:25 UTC: second paragraph appended to the first with a space).
 *          Israel (Nov 27): "We'll handle the extra paragraphs during Copy Review", but
 *          #17 / #21 have no sheet row and row 108 (AR) is marked Done with the gap still
 *          there. Same words, same order; only the paragraph break goes. First block /
 *          span keys kept.
 *            merge-snapback  cs-snapback-lifestyle  reflectionSection d0020175e68c reflectionBody
 *            merge-mt        cs-memory-tubes        problemContextSection c7b45fa514a6 problemBody
 *            merge-ar        cs-remote-assistant-object-detection  problemContextSection d403b00af201 broughtBody
 *
 * chalk-hl-colour  Vuforia Chalk, both Project Highlights bands (944baeaaff91, b633ea07aa0a):
 *          band #658181 (teal) → #E9EEF7 and band text #E6ECE8 → #171717 (dark, as on the
 *          other light highlight bands: DVA, Galderma, OC Navigator), per END DESIGN
 *          `9:39615` / `47:11927` (sampled #E9EEF7 edge to edge). Open for Israel since
 *          Nov 27 ("Figma light #E9EEF7 vs live teal").
 * chalk-hl-title   Same two bands: unset the "Project Highlights" heading (END DESIGN has
 *          none on either). Separate group: Israel's Motion QA row 24 says the repeated
 *          heading makes the two blocks hard to tell apart and asks to "confirm the layout
 *          and titles first", so Xian may want Israel's word before this one.
 *          (The caption under the card in END DESIGN is Coral placeholder text: not copied.)
 *
 * Dry by default; refuses on an open draft or if a field isn't the pinned value;
 * `-- --apply` backs up, writes one transaction with ifRevisionId, reads back.
 *   npx sanity exec scripts/patch-israel-qa-text-bands-dec1.ts --with-user-token -- --dry
 *   npx sanity exec scripts/patch-israel-qa-text-bands-dec1.ts --with-user-token -- --apply --only=merge-snapback,merge-mt,merge-ar
 */
import { sanityColor } from "../src/lib/sanityAppearanceDefaults";
import { main, pt, run, type Change } from "./lib/pinned-field-patch";

const changes: Change[] = [];

// ── merges ─────────────────────────────────────────────────────────────────
for (const [group, doc, key, field, label, a, b] of [
  [
    "merge-snapback",
    "cs-snapback-lifestyle",
    "d0020175e68c",
    "reflectionBody",
    "Snapback · Reflection · body (Final QA #17)",
    ["675c56712347", "4ff343849729", "The same object had to be communicated in different ways. Drawings and specifications described it to manufacturers. Campaign photographs placed it within someone’s style."],
    ["70de47f93706", "ec184c8fe206", "Looking back, I would distinguish those forms of evidence more carefully. A prototype can show that an idea has taken physical form, and a campaign can attract attention. Neither, by itself, tells me what someone will value after wearing the watch over time."],
  ],
  [
    "merge-mt",
    "cs-memory-tubes",
    "c7b45fa514a6",
    "problemBody",
    "Memory Tubes · Problem Context · body (Final QA #21)",
    ["a049b4d423ee", "2ab349a68453", "People can share a city without interacting. Our observations focused on everyday movement and the moments when people departed from it: pausing for a performer, watching someone else participate, or investigating an unfamiliar object."],
    ["e8a17dd2a8f0", "ac232461b81f", "We wanted to understand what made those interruptions approachable. At a crosswalk or elevator lobby, an invitation competes with practical demands and uncertain expectations. Noticing it is one thing; choosing to take part is another. We built provotypes to investigate that gap in context, rather than assume that an attractive object or an open-ended question would be enough."],
  ],
  [
    "merge-ar",
    "cs-remote-assistant-object-detection",
    "d403b00af201",
    "broughtBody",
    "AR Handbook · What I Brought · body (Final QA #45, sheet row 108)",
    ["7888b3529298", "2b9d6323f934", "I changed the product’s basic question from search to verification. Search means the user describes the part. Verification means the AI proposes an answer and the technician confirms it. That one change gave everything else a direction: the 20–200 Part Rule, the three flows, the split between mobile and RealWear, and a confidence system that shows color instead of decimals."],
    ["c8ccacb4ff88", "ef6bc7047a20", "I built those decisions with the engineers, not around them. That included turning model limits like occlusion, lighting and latency into guidance on screen."],
  ],
] as const) {
  changes.push({
    group,
    doc,
    path: `sections[_key=="${key}"].${field}`,
    label,
    sectionType: field === "reflectionBody" ? "reflectionSection" : "problemContextSection",
    from: pt([[...a], [...b]]),
    to: pt([[a[0], a[1], `${a[2]} ${b[2]}`]]),
    effect: "one paragraph instead of two (no blank line between them); words unchanged",
  });
}

// ── chalk highlights ───────────────────────────────────────────────────────
const colour = (v: unknown) => {
  const c = v as { hex?: string; alpha?: number } | undefined;
  return c ? { hex: c.hex?.toLowerCase(), alpha: c.alpha ?? 1 } : undefined;
};
for (const [key, which] of [
  ["944baeaaff91", "first (Hands-Free AR Support)"],
  ["b633ea07aa0a", "second (Chalk Mobile Support)"],
] as const) {
  changes.push(
    {
      group: "chalk-hl-colour",
      doc: "cs-vuforia-chalk",
      path: `sections[_key=="${key}"].appearance.backgroundColor`,
      label: `Vuforia Chalk · Project Highlights ${which} · band colour`,
      sectionType: "highlightReel",
      from: sanityColor("#658181"),
      to: sanityColor("#e9eef7"),
      view: colour,
      effect: "teal band → END DESIGN's light blue-grey",
    },
    {
      group: "chalk-hl-colour",
      doc: "cs-vuforia-chalk",
      path: `sections[_key=="${key}"].appearance.textColor`,
      label: `Vuforia Chalk · Project Highlights ${which} · band text colour`,
      sectionType: "highlightReel",
      from: sanityColor("#e6ece8"),
      to: sanityColor("#171717"),
      view: colour,
      effect: "heading / pager text dark on the light band (light text would vanish)",
    },
    {
      group: "chalk-hl-title",
      doc: "cs-vuforia-chalk",
      path: `sections[_key=="${key}"].sectionTitle`,
      label: `Vuforia Chalk · Project Highlights ${which} · heading`,
      sectionType: "highlightReel",
      from: "Project Highlights",
      to: undefined,
      effect: "no heading above the card (END DESIGN)",
    },
  );
}

main(() =>
  run({
    name: "patch-israel-qa-text-bands-dec1",
    title: "Israel's Final QA: paragraph merges (#17 / #21 / #45) + Chalk Project Highlights bands",
    changes,
  }),
);
