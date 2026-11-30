/**
 * Israel's close-out tracker, row 191: Luku Snapback · "New section requested
 * by Fas" — "Add the new section to the live case study and match the final
 * Figma design".
 *
 * Figma "END DESIGN +DEV 2027" (fr2xqA4MUG62WcbVFQ0xG9), desktop 65:12935,
 * band 65:13521 "From Prototype To Launch": 1440 × 591, fill #e3e3db, one
 * centred 950 column — heading 65:13525 (Reckless Neue Bold 20, #1e1e1e,
 * Title Case), then text 65:13526: lead line (Book 26 / 29) + paragraph
 * (Thin 26 / 29), #1e1e1e, centred. Placed between "Get to Know Luku Watch"
 * (live Research Artifacts) and "Snapback Lifestyle" (live Design
 * Interventions). The phone frame (65:14709) is still the Coral lorem
 * template, so phones follow the site's rules for this section type.
 *
 * Section type: `problemContextSection` — the study's own Problem Context band
 * ("Campaign Background") is the same centred heading + text pattern. Its two
 * bodies are both required in Studio (an empty one = a validation error that
 * blocks Publish), so the text goes in as:
 *   problemHeading  "From Prototype to Launch"   (Figma characters; the site's
 *                   title style capitalises it to "…To Launch", as Figma shows)
 *   problemBody     the lead line
 *   broughtHeading  (unset — no second heading)
 *   broughtBody     the paragraph
 *   appearance      #e3e3db band, #1e1e1e text, centred, padding 60 / 60,
 *                   gap 40, width default (= the Campaign Background band)
 * The site puts its fixed 60 px gap between the two bodies, so the lead sits
 * 60 px above the paragraph (Figma: directly above it) and has the body's
 * weight (Figma: Book over Thin). Text sizes are the system's (22 / 36.3 light
 * on desktop, 19 / 26.6 on phones), not Figma's 26 / 29 — same as every live
 * Problem Context band.
 *
 * Text: copied from the Figma text nodes (FIGMA_* below, split at Figma's
 * line break), not retyped. Curly apostrophe in "someone’s" (U+2019).
 *
 * Safety: published `cs-snapback-lifestyle` only. Refuses if a draft or a
 * release version of it exists, or if the section list (keys + types, in
 * order) isn't the pinned Nov 30 list. If the list is the pinned one with this
 * section already in place, reports "already inserted" (and whether its content
 * matches). On --apply: re-reads right before writing, backs up the whole
 * `sections` array to ../exports/sanity-backups/, one `insert after` under
 * `ifRevisionID`, then reads back.
 *
 * Plan only (default, or `-- --dry`); write with `-- --apply` (production).
 *
 *   npx sanity exec scripts/patch-snapback-prototype-launch-nov30.ts --with-user-token -- --dry
 *   npx sanity exec scripts/patch-snapback-prototype-launch-nov30.ts --with-user-token -- --apply
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";

import { BACKUPS, client as cliClient } from "./lib/structure-nov11";
import { sanityColor } from "../src/lib/sanityAppearanceDefaults";

const client = cliClient.withConfig({ perspective: "raw" });
const APPLY = process.argv.includes("--apply");
const DRY = process.argv.includes("--dry") || !APPLY;

const DOC_ID = "cs-snapback-lifestyle";
const AFTER_KEY = "83e8d427e2f3"; // showcaseGallery "Research Artifacts"
const BEFORE_KEY = "ad1837b4457b"; // desktopMotionShowcase "Design Interventions"
const NEW_KEY = "sn191prototypelaunch";

/** Published section list on 2026-11-30 (rev Ua5TnrcSwzaDG1RdwbagEj, updated 2026-11-28 01:47 UTC). */
const PINNED: [string, string][] = [
  ["f40d732cf033", "heroSection"],
  ["07dc0d0ed2d2", "overviewSection"],
  ["ab35f79bb833", "problemContextSection"], // Campaign Background / What I Brought
  ["acd9b4f912c0", "accordionSection"], // My Approach / Design Process
  [AFTER_KEY, "showcaseGallery"], // Research Artifacts
  [BEFORE_KEY, "desktopMotionShowcase"], // Design Interventions
  ["533554d0cfe5", "statsSection"], // Impact
  ["8148a0074ea2", "highlightReel"], // Project Highlights
  ["d0020175e68c", "reflectionSection"], // Reflection
];

