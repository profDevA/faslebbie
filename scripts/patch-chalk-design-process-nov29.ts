/**
 * Israel's close-out tracker, row 127 (Nov 29 download): Vuforia Chalk ·
 * Design Process — "Match this section My approach & Design process to what's
 * on figma" (Final QA doc comment #36).
 *
 * Figma "END DESIGN +DEV 2027" (fr2xqA4MUG62WcbVFQ0xG9): desktop band 9:39595
 * (in 1440 frame 9:39523), phone band 9:42127 (in 9:42068). Both use the split
 * layout every other study has: "My Approach" side copy + a "Design Process"
 * panel. Band #E3E3DB, panel #BDBDBD, panel text black (= the site's automatic
 * choice for #BDBDBD, so accordionTextColor stays unset). Live is the centred
 * variant on #99B29D α0.4 (renders ≈ #D6E0D8) with no panel.
 *
 * Section `accordionSection e85e08287c31` in `cs-vuforia-chalk`:
 *   layout  variant                     centered      → split
 *   band    appearance.backgroundColor  #99B29D α0.4  → #E3E3DB
 *   panel   accordionBackgroundColor    #ffffff       → #BDBDBD  (unused by "centered")
 *   side    sideBody                    (empty)       → SIDE_BODY below — EMPTY until
 *           Ade sends the paragraph: Figma's side text is Coral's placeholder
 *           ("…patients and providers…", phone: lorem ipsum) and Ade's Chalk doc
 *           has no My Approach paragraph. With `layout` applied and no side text
 *           the band shows the "My Approach" heading alone on the left.
 * Kept: sideTitle "My Approach", sectionTitle "Design Process", the 5 items
 * (Ade's GREEN copy; Figma's 4 items are Coral placeholders).
 *
 * Safety: section addressed by `_key`; every field must hold its pinned "before"
 * value, else the run refuses (a Studio edit since Nov 29). A field already at
 * the target is "already set". Published document only; an open draft is
 * reported and left alone. Re-reads right before writing, backs up the whole
 * `sections` array to ../exports/sanity-backups/, one patch with
 * `ifRevisionID`, then reads back.
 *
 * Plan only (default, or `-- --dry`); write with `-- --apply`.
 * `-- --skip=layout,band,panel,side` drops fixes (e.g. `--skip=layout` = colours only).
 *
 *   npx sanity exec scripts/patch-chalk-design-process-nov29.ts --with-user-token -- --dry
 *   npx sanity exec scripts/patch-chalk-design-process-nov29.ts --with-user-token -- --apply
 */
import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";

import { BACKUPS, client as cliClient } from "./lib/structure-nov11";
import { sanityColor } from "../src/lib/sanityAppearanceDefaults";

const client = cliClient.withConfig({ perspective: "raw" });
const APPLY = process.argv.includes("--apply");
const DRY = process.argv.includes("--dry") || !APPLY;
const SKIP = new Set(
  (process.argv.find((a) => a.startsWith("--skip="))?.slice("--skip=".length) ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
);

const DOC_ID = "cs-vuforia-chalk";
const SECTION_KEY = "e85e08287c31";
const SECTION_TYPE = "accordionSection";
const PINNED = { sectionTitle: "Design Process", sideTitle: "My Approach", items: 5 };

/** Ade's My Approach paragraph(s), one string per paragraph. Empty = not written. */
const SIDE_BODY: string[] = [];

type Kind = "string" | "color" | "pt";
type Fix = { id: string; field: string; kind: Kind; from: string | null; to: string | string[] | null; source: string };

const FIXES: Fix[] = [
  { id: "layout", field: "variant", kind: "string", from: "centered", to: "split", source: "Figma 9:39595 / 9:42127: My Approach side copy + Design Process panel" },
  { id: "band", field: "appearance.backgroundColor", kind: "color", from: "#99B29D@0.4", to: "#E3E3DB", source: "Figma 9:39595 / 9:42127 fill #e3e3db (= 15 of the other 17 studies; Galderma and Editor have their own)" },
  { id: "panel", field: "accordionBackgroundColor", kind: "color", from: "#ffffff", to: "#BDBDBD", source: "Figma 9:39599 / 9:42128 fill #bdbdbd; text black (automatic)" },
  { id: "side", field: "sideBody", kind: "pt", from: null, to: SIDE_BODY, source: "Ade (Figma side text is placeholder)" },
];

type Section = { _key: string; _type: string } & Record<string, unknown>;
type Doc = { _id: string; _rev: string; sections?: Section[] | null };

const hexOf = (v: unknown) => (v && typeof v === "object" ? ((v as { hex?: string }).hex ?? null) : null);
const alphaOf = (v: unknown) => {
  const a = v && typeof v === "object" ? (v as { alpha?: number }).alpha : undefined;
  return typeof a === "number" ? a : 1;
};
const ptText = (v: unknown) =>
  Array.isArray(v)
    ? v.map((b) => ((b as { children?: { text?: string }[] }).children ?? []).map((c) => c.text ?? "").join("")).join("\n")
    : "";
const isEmpty = (v: unknown) => v == null || v === "" || (Array.isArray(v) && (v.length === 0 || !ptText(v).trim()));
const get = (obj: unknown, dotted: string): unknown =>
  dotted.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), obj);
