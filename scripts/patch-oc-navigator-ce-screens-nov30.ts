/**
 * OC Resource Navigator · Core Experience Flow — the 4 band screens at ONE size
 * (Israel on the Nov 30 call, docs/meetings/2026-11-30-actions.md item 7, no own
 * sheet row: "they are not the same. This one is smaller, this one is big…
 * Everything should be the same"; Xian Nov 30: "go OC Navigator CE screens").
 *
 * Why they differ: Israel uploaded them Nov 28 01:12–01:19 UTC as Figma exports
 * of four DIFFERENT-size frames in END DESIGN (fr2xqA4MUG62WcbVFQ0xG9) CE
 * `122:21191`: 574 × 376, 536 × 376, 546 × 383, 574 × 389 (@3x = 1722 × 1128,
 * 1608 × 1128, 1703 × 1194*, 1722 × 1167). The site draws each full-frame PNG at
 * the column width (CaseStudyView: imageWidth/imageHeight set → preserveFullFrame,
 * `w-full h-auto`, no extra frame / shadow), so at 1440 all four are 617 wide
 * but 404 / 432 / 432 / 418 tall, and on phones 320 × 210 / 224 / 224 / 217.
 * The four tablet mock-ups themselves are four different shapes (device box
 * aspect 1.549 / 1.449 / 1.455 / 1.472), so no plain export can make them
 * identical. (* the third upload doesn't match its frame's @3x size either.)
 *
 * What this script uploads (exports/oc-navigator-ce-screens-2026-11-30/): the
 * full-resolution source mock-ups from Figma (the image fills, 1475–1516 px
 * wide, transparent outside the device) — each cropped to its device + soft
 * shadow, scaled so every DEVICE is 880 px tall (all scales ≤ 0.99, no
 * upscaling) and centred on the same 1380 × 904 transparent canvas. Result:
 * every screen renders at the same height (404 at 1440, 210 on phones), rows
 * line up top and bottom; widths differ only by the mock-ups' own shapes
 * (device 1362 / 1275 / 1280 / 1297 of 1380). Same tablet bezel + shadow as
 * before (baked in, as with the live uploads), nothing added by code.
 *
 * Mapped by content (not order): previewScreens
 *   dee87e6f73a1 "Two Ways In:"            home / categories     ← 01-two-ways-in.png
 *   26c225234f6a "Answer at Your Pace:"    My Needs Assessment   ← 02-answer-at-your-pace.png
 *   ed69f366ee84 "Personalized Results:"   Assessment Results    ← 03-personalized-results.png
 *   22854844533e "Know Where to Go:"       Resource Details      ← 04-know-where-to-go.png
 * Also sets each screen's "Display width / height" to 1380 / 904 (they only
 * need to be set — that switches on full-frame drawing; the old values
 * 1153 × 841 / 1168 × 901 / 1159 × 833 / 1147 × 833 were arbitrary).
 * Labels / descriptions are NOT touched (live "Two Ways In…" ≠ Figma's
 * "Discover Resources…" = copy, Ade / Fas). The View All popup (12 screens,
 * all 1187 × 773) is consistent and NOT touched.
 *
 * Refuses if a draft is open, a screen's current asset isn't the pinned one or
 * has a crop / hotspot, or a file isn't the expected 1380 × 904 PNG. Fetches
 * _rev at run time and writes with ifRevisionId (another patch on this study
 * — Highlights — may land first; then just re-run). Dry by default (no upload).
 * `-- --apply`: uploads (sha1 reuse, retries), backs up the document to
 * ../exports/sanity-backups/, writes, reads back. Undo: restore the 4 image
 * refs + display sizes from the backup (old ids pinned below).
 *
 *   npx sanity exec scripts/patch-oc-navigator-ce-screens-nov30.ts --with-user-token -- --dry
 *   npx sanity exec scripts/patch-oc-navigator-ce-screens-nov30.ts --with-user-token -- --apply
 */
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

import { BACKUPS, client as cliClient } from "./lib/structure-nov11";

const client = cliClient.withConfig({ perspective: "raw" });
const APPLY = process.argv.includes("--apply");
if (APPLY && process.argv.includes("--dry")) throw new Error("pass --dry or --apply, not both");

const DOC_ID = "cs-oc-digital-resource-navigator";
const SLUG = "oc-digital-resource-navigator";
const CE_KEY = "f9da2863494d";
const DIR = join(process.cwd(), "..", "exports", "oc-navigator-ce-screens-2026-11-30");
const SIZE: [number, number] = [1380, 904];

