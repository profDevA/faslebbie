/**
 * Project Highlights → 2 × 3 grid on three studies (Israel's sheet rows 98 /
 * 112 / 163; Israel on the Nov 30 call, all green: "we need to update the
 * project highlights for that section", "We need to build the grid… It should
 * be the grid", "I've already unblocked it, memory tubes highlights").
 * Figma "END DESIGN +DEV 2027" (fr2xqA4MUG62WcbVFQ0xG9), read Nov 30:
 *
 *  98  OC Resource Navigator `f5381eb75af2` (composite board 94bbab54…3501x1968)
 *      → grid from `122:13753`: tiles 398 × 266, 18 gap, BLACK mats baked into
 *      the tile art, peach band unchanged.
 *  112 The AR Handbook `a4e2a4f7e078` (single rotating card, 5 old stills with
 *      captions) → grid from `6:51634`: tiles 397 × 267, sage #BACCBD mats baked
 *      in, no captions under the tiles (the text is in the art). Supersedes
 *      `patch-audit-nov27-b.ts` group A (it kept the old single-card stills and
 *      added no tile art) — never run that group.
 *  163 Memory Tubes `6848493b947b` (single card cycling 8 old D&T slide
 *      versions) → grid from `32:13853`: tiles 380 × 265, BLACK mats baked in.
 *
 * Every tile is a Figma export @2x in ../exports/highlights-grids-2026-11-30/
 * (mat included, like Census / FDX). Each cell = `frames[0]` (the grid shows
 * frames[0] when a cell has no video). Video tiles (Sakib): OC Navigator tile
 * 5 (Angels player), AR tiles 4 + 6 (Object Detection, RealWear Demo), Memory
 * Tubes tile 5 ("HOW ARE YOU") get the Figma still now; Sakib uploads his
 * motion into that item's "Highlight Reel / Animation Asset" (`videoFile`) in
 * Studio, and it replaces the still (the still is then ignored).
 *
 * Per section: layout → grid, cells → the 6 tiles (Figma order: row 1 left →
 * right, then row 2), Grid cell matte = the tiles' mat colour (fills the
 * rounded corners), Grid gap 18 (every other grid study). Heading, band
 * colours and the old composite / single-card fields are left as they are
 * (hidden for a grid; the backup holds the old cells).
 *
 * Safety: sections by `_key`; the current layout and its content (composite
 * asset / cell keys) are pinned, else the run refuses; a section already on
 * these 6 tiles is "already set". Refuses if a draft is open. Dry by default
 * (no uploads; reports which files are already in Sanity by sha1). `--apply`:
 * uploads (sha1 reuse + retries), full-document backup to
 * ../exports/sanity-backups/, one transaction with `ifRevisionID` per
 * document, read-back.
 *
 *   npx sanity exec scripts/patch-highlights-grids-nov30.ts --with-user-token -- --dry
 *   npx sanity exec scripts/patch-highlights-grids-nov30.ts --with-user-token -- --dry --only=98
 *   npx sanity exec scripts/patch-highlights-grids-nov30.ts --with-user-token -- --apply --only=98,112,163
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { APPLY, BACKUPS, client as cliClient, image, key, uploadedCount, type ImageRef } from "./lib/structure-nov11";
import { sanityColor } from "../src/lib/sanityAppearanceDefaults";

const client = cliClient.withConfig({ perspective: "raw" });
const EXPORTS = join(process.cwd(), "..", "exports", "highlights-grids-2026-11-30");
const ONLY = new Set(
  (process.argv.find((a) => a.startsWith("--only="))?.slice("--only=".length) ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
);

type Tile = { file: string; node: string; label: string; video?: string };
type Target = {
  row: string;
  study: string;
  docId: string;
  slug: string;
  sectionKey: string;
  figma: string;
  matte: string;
  /** What the section must look like now (else refuse). */
  expect: { layout: string; compositeRef?: string; cellKeys?: string[] };
  tiles: Tile[];
};