const parseColor = (spec: string) => {
  const [hex, a] = spec.split("@");
  return { hex, alpha: a === undefined ? 1 : Number(a) };
};
function show(kind: Kind, v: unknown): string {
  if (kind === "color") return v ? `${hexOf(v)}${alphaOf(v) !== 1 ? ` α${alphaOf(v)}` : ""}` : "(empty)";
  if (kind === "pt") return isEmpty(v) ? "(empty)" : JSON.stringify(ptText(v).slice(0, 90));
  return v == null ? "(unset)" : JSON.stringify(v);
}
function matches(kind: Kind, v: unknown, want: Fix["from"] | Fix["to"]): boolean {
  if (kind === "color") {
    if (typeof want !== "string") return v == null;
    const w = parseColor(want);
    return (hexOf(v) ?? "").toLowerCase() === w.hex.toLowerCase() && Math.abs(alphaOf(v) - w.alpha) < 0.005;
  }
  if (kind === "pt") return want == null || (Array.isArray(want) && !want.length) ? isEmpty(v) : ptText(v) === (want as string[]).join("\n");
  return v === want;
}
const block = (text: string) => ({
  _type: "block",
  _key: randomUUID().replace(/-/g, "").slice(0, 12),
  style: "normal",
  markDefs: [],
  children: [{ _type: "span", _key: randomUUID().replace(/-/g, "").slice(0, 12), text, marks: [] }],
});
const target = (fix: Fix): unknown =>
  fix.kind === "color"
    ? sanityColor(parseColor(String(fix.to)).hex.toLowerCase(), parseColor(String(fix.to)).alpha)
    : fix.kind === "pt"
      ? (fix.to as string[]).map(block)
      : fix.to;

type Change = { id: string; field: string; path: string; before: unknown; after: unknown; kind: Kind };
type Plan = { rev: string; changes: Change[]; problems: string[]; sections: Section[]; layoutWithoutText: boolean };

async function readDocs() {
  return client.fetch<Doc[]>(`*[_id in [$id, "drafts." + $id]]{ _id, _rev, sections }`, { id: DOC_ID });
}

async function plan(log: boolean): Promise<Plan> {
  const say = (s: string) => log && console.log(s);
  const docs = await readDocs();
  const doc = docs.find((d) => d._id === DOC_ID);
  const draft = docs.find((d) => d._id === `drafts.${DOC_ID}`);
  if (!doc) throw new Error(`refusing: no published ${DOC_ID}`);
  const problems: string[] = [];
  const secs = (doc.sections ?? []).filter((s) => s._key === SECTION_KEY);
  if (secs.length !== 1 || secs[0]._type !== SECTION_TYPE)
    throw new Error(`refusing: expected one ${SECTION_TYPE} with _key ${SECTION_KEY}, found ${secs.map((s) => s._type).join(", ") || "none"}`);
  const sec = secs[0];
  say(`\n${DOC_ID} rev ${doc._rev} · ${SECTION_TYPE} ${SECTION_KEY} (sections[${(doc.sections ?? []).indexOf(sec)}])`);
  say(draft ? `  draft drafts.${DOC_ID} rev ${draft._rev} exists — left alone; publishing it later could undo this` : `  no draft`);

  // Pinned values that stay as they are.
  if (sec.sectionTitle !== PINNED.sectionTitle) problems.push(`sectionTitle is ${JSON.stringify(sec.sectionTitle)}, expected "${PINNED.sectionTitle}"`);
  if (sec.sideTitle !== PINNED.sideTitle) problems.push(`sideTitle is ${JSON.stringify(sec.sideTitle)}, expected "${PINNED.sideTitle}"`);
  const n = Array.isArray(sec.items) ? sec.items.length : 0;
  if (n !== PINNED.items) problems.push(`items: ${n}, expected ${PINNED.items}`);
  say(`  kept: sectionTitle ${JSON.stringify(sec.sectionTitle)} · sideTitle ${JSON.stringify(sec.sideTitle)} · ${n} items · accordionTextColor ${show("color", sec.accordionTextColor)} · appearance.textColor ${show("color", get(sec, "appearance.textColor"))}`);

  const changes: Change[] = [];
  for (const fix of FIXES) {
    const cur = get(sec, fix.field);
    const path = `sections[_key=="${SECTION_KEY}"].${fix.field}`;
    const head = `\n  [${fix.id}] ${fix.field}\n    source: ${fix.source}`;
    if (SKIP.has(fix.id)) {
      say(`${head}\n    SKIPPED by --skip (now ${show(fix.kind, cur)})`);
      continue;
    }
    if (fix.kind === "pt" && (!Array.isArray(fix.to) || !fix.to.length)) {
      say(`${head}\n    WAITING: no final copy yet (SIDE_BODY is empty) — now ${show(fix.kind, cur)}`);
      continue;
    }
    if (matches(fix.kind, cur, fix.to)) {
      say(`${head}\n    already set: ${show(fix.kind, cur)}`);
      continue;
    }
    if (!matches(fix.kind, cur, fix.from)) {
      problems.push(`[${fix.id}] ${path} is ${show(fix.kind, cur)}, expected ${fix.from ?? "(empty)"} (Studio edit since Nov 29?)`);
      say(`${head}\n    REFUSED: is ${show(fix.kind, cur)}, expected ${fix.from ?? "(empty)"}`);
      continue;
    }
    const after = target(fix);
    changes.push({ id: fix.id, field: fix.field, path, before: cur ?? null, after, kind: fix.kind });
    say(`${head}\n    ${show(fix.kind, cur)} → ${show(fix.kind, after)}`);
  }
  const variantAfter = changes.find((c) => c.id === "layout")?.after ?? sec.variant;
  const sideAfter = changes.find((c) => c.id === "side")?.after ?? sec.sideBody;
  const layoutWithoutText = variantAfter === "split" && isEmpty(sideAfter);
  return { rev: doc._rev, changes, problems, sections: doc.sections ?? [], layoutWithoutText };
}

