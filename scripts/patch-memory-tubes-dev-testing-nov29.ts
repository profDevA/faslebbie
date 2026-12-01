/**
 * Israel's close-out tracker, Memory Tubes · Development & Testing (row 166 on
 * Nov 27; row numbers shift — match by study + section): "Update Development
 * and Testing on the live site to match the latest Figma exactly, and View
 * All". Fas, Nov 29 call: Israel's final Memory Tubes design is ready ("this is
 * where the final is… make sure it aligns").
 *
 * Figma "END DESIGN +DEV 2027" (fr2xqA4MUG62WcbVFQ0xG9), section Memory Tubes
 * 32:13157: D&T band 32:13738 (6 cards + View All), expanded frame 32:14190
 * (12 cards + "View Less"). Re-checked Nov 29: ids, positions and the rendered
 * band / expanded frame are identical to the Nov 27 plan.
 *
 * Nov 30, Israel (Teams): "I've corrected the duplicate photos and cleaned up
 * the images. Please follow this 12-card order. Show cards 1–6 on the page,
 * and keep the same sequence for all 12 in the expanded view." ("this 12-card
 * order" = the expanded frame 32:14190.) Re-exported Nov 30 into
 * ../exports/memory-tubes-dev-testing-2026-11-30/ (the Nov 29 folder is kept):
 * same 12 titles in the same order; Generating Curiosity is now node 93:15242
 * (was 32:14275) and Leveraging Prompt 93:15266 (was 32:14336, which had
 * Generating Curiosity's photos). The collapsed band's six (32:13744) are now
 * copies of the expanded frame's first six, so there is one order only.
 *
 * Adds ONE new section to cs-memory-tubes, reusing the shared Intervention Grid
 * (Design Assist / Miner / Chalk / Editor) — no code change:
 *   - inserted right after Research Artifacts (showcaseGallery ce9559fb01b2),
 *     so it lands before Project Highlights (highlightReel 6848493b947b);
 *   - Section title "Development & Testing";
 *   - Intro body EMPTY on purpose: Figma's intro is Coral placeholder copy
 *     ("A library of strategic research artifacts aligning the team around
 *     patient experience and metrics.") — Ade / Fas write the real line in
 *     Studio;
 *   - Intervention cards: the 12 card frames of 32:14190, exported @2x
 *     (1168 × 720 PNG each: white card with title, photos, text; no shadow —
 *     the grid draws its own), caption (= alt text) = the card title;
 *   - Cards on the page 6, View All label "View All" (opens the shared popup
 *     with every card, Israel's #2721 — Figma shows an inline "View Less");
 *   - Appearance: band #e3e3db, text #000000 only (like the other grids);
 *     padding / gap left to the shared grid's defaults.
 *
 * Order (Israel, Nov 30): Figma's expanded frame 32:14190, row by row. The
 * page shows its first 6 (The Making, The Thing, The Prompt, Take One, Field
 * Notes - Day 1, Generating Curiosity); View All shows all 12 in the same
 * sequence. The Nov 29 `--order=page` option (the old collapsed order) is
 * gone: `--order=page` now refuses.
 *
 * Guards: the document must still have exactly the sections pinned below
 * (read Nov 29), no "Development & Testing" / interventionGrid section and no
 * open draft; else it refuses. Each file is checked (PNG, 1168 × 720) and
 * looked up by sha1 (an asset already in Sanity is reused, no upload).
 *
 * DRY BY DEFAULT (`-- --dry` or no flag): reads only — no upload, no write.
 * `-- --apply`: re-reads (refuses if anything moved), uploads (sha1 reuse,
 * retries a dropped connection), re-reads again, backs up the whole document
 * to ../exports/sanity-backups/, inserts the section in one patch
 * (`ifRevisionID`), reads back.
 * Options: `-- --dir=<folder>` (default
 * ../exports/memory-tubes-dev-testing-2026-11-30/).
 * Undo: delete the "Development & Testing" section in Studio (or
 * `unset sections[_key=="<key printed below>"]`); the uploaded assets stay.
 *
 * Project Highlights (row 163, on hold per Israel) is NOT touched; the dry run
 * only reports what it still shows.
 *
 *   npx sanity exec scripts/patch-memory-tubes-dev-testing-nov29.ts --with-user-token -- --dry
 *   npx sanity exec scripts/patch-memory-tubes-dev-testing-nov29.ts --with-user-token -- --apply
 */
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";