/** Figma 65:13525 `characters` (text case TITLE → shown "From Prototype To Launch"). */
const FIGMA_65_13525 = "From Prototype to Launch";
/** Figma 65:13526 `characters`: lead (Book) + "\r\n" + paragraph (Thin). */
const FIGMA_65_13526 =
  "A physical watch. A public introduction.\r\nThe prototypes became the basis for launch photography and the Indiegogo presentation. We could show a physical watch on someone’s wrist, alongside imagery explaining the product and its components. That moved the work from communicating specifications to manufacturers toward introducing the watch to potential buyers. The crowdfunding presentation and lifestyle campaign served different purposes: one introduced the product, while the other gave it a setting beyond its features.";

const [LEAD, BODY, ...REST] = FIGMA_65_13526.split("\r\n");
if (REST.length || !LEAD || !BODY) throw new Error("Figma text did not split into lead + paragraph");

const block = (k: string, text: string) => ({
  _type: "block",
  _key: k,
  style: "normal",
  markDefs: [],
  children: [{ _type: "span", _key: `${k}s`, text, marks: [] }],
});

const SECTION = {
  _type: "problemContextSection",
  _key: NEW_KEY,
  problemHeading: FIGMA_65_13525,
  problemBody: [block("sn191lead", LEAD)],
  broughtBody: [block("sn191body", BODY)],
  appearance: {
    _type: "appearance",
    backgroundColor: sanityColor("#e3e3db"),
    textColor: sanityColor("#1e1e1e"),
    contentAlignment: "center",
    contentGap: 40,
    maxWidth: "default",
    paddingTop: 60,
    paddingBottom: 60,
  },
};

type Section = { _key: string; _type: string } & Record<string, unknown>;
type Doc = { _id: string; _rev: string; _updatedAt?: string; sections?: Section[] | null };

const sig = (list: { _key: string; _type: string }[]) => list.map((s) => `${s._key}:${s._type}`).join(",");
const PINNED_SIG = sig(PINNED.map(([_key, _type]) => ({ _key, _type })));
const AFTER_SIG = sig(
  PINNED.flatMap(([_key, _type]) =>
    _key === AFTER_KEY ? [{ _key, _type }, { _key: NEW_KEY, _type: SECTION._type }] : [{ _key, _type }],
  ),
);
const ptText = (v: unknown) =>
  Array.isArray(v)
    ? v.map((b) => ((b as { children?: { text?: string }[] }).children ?? []).map((c) => c.text ?? "").join("")).join("\n")
    : "";

async function read() {
  const docs = await client.fetch<Doc[]>(`*[_id in [$id, "drafts." + $id]]{ _id, _rev, _updatedAt, sections }`, { id: DOC_ID });
  const versions = (await client.fetch<string[]>(`*[_id in path("versions.**")]._id`)).filter((id) => id.endsWith(`.${DOC_ID}`));
  return { doc: docs.find((d) => d._id === DOC_ID), draft: docs.find((d) => d._id === `drafts.${DOC_ID}`), versions };
}

type Plan = { state: "insert" | "already"; rev: string; sections: Section[] };

async function plan(log: boolean): Promise<Plan> {
  const say = (s: string) => log && console.log(s);
  const { doc, draft, versions } = await read();
  if (!doc) throw new Error(`refusing: no published ${DOC_ID}`);
  const sections = doc.sections ?? [];
  say(`\n${DOC_ID} rev ${doc._rev} (updated ${doc._updatedAt}) · ${sections.length} sections:`);
  sections.forEach((s, i) => {
    const t = (s.problemHeading ?? s.sectionTitle ?? s.reflectionHeading ?? "") as string;
    say(`  [${i}] ${s._key}  ${s._type}${t ? `  "${t}"` : ""}`);
  });
  say(draft ? `  DRAFT drafts.${DOC_ID} exists (rev ${draft._rev}, updated ${draft._updatedAt})` : `  no draft`);
  if (versions.length) say(`  RELEASE VERSIONS: ${versions.join(", ")}`);
  if (draft) throw new Error(`refusing: drafts.${DOC_ID} exists — publish or discard it in Studio first, then re-run`);
  if (versions.length) throw new Error(`refusing: release version(s) of ${DOC_ID} exist: ${versions.join(", ")}`);

  const now = sig(sections);
  if (now === AFTER_SIG) {
    const cur = sections.find((s) => s._key === NEW_KEY);
    const same = isDeepStrictEqual(cur, SECTION);
    say(`\nalready inserted: ${NEW_KEY} sits between ${AFTER_KEY} and ${BEFORE_KEY}${same ? " (content matches)" : " — CONTENT DIFFERS from this script (a Studio edit?); left alone"}`);
    return { state: "already", rev: doc._rev, sections };
  }
  if (now !== PINNED_SIG)
    throw new Error(`refusing: the section list changed since Nov 30 (Studio edit?)\n  pinned: ${PINNED_SIG}\n  now:    ${now}`);
  return { state: "insert", rev: doc._rev, sections };
}

