/**
 * Israel's close-out tracker row 212, Vuforia Editor (Nov 30 call,
 * docs/meetings/2026-11-30-actions.md item 14). Figma END DESIGN
 * (fr2xqA4MUG62WcbVFQ0xG9), Editor section `6:114110`, desktop `8:27478`.
 * Data only, study `cs-vuforia-expert-capture` (title "Vuforia Editor"). Three
 * parts, each can be applied on its own with `--only=text,colours,tiles`:
 *
 *  text    — "I don't know where all this text is coming from… It should just
 *            be this first one." Keep each band's FIRST paragraph verbatim and
 *            remove the "Motion Demonstration" / "Core Experience Flow" h3 +
 *            paragraph pairs under it:
 *              Expert Capture Flow grid `c8261cad65be` introBody
 *              Speech to Text band      `861ce06e8586` body
 *              Versioning & Approval    `f459c5c74282` body
 *            (The Vuforia Editor Demo band `953bbef4665e` already has one
 *            paragraph — untouched.) Block _keys + texts pinned.
 *  colours — "go to the END design… the color, so just match that": the
 *            Versioning & Approval demo band `f459c5c74282` #e9eef7 → #c2c7ce
 *            (END DESIGN `8:38842`: a #c2c7ce fill over the frame's #e9eef7,
 *            which shows only as a 5 px strip at the bottom). Text #171717
 *            stays (contrast ~10.5:1). The other bands already match END
 *            DESIGN: Editor Demo `8:27959` + Speech to Text `8:33341` #dedede,
 *            the three grids `8:27971` / `8:33478` / `8:38993` #e6ece8.
 *  tiles   — "it looks weird having this on top of white… it shouldn't be
 *            white": Versioning grid `38ccbbb35fdd` items. Live: 31 tiles,
 *            2560 × 1561 transparent PNGs, so the grid card's white (bg-white,
 *            aspect 573/373, object-contain) shows round them. New: END DESIGN
 *            expanded grid `30:47334` (page grid `8:38993` = its first 6),
 *            each 573 × 373 tile frame @2x = 1146 × 746 with the #c2c7ce plate
 *            baked in, exactly like the Expert Capture / Speech to Text tiles
 *            (they fill the card; no white, no double plate). Figma order.
 *            Figma has 13 tiles, but tile 13 (`33:26046`) is pixel-identical
 *            to tile 11 (`30:47354`) → 12 by default; `--keep-dup` = all 13.
 *            The 31 → 12 change drops the live tiles Figma doesn't show
 *            (the "Get started" screens and repeated states) — Israel's END
 *            DESIGN selection. initialVisibleCount (6) and "View All" stay.
 *
 * Videos are NOT touched (Sakib, rows 220 / 222): each demo band takes its
 * video in Studio → "Desktop animation / video asset" (`videoFile`) or
 * "Desktop animation / video URL" (`videoUrl`); "Static image fallback"
 * (`posterImage`) stays as the poster while it loads.
 *
 * Dry by default (reads only, no upload). `-- --apply`: uploads the tiles
 * (sha1 reuse, retries), re-reads, backs up the document to
 * ../exports/sanity-backups/, writes with ifRevisionID, reads back. Refuses if
 * a draft is open or anything pinned changed. Undo: restore from the backup.
 *
 *   npx sanity exec scripts/patch-editor-212-nov30.ts --with-user-token -- --dry
 *   npx sanity exec scripts/patch-editor-212-nov30.ts --with-user-token -- --apply --only=text,colours
 *   npx sanity exec scripts/patch-editor-212-nov30.ts --with-user-token -- --apply --only=tiles
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

import { BACKUPS, client as cliClient, image, key, uploadedCount } from "./lib/structure-nov11";
import { sanityColor } from "../src/lib/sanityAppearanceDefaults";

const client = cliClient.withConfig({ perspective: "raw" });
const APPLY = process.argv.includes("--apply");
if (APPLY && process.argv.includes("--dry")) throw new Error("pass --dry or --apply, not both");
const onlyArg = process.argv.find((a) => a.startsWith("--only="));
const PARTS = new Set((onlyArg ? onlyArg.slice(7) : "text,colours,tiles").split(",").map((s) => s.trim()));
for (const p of PARTS) if (!["text", "colours", "tiles"].includes(p)) throw new Error(`unknown part ${p} (text, colours, tiles)`);
const KEEP_DUP = process.argv.includes("--keep-dup");

const DOC_ID = "cs-vuforia-expert-capture";
const SLUG = "vuforia-expert-capture";

/** text: per section, the kept first block + the blocks to remove (pinned). */
const TEXT = [
  {
    key: "c8261cad65be", field: "introBody", label: "Expert Capture Flow (grid intro)",
    keep: ["35a0c7d19766", "Help authors organize captured content into a procedure they can refine"],
    remove: [
      ["00347fafb839", "h3", "Motion Demonstration"],
      ["cab5c37e1771", "normal", "From captured material to a structured procedure in Editor."],
      ["44253c5fae8b", "h3", "Core Experience Flow"],
      ["6f873b75fd7d", "normal", "The flow connects capture with authoring"],
    ],
  },
  {
    key: "861ce06e8586", field: "body", label: "Speech to Text (demo band)",
    keep: ["e7765c35ce23", "Bring spoken guidance into the authoring workflow"],
    remove: [
      ["673684648912", "h3", "Motion Demonstration"],
      ["0ec2ec65bb63", "normal", "From recorded narration to editable instruction text."],
      ["0208cc82f153", "h3", "Core Experience Flow"],
      ["ab08dfc86d70", "normal", "Speech-to-text provides a starting point for written instructions."],
    ],
  },
  {
    key: "f459c5c74282", field: "body", label: "Versioning & Approval (demo band)",
    keep: ["bc1adca1807e", "Support revisions and review while distinguishing work in progress"],
    remove: [
      ["6c60c9d7a497", "h3", "Motion Demonstration"],
      ["b2f4d35b1854", "normal", "From an edited procedure through versioning and approval."],
      ["d2fe347af8ac", "h3", "Core Experience Flow"],
      ["1d842982e138", "normal", "The flow connects revisions with review and release."],
    ],
  },
] as const;