async function main() {
  console.log(`patch-chalk-design-process-nov29 — ${DRY ? "DRY RUN (nothing is written)" : "APPLY (production)"}`);
  const first = await plan(true);
  if (first.layoutWithoutText)
    console.log(`\nNOTE: after this run the band is split with no My Approach text — the "My Approach" heading stands alone until Ade's paragraph goes into SIDE_BODY (or Studio → Side body). --skip=layout keeps the centred layout and changes colours only.`);
  if (first.problems.length) {
    console.log(`\nREFUSED (${first.problems.length}):`);
    for (const m of first.problems) console.log(`  - ${m}`);
    if (!DRY) throw new Error(`refusing: ${first.problems.length} value(s) not as expected`);
  }
  console.log(`\n${first.changes.length} field(s) to write in ${DOC_ID}: ${first.changes.map((c) => c.id).join(", ") || "none"}`);
  if (!first.changes.length) return console.log("nothing to do");
  if (DRY) return console.log(`dry run — nothing written (re-run with -- --apply to write; production)`);

  // Re-read right before writing; refuse if anything moved.
  const p = await plan(false);
  const sig = (x: Plan) => JSON.stringify([x.rev, x.changes.map((c) => [c.path, c.before, c.kind === "pt" ? ptText(c.after) : c.after])]);
  if (sig(p) !== sig(first)) throw new Error("refusing: the document changed while planning — run again");

  mkdirSync(BACKUPS, { recursive: true });
  const file = join(BACKUPS, `chalk-design-process-nov29-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(
    file,
    JSON.stringify({ _id: DOC_ID, _rev: p.rev, changes: p.changes.map(({ id, path, before, after }) => ({ id, path, before, after })), sectionsBefore: p.sections }, null, 1),
  );
  console.log(`backup (whole sections array) → ${file}`);

  const set = Object.fromEntries(p.changes.map((c) => [c.path, c.after]));
  const res = await client.patch(DOC_ID).ifRevisionId(p.rev).set(set).commit({ visibility: "sync" });
  console.log(`✓ committed ${p.changes.length} field(s) at ${new Date().toISOString()} — rev ${p.rev} → ${res._rev}`);

  console.log(`\nread back:`);
  const now = (await readDocs()).find((d) => d._id === DOC_ID);
  const sec = (now?.sections ?? []).find((s) => s._key === SECTION_KEY);
  let ok = true;
  for (const c of p.changes) {
    const v = get(sec, c.field);
    const good = isDeepStrictEqual(v, c.after);
    ok &&= good;
    console.log(`  ${good ? "OK   " : "WRONG"} ${c.field}: ${show(c.kind, v)}`);
  }
  if (!ok) throw new Error("read-back check failed — restore from the backup");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
