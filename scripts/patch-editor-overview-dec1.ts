/**
 * Vuforia Editor · Project Overview → Figma (Dec 1). Israel, Nov 30 call
 * 25:19–28:09 (Final Cleanup on screen at 27:40: the Editor Overview panel
 * outlined red, sticky "Update on live site."): "You have not updated that yet."
 * Not in the Nov 30 action list before Dec 1.
 *
 * Figma: Final Cleanup (4O6ko9fovLnjtUJotdcgmx) XIAN page, Editor desktop
 * `194:16228`, Overview band `194:16239`, media panel `194:16257` (735 × 900) =
 * END DESIGN (fr2xqA4MUG62WcbVFQ0xG9) `8:27904` (same layers, same image).
 * Plate #c2c7ce; one white video card 555 × 350 (7 px white border outside,
 * radius 14, shadow 0 7 10, #171717 fill) holding the monitor + laptop Editor
 * still (image 1629 / 1628, source 892 × 505) and a ▶. Phone band `6:154450`
 * (END DESIGN) is 393 × 481 = the same 0.8167 shape, card 75.5 % wide.
 *
 * Live (`cs-vuforia-expert-capture`, overviewSection `6dbb20f02a1c`): side
 * image = the old laptop-and-hands photo `EC-_PO.Jpg.png` 1440 × 1800 on plate
 * #c2c7ce; no side video. Text panel #e3e3db (default) = Figma.
 *
 * Change (data only): Side feature image ← the Figma panel @2x, 1470 × 1800
 * opaque PNG (`exports/editor-overview-2026-12-01/vuforia-editor-overview-panel@2x.png`):
 * Figma's own render of `194:16257` with the card interior rebuilt from its two
 * image layers so the ▶ is left out (no PLAY on a still that doesn't play);
 * pixel-identical to Figma everywhere else (max diff 0). The renderer contains
 * the art in the column on the same #c2c7ce plate, so the band reads as Figma's
 * at every width: card ≈ 538 wide at 1440 (Figma 555), 283 at 375 (Figma 297).
 * Plate colour stays #c2c7ce (= Figma, pinned). No code change.
 *
 * Sakib's video later (not touched here): Studio → Vuforia Editor → Overview →
 * "Side feature video (looping)" (`sideVideo`) AND switch on "Video in a white
 * card" (`sideVideoCard`). Then the card plays his clip at 555 × 350 on the
 * plate and this still is hidden. Without the switch, video + still stack.
 *
 * Refuses on an open draft, a changed rev, a side video already set, a white
 * card / fill switch already on, a crop / hotspot, or a side image other than
 * the pinned one. Dry by default (reads only, no upload). `-- --apply`:
 * uploads (sha1 reuse, retries a dropped connection), re-reads, backs up the
 * doc to ../exports/sanity-backups/, writes with ifRevisionId, reads back.
 * Undo: restore from the backup, or Studio → Overview → Side feature image =
 * `image-058e74df…-1440x1800-png`.
 *
 *   npx sanity exec scripts/patch-editor-overview-dec1.ts --with-user-token -- --dry
 *   npx sanity exec scripts/patch-editor-overview-dec1.ts --with-user-token -- --apply
 */
import { getCliClient } from "sanity/cli";
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

const APPLY = process.argv.includes("--apply");
if (APPLY && process.argv.includes("--dry")) throw new Error("pass --dry or --apply, not both");
const client = getCliClient({ apiVersion: "2021-06-07" }); // raw: drafts visible
const BACKUPS = join(process.cwd(), "..", "exports", "sanity-backups");

const DOC = "cs-vuforia-expert-capture";
const SLUG = "vuforia-expert-capture";
const KEY = "6dbb20f02a1c";
const CUR_IMAGE = "image-058e74dfd35f0efcdab6ae3911afd4aebc8056a3-1440x1800-png"; // EC-_PO.Jpg.png, replaced
const PLATE = "#c2c7ce"; // = Figma 194:16257 / 8:27904, kept
const DIR = join(process.cwd(), "..", "exports", "editor-overview-2026-12-01");
const FILE = "vuforia-editor-overview-panel@2x.png";
const SIZE: [number, number] = [1470, 1800];
const TRANSIENT = /ECONNRESET|ETIMEDOUT|EPIPE|ECONNABORTED|EAI_AGAIN|socket hang up|HTTP 408|Request Timeout/i;

type S = {
  _type?: string; sectionTitle?: string; img?: string; crop?: unknown; hotspot?: unknown;
  video?: string; card?: boolean; fill?: boolean; plate?: string; panel?: string;
};
const Q = `*[_id == $id][0]{ _rev, "slug": slug.current, "s": sections[_key == $k][0]{ _type, sectionTitle,
  "img": sideImage.asset._ref, "crop": sideImage.crop, "hotspot": sideImage.hotspot,
  "video": sideVideo.asset._ref, "card": sideVideoCard, "fill": sideVideoFill,
  "plate": sideImageBackgroundColor.hex, "panel": appearance.backgroundColor.hex } }`;

function readFile() {
  const abs = join(DIR, FILE);
  if (!existsSync(abs)) throw new Error(`missing file: ${abs}`);
  const buf = readFileSync(abs);
  const isPng = buf.subarray(1, 4).toString("ascii") === "PNG";
  const w = isPng ? buf.readUInt32BE(16) : 0;
  const h = isPng ? buf.readUInt32BE(20) : 0;
  if (!isPng || w !== SIZE[0] || h !== SIZE[1]) throw new Error(`refusing: ${abs} is ${isPng ? `${w} × ${h}` : "not a PNG"}, expected ${SIZE.join(" × ")} PNG`);
  return { abs, bytes: statSync(abs).size, sha1: createHash("sha1").update(buf).digest("hex") };
}