const TARGETS: Target[] = [
  {
    row: "98",
    study: "OC Resource Navigator",
    docId: "cs-oc-digital-resource-navigator",
    slug: "oc-digital-resource-navigator",
    sectionKey: "f5381eb75af2",
    figma: "122:13753",
    matte: "#000000",
    expect: { layout: "composite", compositeRef: "image-94bbab544d66ac96bf29f2be39f7ec40d9723661-3501x1968-png" },
    tiles: [
      { file: "oc-nav-1-caregiver-resource-guide.png", node: "122:13757", label: "Caregiver Resource Guide" },
      { file: "oc-nav-2-smile-cam.png", node: "122:13936", label: "SMILE CAM (Angels stadium board)" },
      { file: "oc-nav-3-serious-mental-health.png", node: "122:13846", label: "Resource for Serious Mental Health Conditions" },
      { file: "oc-nav-4-strengthening-families.png", node: "122:14119", label: "Resources for Strengthening Families and Children" },
      { file: "oc-nav-5-angels-player-video.png", node: "122:14025", label: "Angels player (portrait)", video: "Sakib's motion (Israel: \"Sakib will be worried about this one\")" },
      { file: "oc-nav-6-housing-spanish-speakers.png", node: "122:14209", label: "Housing Resources for Spanish Speakers" },
    ],
  },
  {
    row: "112",
    study: "The AR Handbook",
    docId: "cs-remote-assistant-object-detection",
    slug: "the-ar-handbook",
    sectionKey: "a4e2a4f7e078",
    figma: "6:51634",
    matte: "#BACCBD",
    expect: { layout: "single", cellKeys: ["539d0b763689", "f95f7188a50e", "135164b5ae2f", "33be2160b65a", "815cbd936810"] },
    tiles: [
      { file: "ar-1-disrupt-service-parts.png", node: "6:51825", label: "Disrupt the $2bn service part catalogue Industry (welder)" },
      { file: "ar-2-correct-work-item-placement.png", node: "6:51925", label: "Correct Work Item Placement" },
      { file: "ar-3-delivery-item-identification.png", node: "6:51639", label: "Delivery Item Identification" },
      { file: "ar-4-object-detection-video.png", node: "6:51734", label: "Object Detection in View App", video: "Sakib's video (Figma green box)" },
      { file: "ar-5-disrupt-catalogue.png", node: "6:52020", label: "Disrupt the $2bn service part catalogue Industry (catalogue book)" },
      { file: "ar-6-realwear-demo-video.png", node: "6:52112", label: "RealWear Demo / Vuforia View app", video: "Sakib's video (Figma green box)" },
    ],
  },
  {
    row: "163",
    study: "Memory Tubes",
    docId: "cs-memory-tubes",
    slug: "memory-tubes",
    sectionKey: "6848493b947b",
    figma: "32:13853",
    matte: "#000000",
    expect: { layout: "single", cellKeys: ["1b277e7fcce6"] },
    tiles: [
      { file: "mt-1-it-goes-in-there.png", node: "32:13975", label: "\"It goes in there, but who can hear me?\"" },
      { file: "mt-2-portrait-railing.png", node: "32:14063", label: "Visitors at the railing (portrait)" },
      { file: "mt-3-plaza.png", node: "32:13876", label: "Plaza / monument" },
      { file: "mt-4-portrait-bench.png", node: "32:13972", label: "Bench + tube (portrait)" },
      { file: "mt-5-how-are-you-video.png", node: "32:14067", label: "\"HOW ARE YOU\"", video: "Sakib's video" },
      { file: "mt-6-portrait-visitors.png", node: "32:14065", label: "Visitors at the tube (portrait)" },
    ],
  },
];

type Cell = { _key: string; _type?: string; frames?: { asset?: { _ref?: string } }[]; videoFile?: unknown; videoUrl?: string; caption?: string };
type HSection = {
  _key: string;
  _type: string;
  layout?: string;
  sectionTitle?: string;
  compositeImage?: { asset?: { _ref?: string } };
  cells?: Cell[];
  gridCellMatteColor?: { hex?: string };
  gridGap?: number;
};
type Doc = { _id: string; _rev: string; sections: HSection[] };

const sha1 = (p: string) => createHash("sha1").update(readFileSync(p)).digest("hex");
const pngSize = (p: string) => {
  const b = readFileSync(p);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), kb: Math.round(b.length / 1024) };
};