const COLOUR = { key: "f459c5c74282", from: "#e9eef7", to: "#c2c7ce" };
const COLOUR_UNCHANGED: [string, string, string][] = [
  ["953bbef4665e", "Vuforia Editor Demo (8:27959)", "#dedede"],
  ["861ce06e8586", "Speech to Text demo (8:33341)", "#dedede"],
  ["c8261cad65be", "Expert Capture Flow grid (8:27971)", "#e6ece8"],
  ["4756d30b216b", "Speech to Text grid (8:33478)", "#e6ece8"],
  ["38ccbbb35fdd", "Versioning & Approval grid (8:38993)", "#e6ece8"],
];

const GRID_KEY = "38ccbbb35fdd";
const GRID_COUNT = 31;
const GRID_FIRST = "image-c01ee90984a22d299dd9088fbafff14b29f94888-2560x1561-png";
const GRID_LAST = "image-3a2c4d20b3f00088172732f9f1a51ea2d21a5891-2560x1561-png";
const DIR = join(process.cwd(), "..", "exports", "editor-212-2026-11-30", "versioning-tiles");
/** Figma order (END DESIGN 30:47334, rows left → right); what each shows. */
const TILES: [string, string][] = [
  ["01-33-16906.png", "procedure editor, empty Comment History"],
  ["02-33-17734.png", "procedure editor, Version History panel"],
  ["03-33-19246.png", "review, Create Release dialog"],
  ["04-33-20389.png", "media library with release popover"],
  ["05-33-20867.png", "Procedure Activity, pending"],
  ["06-33-21074.png", "review, comment history"],
  ["07-33-21360.png", "procedure editor, step flagged + comments"],
  ["08-33-21567.png", "procedure editor, Version History (selected)"],
  ["09-30-47351.png", "review, Create Release (filled)"],
  ["10-30-47352.png", "review, comments + new updates"],
  ["11-30-47354.png", "review, Approve / Decline"],
  ["12-30-47355.png", "Procedure Activity, approved"],
  ["13-33-26046.png", "= tile 11 (pixel-identical duplicate in Figma)"],
];
const TILE_SIZE: [number, number] = [1146, 746];