function describe() {
  const a = SECTION.appearance;
  console.log(`\nnew section (insert after ${AFTER_KEY} Research Artifacts, before ${BEFORE_KEY} Design Interventions):`);
  console.log(`  _key            ${NEW_KEY}`);
  console.log(`  _type           ${SECTION._type}`);
  console.log(`  problemHeading  ${JSON.stringify(SECTION.problemHeading)}`);
  console.log(`  problemBody     ${JSON.stringify(ptText(SECTION.problemBody))}   (lead, ${LEAD.length} chars)`);
  console.log(`  broughtHeading  (unset)`);
  console.log(`  broughtBody     ${JSON.stringify(ptText(SECTION.broughtBody))}   (${BODY.length} chars)`);
  console.log(`  appearance      bg ${a.backgroundColor.hex} · text ${a.textColor.hex} · ${a.contentAlignment} · pad ${a.paddingTop}/${a.paddingBottom} · gap ${a.contentGap} · width ${a.maxWidth}`);
  const nonAscii = [...(SECTION.problemHeading + LEAD + BODY)].filter((c) => c.charCodeAt(0) > 126);
  console.log(`  non-ASCII chars ${nonAscii.map((c) => `U+${c.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")} "${c}"`).join(", ") || "none"}`);
  console.log(`  Studio checks   problemBody filled ✓ · broughtBody filled ✓ (both required)`);
}

async function main() {
  console.log(`patch-snapback-prototype-launch-nov30 — ${DRY ? "DRY RUN (nothing is written)" : "APPLY (production)"}`);
  const first = await plan(true);
  if (first.state === "already") return;
  describe();
  if (DRY) return console.log(`\n1 section to insert in ${DOC_ID}. dry run — nothing written (re-run with -- --apply to write; production)`);

  // Re-read right before writing; refuse if anything moved.
  const p = await plan(false);
  if (p.state !== "insert" || p.rev !== first.rev) throw new Error("refusing: the document changed while planning — run again");

  mkdirSync(BACKUPS, { recursive: true });
  const file = join(BACKUPS, `snapback-prototype-launch-nov30-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(file, JSON.stringify({ _id: DOC_ID, _rev: p.rev, insert: SECTION, sectionsBefore: p.sections }, null, 1));
  console.log(`\nbackup (whole sections array) → ${file}`);

  const res = await client
    .patch(DOC_ID)
    .ifRevisionId(p.rev)
    .insert("after", `sections[_key=="${AFTER_KEY}"]`, [SECTION])
    .commit({ visibility: "sync" });
  console.log(`✓ inserted ${NEW_KEY} at ${new Date().toISOString()} — rev ${p.rev} → ${res._rev}`);

  console.log(`\nread back:`);
  const { doc } = await read();
  const list = doc?.sections ?? [];
  const orderOk = sig(list) === AFTER_SIG;
  const contentOk = isDeepStrictEqual(list.find((s) => s._key === NEW_KEY), SECTION);
  console.log(`  ${orderOk ? "OK   " : "WRONG"} order: ${list.map((s) => s._key).join(", ")}`);
  console.log(`  ${contentOk ? "OK   " : "WRONG"} content of ${NEW_KEY}`);
  if (!orderOk || !contentOk) throw new Error(`read-back check failed — restore from ${file}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
