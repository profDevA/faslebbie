/**
 * Memory Tubes · Overview vs Israel's END DESIGN (fr2xqA4MUG62WcbVFQ0xG9,
 * section `32:13157`: desktop band `32:13190` in `32:13169`, phone band
 * `32:14551` in `32:14519`), Dec 1.
 *
 * Figma: text panel #e3e3db + right plate #8facaa (`32:13208`) with ONE
 * "HOW ARE YOU" video card 555 × 350, 7 px white border, radius 14, shadow
 * 0 7 10 (phone: 297 wide on a 393 × 486 plate). Its fill `image 1314`
 * (1280 × 720) is a frame of the live clip.
 *
 * Live (read Dec 1): already that. Overview `ea04b79141fd` has `sideVideo` =
 * `Union-Square-Probing.mp4` (1280 × 720, opens on "HOW ARE YOU"), "Video in a
 * white card" (`sideVideoCard`) ON (Nov 2), plate #8facaa, text panel #e3e3db.
 * The renderer shows only the video card when that switch is on, so the old
 * "stacked video + still" layout is gone at 1440 and 375 (checked with
 * agent-browser). Only leftover: the hidden still `sideImage`
 * (`04-overview-side-bottom.png`, 1440 × 871, Sep 22) that the stacked layout
 * used. Figma has no still, so it's unset. No visible change; it just stops
 * the stacked layout coming back if someone turns the white card off.
 *
 * Kept: the video asset (Sakib's), plate, text panel, switches, copy.
 * Not data: before the clip loads, the card is empty (the plate shows inside
 * the white frame); Figma's card is #171717 with the first frame. That needs a
 * code change in `OverviewVideoCard` (a #171717 fill and / or a poster), not
 * made here.
 *
 * Refuses on an open draft, a changed rev, or if any pinned value differs.
 * Dry by default (reads only). `-- --apply`: backup to ../exports/sanity-backups/,
 * ifRevisionId, read-back. Undo: restore `sideImage` from the backup.
 *
 *   npx sanity exec scripts/patch-memory-tubes-overview-dec1.ts --with-user-token -- --dry
 *   npx sanity exec scripts/patch-memory-tubes-overview-dec1.ts --with-user-token -- --apply
 */
import { getCliClient } from "sanity/cli";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const APPLY = process.argv.includes("--apply");
if (APPLY && process.argv.includes("--dry")) throw new Error("pass --dry or --apply, not both");
const client = getCliClient({ apiVersion: "2021-06-07" }); // raw: drafts visible
const BACKUPS = join(process.cwd(), "..", "exports", "sanity-backups");

const DOC = "cs-memory-tubes";
const SLUG = "memory-tubes";
const KEY = "ea04b79141fd";
const PIN = {
  still: "image-235cbf9a8204331ae878f8d736af3469513170a0-1440x871-png", // unset
  video: "file-b7ade15f135399a8a7593e71e07dd05a6cf16635-mp4", // kept (Union-Square-Probing.mp4)
  plate: "#8facaa", // = Figma 32:13208
  panel: "#e3e3db", // = Figma 32:13190
};

type S = {
  _type?: string; sectionTitle?: string; still?: string; stillCrop?: unknown; stillHotspot?: unknown;
  video?: string; card?: boolean; fill?: boolean; plate?: string; panel?: string;
};
const Q = `*[_id == $id][0]{ _rev, "slug": slug.current, "s": sections[_key == $k][0]{ _type, sectionTitle,
  "still": sideImage.asset._ref, "stillCrop": sideImage.crop, "stillHotspot": sideImage.hotspot,
  "video": sideVideo.asset._ref, "card": sideVideoCard, "fill": sideVideoFill,
  "plate": sideImageBackgroundColor.hex, "panel": appearance.backgroundColor.hex } }`;

async function read() {
  const draft = await client.fetch<string | null>(`*[_id == $d][0]._id`, { d: `drafts.${DOC}` });
  if (draft) throw new Error(`draft open (${draft}) — publish or discard it in Studio first`);
  const doc = await client.fetch<{ _rev: string; slug?: string; s?: S } | null>(Q, { id: DOC, k: KEY });
  if (!doc) throw new Error(`${DOC} not found`);
  if (doc.slug !== SLUG) throw new Error(`${DOC} slug is ${doc.slug}, expected ${SLUG}`);
  if (doc.s?._type !== "overviewSection") throw new Error(`overviewSection ${KEY} not found`);
  return doc as { _rev: string; s: S };
}

async function main() {
  console.log(`patch-memory-tubes-overview-dec1 (${APPLY ? "APPLY" : "dry"}) — Memory Tubes · Overview vs END DESIGN 32:13190 / 32:14551`);
  const doc = await read();
  const s = doc.s;
  console.log(`  ${DOC} rev ${doc._rev} · overviewSection ${KEY} "${s.sectionTitle}"`);
  const low = (v?: string) => v?.toLowerCase();
  const checks: [string, unknown, unknown][] = [
    ["side video (kept)", s.video, PIN.video],
    ["Video in a white card", s.card, true],
    ["Video fills the panel", s.fill ?? false, false],
    ["plate (side image background)", low(s.plate), PIN.plate],
    ["text panel (appearance background)", low(s.panel), PIN.panel],
  ];
  for (const [label, now, want] of checks) {
    if (now !== want) throw new Error(`${label} is ${String(now)}, expected ${String(want)} (changed in Studio?)`);
    console.log(`  keep    ${label}: ${String(now)} = Figma`);
  }
  if (!s.still) return console.log("  side image already unset — nothing to do");
  if (s.still !== PIN.still) throw new Error(`side image is ${s.still}, expected ${PIN.still} (Studio upload?)`);
  if (s.stillCrop || s.stillHotspot) throw new Error("side image has a crop / hotspot set in Studio — check before unsetting");
  console.log(`  CHANGE  sections[_key=="${KEY}"].sideImage (hidden while the white card is on)\n            ${s.still} (04-overview-side-bottom.png)\n          → (unset)`);
  console.log("  effect  none visible at any width (the card shows only the video); the stacked video + still layout can't come back if the card switch is turned off");
  if (!APPLY) return console.log("1 change — dry run, nothing written");

  const again = await read();
  if (again._rev !== doc._rev) throw new Error(`${DOC} changed since the plan (rev ${again._rev}) — re-run`);
  const full = await client.fetch(`*[_id == $id][0]`, { id: DOC });
  mkdirSync(BACKUPS, { recursive: true });
  const backup = join(BACKUPS, `memory-tubes-overview-dec1-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(backup, JSON.stringify(full, null, 2));
  console.log(`  backup → ${backup}`);
  const res = await client.patch(DOC).ifRevisionId(doc._rev).unset([`sections[_key=="${KEY}"].sideImage`]).commit();
  console.log(`✓ committed, rev ${res._rev} at ${new Date().toISOString()}`);
  const after = await client.fetch<{ s?: S }>(Q, { id: DOC, k: KEY });
  const ok = !after.s?.still && after.s?.video === PIN.video && after.s?.card === true && low(after.s?.plate) === PIN.plate;
  console.log(`read back: side image ${after.s?.still ? "STILL SET" : "unset"} · video ${after.s?.video === PIN.video ? "kept" : "CHANGED"} · card ${after.s?.card} · plate ${after.s?.plate} → ${ok ? "OK" : "MISMATCH"}`);
  if (!ok) process.exit(1);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