import { sanityColor } from "../src/lib/sanityAppearanceDefaults";
import { BACKUPS, client as cliClient } from "./lib/structure-nov11";

const client = cliClient.withConfig({ perspective: "raw" });
const APPLY = process.argv.includes("--apply");
const DRY = !APPLY || process.argv.includes("--dry");
if (APPLY && process.argv.includes("--dry")) throw new Error("pass --dry or --apply, not both");
const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const DIR = resolve(arg("dir") ?? join(process.cwd(), "..", "exports", "memory-tubes-dev-testing-2026-11-30"));
const ORDER = arg("order") ?? "expanded";
if (ORDER !== "expanded")
  throw new Error(`--order=${ORDER}: only the expanded order exists since Nov 30 (Israel: cards 1–6 on the page, same sequence for all 12)`);

// ---------------------------------------------------------------------------

const DOC = "cs-memory-tubes";
const SLUG = "memory-tubes";
const AFTER = "ce9559fb01b2"; // showcaseGallery "Research Artifacts"
const NEXT = "6848493b947b"; // highlightReel "Project Highlights" (row 163, on hold — untouched)
const TITLE = "Development & Testing";

/** cs-memory-tubes sections as read on Nov 29 (unchanged since Nov 27 18:36 UTC). */
const PINNED_BEFORE: [key: string, type: string][] = [
  ["2fe3bf68d190", "heroSection"],
  ["ea04b79141fd", "overviewSection"],
  ["c7b45fa514a6", "problemContextSection"],
  ["84408c235c05", "accordionSection"],
  [AFTER, "showcaseGallery"],
  [NEXT, "highlightReel"],
  ["3f0f51399527", "reflectionSection"],
];

const W = 1168;
const H = 720;

/** Expanded frame 32:14190, reading order (row by row, left → right), re-read Nov 30. */
const CARDS = [
  { n: "01", node: "32:14195", slug: "the-making", title: "The Making" },
  { n: "02", node: "32:14206", slug: "the-thing", title: "The Thing" },
  { n: "03", node: "32:14226", slug: "the-prompt", title: "The Prompt" },
  { n: "04", node: "32:14242", slug: "take-one", title: "Take One" },
  { n: "05", node: "32:14260", slug: "field-notes-day-1", title: "Field Notes - Day 1" },
  { n: "06", node: "93:15242", slug: "generating-curiosity", title: "Generating Curiosity" },
  { n: "07", node: "32:14298", slug: "prototype-deployment", title: "Prototype Deployment" },
  { n: "08", node: "32:14319", slug: "take-two", title: "Take Two" },
  { n: "09", node: "93:15266", slug: "leveraging-prompt", title: "Leveraging Prompt" },
  { n: "10", node: "32:14358", slug: "field-observations-and-themes-of-interaction", title: "Field Observations and Themes of Interaction" },
  { n: "11", node: "32:14371", slug: "sense-making", title: "Sense Making" },
  { n: "12", node: "32:14387", slug: "wheel-of-reasoning", title: "Wheel of Reasoning" },
] as const;
type Card = (typeof CARDS)[number];

const ordered: Card[] = [...CARDS];

/** Stable keys, so a second run finds its own section ("already inserted"). */
const hashKey = (s: string) => createHash("sha1").update(s).digest("hex").slice(0, 12);
const SECTION_KEY = hashKey(`${DOC}/development-testing/nov29`);
const itemKey = (c: Card) => hashKey(`${DOC}/development-testing/${c.node}`);