type Block = { _key: string; _type: string; style?: string; children?: { text?: string }[] } & Record<string, unknown>;
type Section = { _key: string; _type: string; sectionTitle?: string } & Record<string, unknown>;
type Doc = { _id: string; _rev: string; slug?: string; sections?: Section[] };

const txt = (b: Block) => (b.children ?? []).map((c) => c.text ?? "").join("");
const hexOf = (s: Section) => ((s.appearance as { backgroundColor?: { hex?: string } } | undefined)?.backgroundColor?.hex ?? "").toLowerCase();

function tileFiles() {
  const list = KEEP_DUP ? TILES : TILES.slice(0, 12);
  return list.map(([file, what]) => {
    const abs = join(DIR, file);
    if (!existsSync(abs)) throw new Error(`missing tile: ${abs}`);
    const buf = readFileSync(abs);
    const isPng = buf.subarray(1, 4).toString("ascii") === "PNG";
    const w = isPng ? buf.readUInt32BE(16) : 0;
    const h = isPng ? buf.readUInt32BE(20) : 0;
    if (!isPng || w !== TILE_SIZE[0] || h !== TILE_SIZE[1]) throw new Error(`refusing: ${file} is ${w} × ${h}, expected ${TILE_SIZE.join(" × ")} PNG`);
    return { file, what, abs, bytes: buf.length, sha1: createHash("sha1").update(buf).digest("hex") };
  });
}

async function load() {
  const docs = await client.fetch<Doc[]>(`*[_id in $ids]{ _id, _rev, "slug": slug.current, sections }`, { ids: [DOC_ID, `drafts.${DOC_ID}`] });
  const doc = docs.find((d) => d._id === DOC_ID);
  const draft = docs.find((d) => d._id === `drafts.${DOC_ID}`);
  if (!doc) throw new Error(`${DOC_ID} not found`);
  if (doc.slug !== SLUG) throw new Error(`${DOC_ID} has slug ${doc.slug}, expected ${SLUG}`);
  if (draft) throw new Error(`draft drafts.${DOC_ID} is open (rev ${draft._rev}) — publish or discard it in Studio first`);
  const sec = (k: string) => {
    const s = (doc.sections ?? []).filter((x) => x._key === k);
    if (s.length !== 1) throw new Error(`expected one section ${k}, found ${s.length}`);
    return s[0];
  };
  return { doc, sec };
}

type Plan = { unset: string[]; set: Record<string, unknown>; lines: string[] };

