/**
 * Galderma · Overview (Israel's sheet row 197; Israel on the Nov 30 call: "this
 * purple should not be showing. It should be full"). The AART infographic is
 * 3:4 inside a taller desktop panel, so the panel colour (#a8a9d1 lavender)
 * shows above / below it at 1024–1440. Filling the panel would cut the
 * infographic's text (it runs within ~3.5% of every edge), so instead the
 * panel takes the art's own near-white: measured edge means top #f6f7fa,
 * bottom #f0f4f9 → #f3f5f9 (Xian, Nov 30: "galderma colour"). No code change.
 * Only `sideImageBackgroundColor` of overview 607094ab741e changes; phones
 * show the art edge to edge, so nothing visible changes there. If Fas / Israel
 * later want Figma's purple plate around a real video (END DESIGN 6:102162),
 * set the colour back in Studio (Overview → side image background colour).
 *
 * Dry by default; `-- --apply` writes (backup, ifRevisionId, read-back).
 *   npx sanity exec scripts/patch-galderma-overview-panel-nov30.ts --with-user-token -- --apply
 */
import { getCliClient } from "sanity/cli";
import fs from "node:fs";
import path from "node:path";

const APPLY = process.argv.includes("--apply");
const client = getCliClient({ apiVersion: "2021-06-07" }); // raw: drafts visible
const DOC = "cs-galderma";
const KEY = "607094ab741e";
const FROM = "#a8a9d1";
const HEX = "#f3f5f9";

function colorObject(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn), d = max - min;
  let h = 0;
  if (d) h = max === rn ? ((gn - bn) / d) % 6 : max === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4;
  h = (h * 60 + 360) % 360;
  const l = (max + min) / 2;
  const sl = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const sv = max ? d / max : 0;
  return {
    _type: "color", alpha: 1, hex,
    hsl: { _type: "hslaColor", a: 1, h, s: sl, l },
    hsv: { _type: "hsvaColor", a: 1, h, s: sv, v: max },
    rgb: { _type: "rgbaColor", a: 1, r, g, b },
  };
}

async function main() {
  console.log(`patch-galderma-overview-panel-nov30 (${APPLY ? "APPLY" : "dry"}) — row 197 Galderma · Overview panel colour`);
  const draft = await client.fetch(`*[_id == $d][0]._id`, { d: `drafts.${DOC}` });
  if (draft) throw new Error(`draft open (${draft}); publish or discard it first`);
  const doc = (await client.fetch(`*[_id == $id][0]{_rev, "s": sections[_key == $k][0]{_type, sectionTitle, sideVideoFill, "hex": sideImageBackgroundColor.hex, "img": sideImage.asset._ref}}`, { id: DOC, k: KEY })) as {
    _rev: string; s?: { _type: string; sectionTitle?: string; sideVideoFill?: boolean; hex?: string; img?: string };
  };
  if (!doc?.s || doc.s._type !== "overviewSection") throw new Error("Overview 607094ab741e not found");
  console.log(`  ${DOC} rev ${doc._rev} · "${doc.s.sectionTitle}" · art ${doc.s.img} · sideVideoFill ${doc.s.sideVideoFill}`);
  if (doc.s.hex?.toLowerCase() === HEX) return console.log("  already " + HEX + " — nothing to do");
  if (doc.s.hex?.toLowerCase() !== FROM) throw new Error(`panel colour is ${doc.s.hex}, expected ${FROM} (changed in Studio?)`);
  console.log(`  CHANGE  side image background colour ${FROM} (lavender) → ${HEX} (the art's own near-white)`);
  console.log("  effect  1024–1440: the space above / below the infographic blends into the art (no purple); phones unchanged (art edge to edge); Snapback untouched");
  if (!APPLY) return console.log("dry run — nothing written");

  const full = await client.fetch(`*[_id == $id][0]`, { id: DOC });
  const dir = path.resolve(__dirname, "../../exports/sanity-backups");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `galderma-overview-panel-nov30-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  fs.writeFileSync(file, JSON.stringify(full, null, 2));
  console.log(`backup → ${file}`);
  const res = await client.patch(DOC).ifRevisionId(doc._rev).set({ [`sections[_key=="${KEY}"].sideImageBackgroundColor`]: colorObject(HEX) }).commit();
  console.log(`✓ committed, rev ${res._rev}`);
  const after = await client.fetch(`*[_id == $id][0].sections[_key == $k][0].sideImageBackgroundColor.hex`, { id: DOC, k: KEY });
  console.log(`read back: ${after} ${after === HEX ? "OK" : "MISMATCH"}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