// ---------------------------------------------------------------------------

type ImageField = { _type: "image"; asset: { _type: "reference"; _ref: string } };
type Section = { _key: string; _type: string; sectionTitle?: string } & Record<string, unknown>;
type Doc = { _id: string; _rev: string; slug?: string; sections?: Section[] | null };
type FileInfo = { card: Card; file: string; abs: string; w: number; h: number; bytes: number; sha1: string };

const mb = (n: number) => `${(n / 1e6).toFixed(2)} MB`;

function readCard(card: Card): FileInfo {
  const file = `${card.n}-${card.slug}.png`;
  const abs = join(DIR, file);
  if (!existsSync(abs)) throw new Error(`missing file: ${abs}`);
  const buf = readFileSync(abs);
  const isPng = buf.subarray(1, 4).toString("ascii") === "PNG";
  const w = isPng ? buf.readUInt32BE(16) : 0;
  const h = isPng ? buf.readUInt32BE(20) : 0;
  if (!isPng || w !== W || h !== H) throw new Error(`refusing: ${abs} is ${isPng ? `${w} × ${h}` : "not a PNG"}, expected ${W} × ${H} PNG`);
  return { card, file, abs, w, h, bytes: statSync(abs).size, sha1: createHash("sha1").update(buf).digest("hex") };
}

async function findAsset(sha1: string) {
  return client.fetch<string | null>(`*[_type == "sanity.imageAsset" && sha1hash == $sha1][0]._id`, { sha1 });
}

const TRANSIENT = /ECONNRESET|ETIMEDOUT|EPIPE|ECONNABORTED|EAI_AGAIN|socket hang up|HTTP 408|Request Timeout/i;

/** APPLY ONLY. Reuses an asset with the same sha1; retries a dropped connection. */
async function upload(f: FileInfo): Promise<string> {
  if (!APPLY || DRY) throw new Error("internal: upload called outside --apply");
  const existing = await findAsset(f.sha1);
  if (existing) {
    console.log(`  = ${f.file} → ${existing} (already in Sanity, no upload)`);
    return existing;
  }
  for (let i = 1; ; i++) {
    try {
      const asset = await client.assets.upload("image", createReadStream(f.abs), { filename: `memory-tubes-dt-${f.file}` });
      console.log(`  ↑ ${f.file} (${mb(f.bytes)}) → ${asset._id}`);
      return asset._id;
    } catch (err) {
      const msg = err instanceof Error ? `${(err as NodeJS.ErrnoException).code ?? ""} ${err.message}` : String(err);
      if (i >= 6 || !TRANSIENT.test(msg)) throw err;
      console.log(`  ↻ ${f.file}: ${msg.trim().slice(0, 120)} — retry ${i}/5`);
      await new Promise((r) => setTimeout(r, 3000 * i));
    }
  }
}

async function readDocs() {
  const docs = await client.fetch<Doc[]>(`*[_id in $ids]{ _id, _rev, "slug": slug.current, sections }`, {
    ids: [DOC, `drafts.${DOC}`],
  });
  return { doc: docs.find((d) => d._id === DOC) ?? null, draft: docs.find((d) => d._id === `drafts.${DOC}`) ?? null };
}

/** The section exactly as it is written (assets filled in by `ref`). */
function buildSection(files: FileInfo[], ref: (f: FileInfo) => string): Section {
  return {
    _key: SECTION_KEY,
    _type: "interventionGrid",
    sectionTitle: TITLE,
    // introBody: left empty — Figma's intro is Coral placeholder copy (Ade / Fas).
    items: files.map((f) => ({
      _type: "showcaseItem",
      _key: itemKey(f.card),
      image: { _type: "image", asset: { _type: "reference", _ref: ref(f) } } satisfies ImageField,
      caption: f.card.title,
    })),
    initialVisibleCount: 6,
    readMoreLabel: "View All",
    // Band + text colour only, like the other six grids (Miner / Chalk / Editor);
    // padding / gap stay empty = the shared grid's defaults (60 / 60 @1440).
    appearance: { _type: "appearance", backgroundColor: sanityColor("#e3e3db"), textColor: sanityColor("#000000") },
  };
}