async function plan(): Promise<Plan & { rev: string; tiles: ReturnType<typeof tileFiles> }> {
  const { doc, sec } = await load();
  const out: Plan = { unset: [], set: {}, lines: [] };
  out.lines.push(`  ${doc._id} rev ${doc._rev} · parts: ${[...PARTS].join(", ")}`);

  if (PARTS.has("text")) {
    for (const t of TEXT) {
      const s = sec(t.key);
      const blocks = (s[t.field] as Block[] | undefined) ?? [];
      const first = blocks[0];
      out.lines.push(`  TEXT  ${t.label} · ${t.key}.${t.field} (${blocks.length} blocks)`);
      if (!first || first._key !== t.keep[0] || !txt(first).startsWith(t.keep[1])) throw new Error(`${t.label}: first block changed (${first?._key} "${first ? txt(first).slice(0, 60) : ""}")`);
      out.lines.push(`        keep   [${first._key}] "${txt(first)}"`);
      const present = blocks.slice(1);
      if (present.length === 0) { out.lines.push("        already only the first paragraph"); continue; }
      const want = t.remove.map((r) => r[0]);
      if (present.length !== want.length || present.some((b, i) => b._key !== want[i])) throw new Error(`${t.label}: blocks after the first changed (${present.map((b) => b._key).join(", ")})`);
      for (const [k, style, start] of t.remove) {
        const b = present.find((x) => x._key === k)!;
        if ((b.style ?? "") !== style || !txt(b).startsWith(start)) throw new Error(`${t.label}: block ${k} changed (${b.style} "${txt(b).slice(0, 60)}")`);
        out.lines.push(`        remove [${k}] ${style === "h3" ? "h3 " : ""}"${txt(b).slice(0, 90)}${txt(b).length > 90 ? "…" : ""}"`);
        out.unset.push(`sections[_key=="${t.key}"].${t.field}[_key=="${k}"]`);
      }
    }
  }

  if (PARTS.has("colours")) {
    const s = sec(COLOUR.key);
    const cur = hexOf(s);
    out.lines.push(`  COLOUR ${s.sectionTitle} demo band · ${COLOUR.key}: background ${cur} → ${COLOUR.to} (text #171717 kept)`);
    if (cur === COLOUR.to) out.lines.push("        already set");
    else {
      if (cur !== COLOUR.from) throw new Error(`colour: ${COLOUR.key} background is ${cur}, expected ${COLOUR.from}`);
      out.set[`sections[_key=="${COLOUR.key}"].appearance.backgroundColor`] = sanityColor(COLOUR.to);
    }
    for (const [k, label, hex] of COLOUR_UNCHANGED) {
      const h = hexOf(sec(k));
      out.lines.push(`        unchanged ${label}: ${h}${h === hex ? " = Figma" : ` ≠ Figma ${hex} (not changed — report)`}`);
    }
  }

  let tiles: ReturnType<typeof tileFiles> = [];
  if (PARTS.has("tiles")) {
    const s = sec(GRID_KEY);
    const items = (s.items as { _key: string; image?: { asset?: { _ref?: string } } }[] | undefined) ?? [];
    tiles = tileFiles();
    const refs = items.map((i) => i.image?.asset?._ref ?? "");
    const existing = await client.fetch<{ _id: string; sha1hash: string }[]>(`*[_type == "sanity.imageAsset" && sha1hash in $s]{ _id, sha1hash }`, { s: tiles.map((t) => t.sha1) });
    const isNew = refs.length === tiles.length && refs.every((r) => /-1146x746-png$/.test(r)) && tiles.every((t) => existing.some((e) => e.sha1hash === t.sha1 && refs.includes(e._id)));
    out.lines.push(`  TILES ${s.sectionTitle} grid · ${GRID_KEY}: ${items.length} items (${refs[0]?.replace(/^image-(\w{12})\w*-/, "$1…-")} …) → ${tiles.length} tiles 1146 × 746, grey plate baked in, Figma order; initialVisibleCount ${String(s.initialVisibleCount)} + "${String(s.readMoreLabel)}" kept`);
    if (isNew) out.lines.push("        already the Figma tiles");
    else {
      if (items.length !== GRID_COUNT || refs[0] !== GRID_FIRST || refs[refs.length - 1] !== GRID_LAST) throw new Error(`tiles: grid changed since Nov 30 (${items.length} items, first ${refs[0]}, last ${refs[refs.length - 1]})`);
      tiles.forEach((t, i) => {
        const hit = existing.find((e) => e.sha1hash === t.sha1);
        out.lines.push(`        ${String(i + 1).padStart(2)} ${i < 6 ? "page " : "popup"} ${t.file.padEnd(17)} ${(t.bytes / 1e3).toFixed(0).padStart(4)} KB  ${t.what}${hit ? `  (= ${hit._id}, no upload)` : ""}`);
      });
      if (!KEEP_DUP) out.lines.push(`        —  skipped 13-33-26046.png: pixel-identical to tile 11 (Figma duplicate; --keep-dup adds it)`);
      const up = tiles.filter((t) => !existing.some((e) => e.sha1hash === t.sha1));
      out.lines.push(`        upload ${up.length} file(s), ${(up.reduce((a, t) => a + t.bytes, 0) / 1e6).toFixed(2)} MB (live 31 tiles total 2.93 MB stay in the asset library, unreferenced)`);
      out.set[`sections[_key=="${GRID_KEY}"].items`] = "__TILES__";
    }
  }
  return { ...out, rev: doc._rev, tiles };
}