const SCREENS = [
  { key: "dee87e6f73a1", label: "Two Ways In:", file: "01-two-ways-in.png", cur: "image-e3be6e269856aca1f81920d541323f68ef7b125d-1722x1128-png" },
  { key: "26c225234f6a", label: "Answer at Your Pace:", file: "02-answer-at-your-pace.png", cur: "image-14d29352b7c785553503f966c3ac596595ed23ab-1608x1128-png" },
  { key: "ed69f366ee84", label: "Personalized Results:", file: "03-personalized-results.png", cur: "image-c8c4f4c10b7ae52b704d5585e61d7a0b000e3bb0-1703x1194-png" },
  { key: "22854844533e", label: "Know Where to Go:", file: "04-know-where-to-go.png", cur: "image-cfc934248ccedbca618d4bdd9a91e81feaa26654-1722x1167-png" },
] as const;

type ImageField = { _type?: string; asset?: { _ref?: string }; crop?: unknown; hotspot?: unknown };
type Screen = { _key: string; _type: string; label?: string; image?: ImageField | null; imageWidth?: number; imageHeight?: number };
type Section = { _key: string; _type: string; previewScreens?: Screen[] | null };
type Doc = { _id: string; _rev: string; slug?: string; sections?: Section[] | null };

const TRANSIENT = /ECONNRESET|ETIMEDOUT|EPIPE|ECONNABORTED|EAI_AGAIN|socket hang up|HTTP 408|Request Timeout/i;

function readFile(file: string) {
  const abs = join(DIR, file);
  if (!existsSync(abs)) throw new Error(`missing file: ${abs}`);
  const buf = readFileSync(abs);
  const isPng = buf.subarray(1, 4).toString("ascii") === "PNG";
  const w = isPng ? buf.readUInt32BE(16) : 0;
  const h = isPng ? buf.readUInt32BE(20) : 0;
  if (!isPng || w !== SIZE[0] || h !== SIZE[1]) throw new Error(`refusing: ${abs} is ${isPng ? `${w} × ${h}` : "not a PNG"}, expected ${SIZE.join(" × ")} PNG`);
  return { abs, bytes: statSync(abs).size, sha1: createHash("sha1").update(buf).digest("hex") };
}

async function check() {
  const docs = await client.fetch<Doc[]>(`*[_id in $ids]{ _id, _rev, "slug": slug.current, sections }`, { ids: [DOC_ID, `drafts.${DOC_ID}`] });
  const doc = docs.find((d) => d._id === DOC_ID);
  const draft = docs.find((d) => d._id === `drafts.${DOC_ID}`);
  if (!doc) throw new Error(`${DOC_ID} not found`);
  if (doc.slug !== SLUG) throw new Error(`${DOC_ID} has slug ${doc.slug}, expected ${SLUG}`);
  if (draft) throw new Error(`draft drafts.${DOC_ID} is open (rev ${draft._rev}) — publish or discard it in Studio first`);
  const ces = (doc.sections ?? []).filter((s) => s._key === CE_KEY);
  if (ces.length !== 1 || ces[0]._type !== "coreExperience") throw new Error(`expected one coreExperience with _key ${CE_KEY}, found ${ces.length}`);
  const screens = ces[0].previewScreens ?? [];
  if (screens.length !== SCREENS.length) throw new Error(`expected ${SCREENS.length} preview screens, found ${screens.length}`);
  return { doc, screens };
}