const listOf = (secs: Section[]) => secs.map((s) => `${s._key}:${s._type}`);
const describe = (secs: Section[], mark?: string) =>
  secs.map((s, i) => `  ${s._key === mark ? "+" : " "} [${i}] ${s._type}${s.sectionTitle ? ` "${s.sectionTitle}"` : ""} (${s._key})`).join("\n");

type Plan = { rev: string; sections: Section[]; problems: string[]; already: boolean };

async function plan(log: boolean): Promise<Plan> {
  const say = (s: string) => log && console.log(s);
  const problems: string[] = [];
  const refuse = (m: string) => {
    problems.push(m);
    say(`  REFUSED: ${m}`);
  };
  const { doc, draft } = await readDocs();
  if (!doc) throw new Error(`${DOC} not found`);
  if (doc.slug !== SLUG) throw new Error(`${DOC} has slug ${doc.slug}, expected ${SLUG}`);
  const secs = doc.sections ?? [];
  say(`\n${DOC} rev ${doc._rev} · ${secs.length} sections${draft ? ` · DRAFT drafts.${DOC} rev ${draft._rev}` : " · no draft"}`);
  say(describe(secs));

  const mine = secs.find((s) => s._key === SECTION_KEY);
  if (mine) {
    say(`\n  already inserted: ${mine._type} "${mine.sectionTitle ?? ""}" (${SECTION_KEY}) — nothing to do`);
    return { rev: doc._rev, sections: secs, problems, already: true };
  }
  const want = PINNED_BEFORE.map(([k, t]) => `${k}:${t}`);
  if (!isDeepStrictEqual(listOf(secs), want))
    refuse(`sections changed since Nov 29 — now [${listOf(secs).join(", ")}], pinned [${want.join(", ")}]`);
  for (const s of secs) {
    if (s._type === "interventionGrid") refuse(`already has an interventionGrid "${s.sectionTitle ?? ""}" (${s._key})`);
    else if ((s.sectionTitle ?? "").trim().toLowerCase() === TITLE.toLowerCase())
      refuse(`already has a "${TITLE}" section (${s._type} ${s._key})`);
  }
  if (draft)
    refuse(`drafts.${DOC} exists (rev ${draft._rev}): publishing it after this patch would drop the new section — publish or discard it in Studio first`);
  return { rev: doc._rev, sections: secs, problems, already: false };
}