async function read() {
  const draft = await client.fetch<string | null>(`*[_id == $d][0]._id`, { d: `drafts.${DOC}` });
  if (draft) throw new Error(`draft open (${draft}) — publish or discard it in Studio first`);
  const doc = await client.fetch<{ _rev: string; slug?: string; s?: S } | null>(Q, { id: DOC, k: KEY });
  if (!doc) throw new Error(`${DOC} not found`);
  if (doc.slug !== SLUG) throw new Error(`${DOC} slug is ${doc.slug}, expected ${SLUG}`);
  if (doc.s?._type !== "overviewSection") throw new Error(`overviewSection ${KEY} not found`);
  const s = doc.s;
  if (s.video) throw new Error(`side video is already set (${s.video}) — Sakib's upload? re-plan (the still would stack under it)`);
  if (s.card || s.fill) throw new Error(`white card (${s.card}) / fill (${s.fill}) switch is on — re-plan`);
  if (s.plate?.toLowerCase() !== PLATE) throw new Error(`plate is ${s.plate}, expected ${PLATE} (changed in Studio?)`);
  if (s.panel && s.panel.toLowerCase() !== "#e3e3db") throw new Error(`text panel is ${s.panel}, expected the #e3e3db default`);
  return doc as { _rev: string; s: S };
}

async function main() {
  console.log(`patch-editor-overview-dec1 (${APPLY ? "APPLY" : "dry"}) — Vuforia Editor · Project Overview → Final Cleanup 194:16257 (= END DESIGN 8:27904)`);
  const f = readFile();
  const existing = await client.fetch<string | null>(`*[_type == "sanity.imageAsset" && sha1hash == $s][0]._id`, { s: f.sha1 });
  const doc = await read();
  const s = doc.s;
  console.log(`  ${DOC} rev ${doc._rev} · overviewSection ${KEY} "${s.sectionTitle}"`);
  console.log(`  keep    plate (side image background) ${s.plate} = Figma · text panel ${s.panel ?? "(default #e3e3db)"} = Figma · side video (none — Sakib's) · switches off`);
  if (existing && s.img === existing) return console.log(`  side image already the Figma panel (${existing}) — nothing to do`);
  if (s.img !== CUR_IMAGE) throw new Error(`side image is ${s.img}, expected ${CUR_IMAGE} (Studio upload?)`);
  if (s.crop || s.hotspot) throw new Error("side image has a crop / hotspot set in Studio — check before replacing");
  const newRef = existing ?? `(new upload: ${FILE}, ${SIZE.join(" × ")}, ${(f.bytes / 1e6).toFixed(2)} MB, sha1 ${f.sha1.slice(0, 12)}…)`;
  console.log(`  CHANGE  sections[_key=="${KEY}"].sideImage (Studio: Overview → Side feature image)\n            ${s.img} (EC-_PO.Jpg.png, laptop + hands photo)\n          → ${newRef}`);
  console.log("  effect  1440: grey #c2c7ce plate + white card with the monitor + laptop still (≈ 538 × 340), seamless with the plate above / below · 375: same panel full width (≈ 375 × 459, card ≈ 283 wide)");
  if (!APPLY) return console.log("1 change — dry run, nothing uploaded or written");

  // apply: upload, re-check, back up, write, read back
  let assetId = existing;
  if (!assetId) {
    for (let i = 1; ; i++) {
      try {
        const a = await client.assets.upload("image", createReadStream(f.abs), { filename: FILE });
        assetId = a._id;
        console.log(`  ↑ ${FILE} (${(f.bytes / 1e6).toFixed(2)} MB) → ${assetId}`);
        break;
      } catch (err) {
        const msg = err instanceof Error ? `${(err as NodeJS.ErrnoException).code ?? ""} ${err.message}` : String(err);
        if (i >= 6 || !TRANSIENT.test(msg)) throw err;
        console.log(`  ↻ upload: ${msg.trim().slice(0, 120)} — retry ${i}/5`);
        await new Promise((r) => setTimeout(r, 3000 * i));
      }
    }
  } else console.log(`  = ${FILE} → ${assetId} (already in Sanity, no upload)`);

  const again = await read();
  if (again._rev !== doc._rev || again.s.img !== CUR_IMAGE) throw new Error(`${DOC} changed since the plan (rev ${again._rev}, image ${again.s.img}) — re-run`);
  const full = await client.fetch(`*[_id == $id][0]`, { id: DOC });
  mkdirSync(BACKUPS, { recursive: true });
  const backup = join(BACKUPS, `editor-overview-dec1-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(backup, JSON.stringify(full, null, 2));
  console.log(`  backup → ${backup}`);
  const res = await client
    .patch(DOC)
    .ifRevisionId(doc._rev)
    .set({ [`sections[_key=="${KEY}"].sideImage`]: { _type: "image", asset: { _type: "reference", _ref: assetId } } })
    .commit();
  console.log(`✓ committed, rev ${res._rev} at ${new Date().toISOString()}`);
  const after = await client.fetch<{ s?: S }>(Q, { id: DOC, k: KEY });
  const ok = after.s?.img === assetId && after.s?.plate?.toLowerCase() === PLATE && !after.s?.video;
  console.log(`read back: side image ${after.s?.img} ${after.s?.img === assetId ? "OK" : "MISMATCH"} · plate ${after.s?.plate} · video ${after.s?.video ?? "none"} → ${ok ? "OK" : "MISMATCH"}`);
  if (!ok) process.exit(1);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