async function main() {
  console.log(`patch-editor-212-nov30 (${APPLY ? "APPLY" : "dry"}) — row 212 Vuforia Editor`);
  const p = await plan();
  for (const l of p.lines) console.log(l);
  const n = p.unset.length + Object.keys(p.set).length;
  if (!n) return console.log("nothing to do");
  if (!APPLY) return console.log(`${p.unset.length} block(s) to remove, ${Object.keys(p.set).length} field(s) to set — dry run, nothing uploaded or written`);

  const set: Record<string, unknown> = { ...p.set };
  if (set[`sections[_key=="${GRID_KEY}"].items`] === "__TILES__") {
    const refs = [];
    for (const t of p.tiles) refs.push(await image(t.abs));
    set[`sections[_key=="${GRID_KEY}"].items`] = refs.map((img) => ({ _key: key(), _type: "showcaseItem", image: img }));
    console.log(`  uploaded ${uploadedCount()} new file(s)`);
  }

  const again = await plan(); // re-reads; refuses if a draft opened or anything pinned moved
  if (again.unset.join() !== p.unset.join() || Object.keys(again.set).join() !== Object.keys(p.set).join()) throw new Error("document changed since the plan — re-run");
  const full = await client.fetch(`*[_id == $id][0]`, { id: DOC_ID });
  mkdirSync(BACKUPS, { recursive: true });
  const backup = join(BACKUPS, `editor-212-nov30-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(backup, JSON.stringify(full, null, 2));
  console.log(`  backup → ${backup}`);

  const res = await client
    .transaction()
    .patch(DOC_ID, (q) => {
      let x = q.ifRevisionId(again.rev);
      if (p.unset.length) x = x.unset(p.unset);
      if (Object.keys(set).length) x = x.set(set);
      return x;
    })
    .commit();
  console.log(`✓ committed (${p.unset.length} block(s) removed, ${Object.keys(set).length} field(s) set), transaction ${res.transactionId} at ${new Date().toISOString()}`);

  const after = await client.fetch<Section[]>(`*[_id == $id][0].sections`, { id: DOC_ID });
  const get = (k: string) => after.find((s) => s._key === k)!;
  let ok = true;
  if (PARTS.has("text"))
    for (const t of TEXT) {
      const b = (get(t.key)[t.field] as Block[]) ?? [];
      const good = b.length === 1 && b[0]._key === t.keep[0];
      ok &&= good;
      console.log(`read back ${t.label}: ${good ? "OK, 1 paragraph" : `MISMATCH (${b.length} blocks)`}`);
    }
  if (PARTS.has("colours")) {
    const h = hexOf(get(COLOUR.key));
    ok &&= h === COLOUR.to;
    console.log(`read back Versioning demo colour: ${h} ${h === COLOUR.to ? "OK" : "MISMATCH"}`);
  }
  if (PARTS.has("tiles")) {
    const items = (get(GRID_KEY).items as { image?: { asset?: { _ref?: string } } }[]) ?? [];
    const good = items.length === p.tiles.length && items.every((i) => /-1146x746-png$/.test(i.image?.asset?._ref ?? ""));
    ok &&= good;
    console.log(`read back Versioning grid: ${items.length} tiles ${good ? "OK (all 1146 × 746)" : "MISMATCH"}`);
  }
  if (!ok) process.exit(1);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