/** Read-only context for the review: what the page already shows of these slides. */
async function context() {
  const doc = await client.fetch<{
    hl: { layout?: string; sectionTitle?: string; cells?: { _key: string; frames: number; video: boolean }[] } | null;
    ra: { sectionTitle?: string; captions?: (string | null)[] } | null;
  }>(
    `*[_id == $id][0]{
      "hl": sections[_key == $hl][0]{ layout, sectionTitle, "cells": cells[]{ _key, "frames": count(frames), "video": defined(videoFile) } },
      "ra": sections[_key == $ra][0]{ sectionTitle, "captions": items[].caption }
    }`,
    { id: DOC, hl: NEXT, ra: AFTER },
  );
  console.log(`\n— Context (read-only, not changed by this script)`);
  const hl = doc?.hl;
  if (hl)
    console.log(
      `  Project Highlights ${NEXT}: layout ${hl.layout ?? "(unset)"}, ${hl.cells?.length ?? 0} cell(s): ${(hl.cells ?? []).map((c) => `${c._key} ${c.frames} frame(s)${c.video ? " + video" : ""}`).join(", ")}` +
        `\n    → live it cycles the OLD versions of 8 of these slides (The Making, The Prompt, The Thing, Take One, Generating Curiosity, Prototype Deployment, Leveraging Prompt, Sense Making) — a duplicate once D&T is live (row 163 is on hold: Israel / Fas)`,
    );
  const titles = new Set(CARDS.map((c) => c.title.toLowerCase()));
  const dup = (doc?.ra?.captions ?? []).filter((c): c is string => !!c && titles.has(c.trim().toLowerCase()));
  console.log(
    `  Research Artifacts ${AFTER}: ${doc?.ra?.captions?.length ?? 0} slides; same titles as D&T cards: ${dup.length ? dup.join(", ") : "none"}`,
  );
  const grids = await client.fetch<{ slug: string; grids: { _key: string; sectionTitle?: string; n: number; visible?: number; label?: string; bg?: string; pt?: unknown; pb?: unknown; gap?: unknown; maxWidth?: string }[] }[]>(
    `*[_type == "caseStudy" && !(_id in path("drafts.**")) && count(sections[_type == "interventionGrid"]) > 0]{
      "slug": slug.current,
      "grids": sections[_type == "interventionGrid"]{ _key, sectionTitle, "n": count(items), "visible": initialVisibleCount, "label": readMoreLabel,
        "bg": appearance.backgroundColor.hex, "pt": appearance.paddingTop, "pb": appearance.paddingBottom, "gap": appearance.contentGap, "maxWidth": appearance.maxWidth }
    } | order(slug asc)`,
  );
  console.log(`  Other Intervention Grid bands (same shared code; this script changes none of them):`);
  for (const d of grids)
    for (const g of d.grids)
      console.log(
        `    ${d.slug.padEnd(24)} "${g.sectionTitle ?? ""}" ${g._key}: ${g.n} cards, ${g.visible ?? "(6)"} on the page, label ${JSON.stringify(g.label ?? null)}, bg ${g.bg ?? "(default)"}, padding ${String(g.pt ?? "-")} / ${String(g.pb ?? "-")}, gap ${String(g.gap ?? "-")}, maxWidth ${g.maxWidth ?? "-"}`,
      );
}