async function main() {
  const targets = TARGETS.filter((t) => ONLY.size === 0 || ONLY.has(t.row));
  if (ONLY.size && targets.length !== ONLY.size) throw new Error(`--only: unknown row(s) in ${[...ONLY].join(",")} (98, 112, 163)`);
  console.log(`patch-highlights-grids-nov30 (${APPLY ? "APPLY" : "dry"}) — rows ${targets.map((t) => t.row).join(", ")}`);

  const ids = targets.map((t) => t.docId);
  const drafts = await client.fetch<string[]>(`*[_id in $d]._id`, { d: ids.map((i) => `drafts.${i}`) });
  if (drafts.length) throw new Error(`draft(s) open — publish or discard in Studio first: ${drafts.join(", ")}`);

  const docs = await client.fetch<Doc[]>(`*[_id in $ids]{_id, _rev, sections}`, { ids });
  const plan: { t: Target; doc: Doc; idx: number }[] = [];

  for (const t of targets) {
    const doc = docs.find((d) => d._id === t.docId);
    if (!doc) throw new Error(`${t.docId} not found`);
    const idx = doc.sections.findIndex((s) => s._key === t.sectionKey);
    if (idx < 0) throw new Error(`${t.study}: section ${t.sectionKey} not found`);
    const s = doc.sections[idx];
    if (s._type !== "highlightReel") throw new Error(`${t.study}: ${t.sectionKey} is ${s._type}, not highlightReel`);

    console.log(`\n— Row ${t.row} · ${t.study} · "${s.sectionTitle}" [${idx}] ${t.sectionKey} (doc rev ${doc._rev})`);
    console.log(`  Figma ${t.figma} · live https://faslebbie.com/work/${t.slug}`);

    // Files + sha1 status.
    const tileRows: string[] = [];
    let newCount = 0;
    let bytes = 0;
    const shaById = new Map<string, string>();
    for (const [i, tile] of t.tiles.entries()) {
      const p = join(EXPORTS, tile.file);
      if (!existsSync(p)) throw new Error(`missing export ${p}`);
      const { w, h, kb } = pngSize(p);
      const hash = sha1(p);
      shaById.set(tile.file, hash);
      const existing = await client.fetch<string | null>(`*[_type == "sanity.imageAsset" && sha1hash == $h][0]._id`, { h: hash });
      if (!existing) {
        newCount++;
        bytes += kb;
      }
      tileRows.push(
        `   ${i + 1}  ${tile.label.padEnd(64)} ${tile.node.padEnd(9)} ${tile.file.padEnd(44)} ${w}×${h} (${(w / h).toFixed(3)}) ${String(kb).padStart(4)} KB  ${existing ? "= already in Sanity" : "↑ upload"}${tile.video ? `   ▶ STILL until ${tile.video}` : ""}`,
      );
    }

    // Already done? (re-run)
    const doneRefs = s.layout === "grid" && (s.cells ?? []).length === 6;
    if (doneRefs) {
      const refs = (s.cells ?? []).map((c) => c.frames?.[0]?.asset?._ref ?? "");
      const allMatch = t.tiles.every((tile, i) => refs[i]?.includes(shaById.get(tile.file) ?? "-"));
      if (allMatch) {
        console.log("  already set (grid with these 6 tiles) — skip");
        continue;
      }
    }

    // Pin the current state.
    if (s.layout !== t.expect.layout) throw new Error(`${t.study}: layout is "${s.layout}", expected "${t.expect.layout}" (Studio edit since Nov 30?)`);
    if (t.expect.compositeRef && s.compositeImage?.asset?._ref !== t.expect.compositeRef)
      throw new Error(`${t.study}: composite board changed: ${s.compositeImage?.asset?._ref}`);
    if (t.expect.cellKeys) {
      const keys = (s.cells ?? []).map((c) => c._key);
      if (keys.join(",") !== t.expect.cellKeys.join(",")) throw new Error(`${t.study}: cells changed: ${keys.join(",")}`);
    }

    const before =
      s.layout === "composite"
        ? `composite board ${s.compositeImage?.asset?._ref?.slice(6, 14)}…${s.compositeImage?.asset?._ref?.split("-").slice(-2).join("-")}`
        : `single card, ${(s.cells ?? []).length} item(s) / ${(s.cells ?? []).reduce((n, c) => n + (c.frames?.length ?? 0), 0)} frame(s): ${(s.cells ?? [])
            .map((c) => c.caption || "(no caption)")
            .join(" · ")}`;
    console.log(`  now:   ${before}`);
    console.log(`  after: grid, 6 cells (frames[0] = tile art, no captions), Grid cell matte ${t.matte}, Grid gap 18; heading / band colours unchanged`);
    console.log(`  tiles (Figma order, row 1 then row 2):`);
    for (const r of tileRows) console.log(r);
    console.log(`  files: 6 (${newCount} to upload, ${bytes} KB; ${6 - newCount} already in Sanity)`);
    plan.push({ t, doc, idx });
  }

  if (!plan.length) return console.log("\nnothing to do");
  if (!APPLY) {
    console.log(`\ndry run — nothing uploaded or written. ${plan.length} section(s) to change. Re-run with -- --apply (optionally --only=98,112,163).`);
    return;
  }

  // Uploads (sha1 reuse), then re-read right before writing.
  const cellsBy = new Map<string, unknown[]>();
  for (const { t } of plan) {
    const cells: unknown[] = [];
    for (const tile of t.tiles) {
      const img: ImageRef = await image(join(EXPORTS, tile.file));
      cells.push({ _type: "highlightCell", _key: key(), frames: [{ ...img, _key: key() }] });
    }
    cellsBy.set(t.row, cells);
  }

  const fresh = await client.fetch<Doc[]>(`*[_id in $ids]{_id, _rev, sections}`, { ids: plan.map((p) => p.doc._id) });
  const draftsNow = await client.fetch<string[]>(`*[_id in $d]._id`, { d: plan.map((p) => `drafts.${p.doc._id}`) });
  if (draftsNow.length) throw new Error(`draft(s) opened during the run: ${draftsNow.join(", ")} — nothing written`);
  for (const { t, doc } of plan) {
    const f = fresh.find((d) => d._id === doc._id);
    const s = f?.sections.find((x) => x._key === t.sectionKey);
    if (!f || !s || s.layout !== t.expect.layout) throw new Error(`${t.study}: changed during the run — nothing written`);
  }

  mkdirSync(BACKUPS, { recursive: true });
  const backupFile = join(BACKUPS, `highlights-grids-nov30-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(backupFile, JSON.stringify(await client.fetch(`*[_id in $ids]`, { ids: plan.map((p) => p.doc._id) }), null, 2));
  console.log(`\nbackup → ${backupFile}`);

  const tx = client.transaction();
  for (const { t, doc } of plan) {
    const f = fresh.find((d) => d._id === doc._id)!;
    const base = `sections[_key=="${t.sectionKey}"]`;
    tx.patch(doc._id, (p) =>
      p.ifRevisionId(f._rev).set({
        [`${base}.layout`]: "grid",
        [`${base}.cells`]: cellsBy.get(t.row),
        [`${base}.gridCellMatteColor`]: sanityColor(t.matte),
        [`${base}.gridGap`]: 18,
      }),
    );
  }
  const res = await tx.commit();
  console.log(`✓ committed ${plan.length} section(s), transaction ${(res as { transactionId?: string }).transactionId ?? ""} at ${new Date().toISOString()} (${uploadedCount()} new upload(s))`);

  const after = await client.fetch<Doc[]>(`*[_id in $ids]{_id, _rev, sections}`, { ids: plan.map((p) => p.doc._id) });
  for (const { t, doc } of plan) {
    const s = after.find((d) => d._id === doc._id)?.sections.find((x) => x._key === t.sectionKey);
    const refs = (s?.cells ?? []).map((c) => c.frames?.[0]?.asset?._ref ?? "");
    const ok = s?.layout === "grid" && refs.length === 6 && refs.every(Boolean) && s?.gridCellMatteColor?.hex === t.matte && s?.gridGap === 18;
    console.log(`read-back row ${t.row} ${t.study}: ${ok ? "OK" : "MISMATCH"} — layout ${s?.layout}, ${refs.length} cells, matte ${s?.gridCellMatteColor?.hex}, gap ${s?.gridGap}`);
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