async function main() {
  console.log(`patch-oc-navigator-ce-screens-nov30 (${APPLY ? "APPLY" : "dry"}) — OC Resource Navigator · Core Experience Flow, 4 screens at one size`);
  const files = SCREENS.map((s) => ({ ...s, f: readFile(s.file) }));
  const { doc, screens } = await check();
  console.log(`  ${doc._id} rev ${doc._rev} · coreExperience ${CE_KEY}`);

  type Step = { key: string; label: string; file: string; abs: string; bytes: number; sha1: string; existing: string | null; before: string; beforeDims: string };
  const steps: Step[] = [];
  for (const s of files) {
    const sc = screens.find((x) => x._key === s.key);
    if (!sc) throw new Error(`preview screen ${s.key} (${s.label}) not found`);
    if ((sc.label ?? "").trim() !== s.label) throw new Error(`screen ${s.key} label is "${sc.label}", expected "${s.label}" — mapping changed?`);
    const ref = sc.image?.asset?._ref ?? "(none)";
    const existing = await client.fetch<string | null>(`*[_type == "sanity.imageAsset" && sha1hash == $h][0]._id`, { h: s.f.sha1 });
    const dims = `${sc.imageWidth ?? "-"} × ${sc.imageHeight ?? "-"}`;
    if (existing && ref === existing && sc.imageWidth === SIZE[0] && sc.imageHeight === SIZE[1]) {
      console.log(`  = ${s.key} "${s.label}" already set (${ref})`);
      continue;
    }
    if (ref !== s.cur && ref !== existing) throw new Error(`screen ${s.key} image is ${ref}, expected ${s.cur} (Studio upload since Nov 28?)`);
    if (sc.image?.crop || sc.image?.hotspot) throw new Error(`screen ${s.key} has a crop / hotspot set in Studio — check before replacing`);
    steps.push({ key: s.key, label: s.label, file: s.file, ...s.f, existing, before: ref, beforeDims: dims });
  }
  for (const s of steps) {
    const m = /-(\d+)x(\d+)-png$/.exec(s.before);
    console.log(
      `  CHANGE   ${s.key} "${s.label}"\n` +
        `             image   ${s.before}${m ? `  (${m[1]} × ${m[2]})` : ""}\n` +
        `           → image   ${s.existing ?? `(new upload: ${s.file}, ${(s.bytes / 1e6).toFixed(2)} MB, sha1 ${s.sha1.slice(0, 12)}…)`}  (${SIZE.join(" × ")})\n` +
        `             display ${s.beforeDims} → ${SIZE.join(" × ")}`,
    );
  }
  console.log("  effect   1440: all 4 drawn 617 × 404 (was 404 / 432 / 432 / 418 tall) · 375: 320 × 210 (was 210 / 224 / 224 / 217) · View All popup + captions unchanged");
  if (!steps.length) return console.log("nothing to do");
  if (!APPLY) return console.log(`${steps.length} screen(s) to replace — dry run, nothing uploaded or written`);

  // apply: upload, re-check, back up, write, read back
  const ids = new Map<string, string>();
  for (const s of steps) {
    if (s.existing) {
      ids.set(s.key, s.existing);
      console.log(`  = ${s.file} → ${s.existing} (already in Sanity, no upload)`);
      continue;
    }
    for (let i = 1; ; i++) {
      try {
        const a = await client.assets.upload("image", createReadStream(s.abs), { filename: s.file });
        ids.set(s.key, a._id);
        console.log(`  ↑ ${s.file} (${(s.bytes / 1e6).toFixed(2)} MB) → ${a._id}`);
        break;
      } catch (err) {
        const msg = err instanceof Error ? `${(err as NodeJS.ErrnoException).code ?? ""} ${err.message}` : String(err);
        if (i >= 6 || !TRANSIENT.test(msg)) throw err;
        console.log(`  ↻ upload: ${msg.trim().slice(0, 120)} — retry ${i}/5`);
        await new Promise((r) => setTimeout(r, 3000 * i));
      }
    }
  }

  const again = await check(); // refuses if a draft opened meanwhile
  for (const s of steps) {
    const ref = again.screens.find((x) => x._key === s.key)?.image?.asset?._ref;
    if (ref !== s.before) throw new Error(`screen ${s.key} changed since the plan (${ref}) — re-run`);
  }
  const full = await client.fetch(`*[_id == $id][0]`, { id: DOC_ID });
  mkdirSync(BACKUPS, { recursive: true });
  const backup = join(BACKUPS, `oc-navigator-ce-screens-nov30-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(backup, JSON.stringify(full, null, 2));
  console.log(`  backup → ${backup}`);

  const set: Record<string, unknown> = {};
  for (const s of steps) {
    const base = `sections[_key=="${CE_KEY}"].previewScreens[_key=="${s.key}"]`;
    set[`${base}.image`] = { _type: "image", asset: { _type: "reference", _ref: ids.get(s.key) } };
    set[`${base}.imageWidth`] = SIZE[0];
    set[`${base}.imageHeight`] = SIZE[1];
  }
  const res = await client.transaction().patch(DOC_ID, (p) => p.ifRevisionId(again.doc._rev).set(set)).commit();
  console.log(`✓ committed ${steps.length} screen(s), transaction ${res.transactionId} at ${new Date().toISOString()}`);

  const after = await client.fetch<Screen[] | null>(`*[_id == $id][0].sections[_key == $k][0].previewScreens`, { id: DOC_ID, k: CE_KEY });
  let ok = true;
  for (const s of steps) {
    const sc = after?.find((x) => x._key === s.key);
    const good = sc?.image?.asset?._ref === ids.get(s.key) && sc?.imageWidth === SIZE[0] && sc?.imageHeight === SIZE[1];
    ok &&= good;
    console.log(`read back ${s.key} "${s.label}": ${good ? "OK" : "MISMATCH"} (${sc?.image?.asset?._ref}, ${sc?.imageWidth} × ${sc?.imageHeight})`);
  }
  if (!ok) process.exit(1);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