async function main() {
  console.log(`patch-memory-tubes-dev-testing-nov29 (${DRY ? "DRY — no upload, nothing written" : "APPLY"}) · order ${ORDER} · dir ${DIR}`);

  // Local files first (no network).
  const files = ordered.map(readCard);
  const shas = new Map<string, string>();
  for (const f of files) {
    const seen = shas.get(f.sha1);
    if (seen) throw new Error(`refusing: ${f.file} and ${seen} are the same file (sha1 ${f.sha1})`);
    shas.set(f.sha1, f.file);
  }

  const first = await plan(true);
  if (first.already) return;

  // Read-only asset lookup (dry and apply).
  const existing = new Map<string, string | null>();
  for (const f of files) existing.set(f.sha1, await findAsset(f.sha1));

  const preview = buildSection(files, (f) => existing.get(f.sha1) ?? `(new upload: ${f.file})`);
  console.log(`\n— New section (Studio: "Intervention Grid"), inserted after ${AFTER} (Research Artifacts), before ${NEXT} (Project Highlights)`);
  console.log(`  _key ${SECTION_KEY} · Section title "${TITLE}" · Intro body (empty — placeholder copy not published; Ade / Fas)`);
  console.log(`  Cards on the page ${preview.initialVisibleCount} · View All label "${preview.readMoreLabel}" (opens the shared popup with all 12)`);
  const app = preview.appearance as Record<string, { hex: string }>;
  console.log(
    `  Appearance: band ${app.backgroundColor.hex}, text ${app.textColor.hex}; padding / gap empty = the shared grid's defaults (Figma's band has ~102 top / bottom — see the review page)`,
  );
  console.log(`  Intervention cards (${files.length}, order ${ORDER} = Figma 32:14190, Israel Nov 30: 1–6 on the page, all 12 in View All):`);
  files.forEach((f, i) => {
    const a = existing.get(f.sha1);
    console.log(
      `   ${String(i + 1).padStart(2)} ${i < 6 ? "page " : "popup"} ${f.card.title.padEnd(46)} Figma ${f.card.node.padEnd(9)} ${f.file.padEnd(52)} ${f.w} × ${f.h} ${mb(f.bytes)} sha1 ${f.sha1.slice(0, 12)}… ${a ? `= ${a} (reuse)` : "→ would UPLOAD"}`,
    );
  });
  const toUpload = files.filter((f) => !existing.get(f.sha1));
  console.log(`  files: ${files.length} (${toUpload.length} new upload(s), ${mb(toUpload.reduce((n, f) => n + f.bytes, 0))}; ${files.length - toUpload.length} reused by sha1)`);

  const after = [...first.sections];
  after.splice(after.findIndex((s) => s._key === AFTER) + 1, 0, preview);
  console.log(`\n— Sections after the insert:\n${describe(after, SECTION_KEY)}`);

  await context();

  if (first.problems.length) {
    console.log(`\n— REFUSED (${first.problems.length}) — nothing is written until each is resolved`);
    for (const m of first.problems) console.log(`  - ${m}`);
    if (!DRY) throw new Error(`refusing: ${first.problems.length} item(s) not as expected (see above)`);
  }
  if (DRY) return console.log(`\ndry run — no upload, nothing written (re-run with -- --apply to upload + write; production)`);

  // Re-read before uploading; refuse if anything moved.
  const sig = (p: Plan) => JSON.stringify([p.rev, listOf(p.sections), p.problems]);
  if (sig(await plan(false)) !== sig(first)) throw new Error("refusing: the document changed while planning — run again");

  console.log(`\nuploads:`);
  const assetBySha = new Map<string, string>();
  for (const f of files) assetBySha.set(f.sha1, await upload(f));

  // Re-read again right before writing.
  const p = await plan(false);
  if (sig(p) !== sig(first)) throw new Error("refusing: the document changed during the uploads — nothing written; run again (uploads are reused by sha1)");
  const section = buildSection(files, (f) => assetBySha.get(f.sha1)!);

  mkdirSync(BACKUPS, { recursive: true });
  const backup = join(BACKUPS, `memory-tubes-dev-testing-nov29-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  const whole = await client.fetch(`*[_id == $id][0]`, { id: DOC });
  writeFileSync(backup, JSON.stringify({ rev: p.rev, insertAfter: AFTER, section, documentBefore: whole }, null, 1));
  console.log(`\nbackup (whole document + the new section) → ${backup}`);

  const res = await client.mutate(
    [{ patch: { id: DOC, ifRevisionID: p.rev, insert: { after: `sections[_key=="${AFTER}"]`, items: [section] } } }] as never,
    { visibility: "sync" },
  );
  console.log(`✓ committed: inserted "${TITLE}" (${SECTION_KEY}), transaction ${(res as { transactionId?: string }).transactionId ?? ""} at ${new Date().toISOString()}`);

  console.log(`\nread back:`);
  const { doc } = await readDocs();
  const secs = doc?.sections ?? [];
  const wantKeys = [...PINNED_BEFORE.map(([k]) => k)];
  wantKeys.splice(wantKeys.indexOf(AFTER) + 1, 0, SECTION_KEY);
  const orderOk = isDeepStrictEqual(secs.map((s) => s._key), wantKeys);
  const got = secs.find((s) => s._key === SECTION_KEY);
  const sectionOk = isDeepStrictEqual(got, section);
  console.log(`  ${orderOk ? "OK   " : "WRONG"} section order: ${secs.map((s) => s._key).join(", ")}`);
  console.log(`  ${sectionOk ? "OK   " : "WRONG"} section ${SECTION_KEY}: ${(got?.items as unknown[] | undefined)?.length ?? 0} cards`);
  console.log(`  ${DOC} rev ${doc?._rev}`);
  if (!orderOk || !sectionOk) throw new Error("read-back check failed — see above; restore from the backup");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
