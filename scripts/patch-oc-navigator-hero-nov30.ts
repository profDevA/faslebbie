/**
 * Israel's close-out tracker row 93, OC Resource Navigator · Hero (Nov 30 call,
 * docs/meetings/2026-11-30-actions.md item 5): "You provide full artwork with
 * darker bottom… This is the mobile that you should use." Name stays "OC
 * Resource Navigator" (Israel: "I'm just telling you about the image").
 *
 * Two changes on hero `89f1516b2f6d` of `cs-oc-digital-resource-navigator`:
 *  1. Hero image (mobile) ← END DESIGN (fr2xqA4MUG62WcbVFQ0xG9) `122:14495`
 *     "DA_MV_Hero.Jpg" 393 × 720 @3x = 1179 × 2160 (the phone page hero
 *     `122:14644` is the same art + its title text, which the site draws).
 *     Was `253d9102…-1179x2160` (Nov 27, `6:41633`), whose light bottom kept
 *     the site wash on (white-text contrast ~1.8:1). New bottom ~13.9:1.
 *  2. "Images already include the dark gradient" (`imageHasGradient`) ON →
 *     the site's black wash goes off at EVERY width (CaseStudyView `siteWash`):
 *     phone (new art) and 768+ (desktop art, unchanged: = END DESIGN `122:12750`
 *     art, its own brown bottom; caption zone ~11.5:1 white contrast at 1440).
 * Desktop image is NOT changed: `08d6755e…-4350x2695` = Figma art (END DESIGN
 * `122:12750` differs only by the 1450 → 1440 frame clip and has a lorem
 * caption baked in, so it is not exported).
 * Phone layout stays: 1179 × 2160 = phone export → shown whole (no top crop for
 * this slug, src/lib/mobileHeroLayout.ts), desktop art from 768.
 * Work card / OG use `cardThumbnail` (fa08d8b8…), not the hero — unchanged.
 *
 * Refuses if a draft is open, the hero's current assets aren't the pinned
 * ones, the mobile image has a crop / hotspot, or the file isn't the expected
 * 1179 × 2160 PNG. Dry by default (reads only, no upload).
 * `-- --apply`: re-reads, uploads (sha1 reuse, retries a dropped connection),
 * backs up the document to ../exports/sanity-backups/, writes with
 * ifRevisionID, reads back. Undo: restore from the backup (old asset ids
 * printed below) or Studio → Hero → Hero image (mobile) + switch the flag off.
 *
 *   npx sanity exec scripts/patch-oc-navigator-hero-nov30.ts --with-user-token -- --dry
 *   npx sanity exec scripts/patch-oc-navigator-hero-nov30.ts --with-user-token -- --apply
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
const HERO_KEY = "89f1516b2f6d";
const CUR_DESKTOP = "image-08d6755e5423fa0aa435e8be7d68bb112d16d197-4350x2695-png"; // kept
const CUR_MOBILE = "image-253d9102be8531ed0831b67bc181251bf9fc9d00-1179x2160-png"; // replaced
const DIR = join(process.cwd(), "..", "exports", "oc-navigator-hero-2026-11-30");
const FILE = "oc-digital-resource-navigator-mobile.png"; // Figma 122:14495 @3x, opaque RGB
const SIZE: [number, number] = [1179, 2160];

type ImageField = { _type?: string; asset?: { _ref?: string }; crop?: unknown; hotspot?: unknown } & Record<string, unknown>;
type Section = { _key: string; _type: string; image?: ImageField | null; imageMobile?: ImageField | null; imageHasGradient?: boolean | null; headingOverride?: string; caption?: string } & Record<string, unknown>;
type Doc = { _id: string; _rev: string; slug?: string; sections?: Section[] | null };

const TRANSIENT = /ECONNRESET|ETIMEDOUT|EPIPE|ECONNABORTED|EAI_AGAIN|socket hang up|HTTP 408|Request Timeout/i;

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

async function check() {
  const docs = await client.fetch<Doc[]>(`*[_id in $ids]{ _id, _rev, "slug": slug.current, sections }`, { ids: [DOC_ID, `drafts.${DOC_ID}`] });
  const doc = docs.find((d) => d._id === DOC_ID);
  const draft = docs.find((d) => d._id === `drafts.${DOC_ID}`);
  if (!doc) throw new Error(`${DOC_ID} not found`);
  if (doc.slug !== SLUG) throw new Error(`${DOC_ID} has slug ${doc.slug}, expected ${SLUG}`);
  if (draft) throw new Error(`draft drafts.${DOC_ID} is open (rev ${draft._rev}) — publish or discard it in Studio first`);
  const heroes = (doc.sections ?? []).filter((s) => s._key === HERO_KEY);
  if (heroes.length !== 1 || heroes[0]._type !== "heroSection") throw new Error(`expected one heroSection with _key ${HERO_KEY}, found ${heroes.length}`);
  const hero = heroes[0];
  const desk = hero.image?.asset?._ref ?? null;
  const mob = hero.imageMobile?.asset?._ref ?? null;
  if (desk !== CUR_DESKTOP) throw new Error(`desktop image is ${desk}, expected ${CUR_DESKTOP} (Studio upload since Nov 27?)`);
  return { doc, hero, desk, mob };
}

async function main() {
  console.log(`patch-oc-navigator-hero-nov30 (${APPLY ? "APPLY" : "dry"}) — row 93 OC Resource Navigator · Hero`);
  const f = readFile();
  const existing = await client.fetch<string | null>(`*[_type == "sanity.imageAsset" && sha1hash == $s][0]._id`, { s: f.sha1 });
  const { doc, hero, desk, mob } = await check();
  console.log(`  ${doc._id} rev ${doc._rev} · heroSection ${HERO_KEY} · "${hero.headingOverride}" · "${hero.caption}"`);
  console.log(`  desktop  (Hero image)        keep ${desk}`);

  const steps: { path: string; label: string; before: unknown; after: unknown }[] = [];
  const newRef = existing ?? `(new upload: ${FILE}, ${(f.bytes / 1e6).toFixed(1)} MB, sha1 ${f.sha1.slice(0, 12)}…)`;
  if (existing && mob === existing) console.log(`  mobile   (Hero image (mobile)) already set (${mob})`);
  else {
    if (mob !== CUR_MOBILE) throw new Error(`mobile image is ${mob}, expected ${CUR_MOBILE} (Studio upload since Nov 27?)`);
    if (hero.imageMobile?.crop || hero.imageMobile?.hotspot) throw new Error("mobile image has a crop / hotspot set in Studio — check before replacing");
    steps.push({ path: `sections[_key=="${HERO_KEY}"].imageMobile`, label: "Hero → Hero image (mobile)", before: mob, after: newRef });
  }
  if (hero.imageHasGradient === true) console.log("  flag     already on");
  else steps.push({ path: `sections[_key=="${HERO_KEY}"].imageHasGradient`, label: "Hero → Images already include the dark gradient", before: hero.imageHasGradient ?? "(unset)", after: true });

  for (const s of steps) console.log(`  CHANGE   ${s.label}\n             ${String(s.before)}\n           → ${String(s.after)}`);
  console.log("  effect   phone: new darker-bottom art, no site wash (title / tagline white on the art) · 768+: desktop art unchanged, no site wash (brown bottom of the art)");
  if (!steps.length) return console.log("nothing to do");
  if (!APPLY) return console.log(`${steps.length} change(s) — dry run, nothing uploaded or written`);

  // apply: upload, re-check, back up, write, read back
  let assetId = existing;
  if (steps.some((s) => s.path.endsWith("imageMobile")) && !assetId) {
    for (let i = 1; ; i++) {
      try {
        const a = await client.assets.upload("image", createReadStream(f.abs), { filename: FILE });
        assetId = a._id;
        console.log(`  ↑ ${FILE} (${(f.bytes / 1e6).toFixed(1)} MB) → ${assetId}`);
        break;
      } catch (err) {
        const msg = err instanceof Error ? `${(err as NodeJS.ErrnoException).code ?? ""} ${err.message}` : String(err);
        if (i >= 6 || !TRANSIENT.test(msg)) throw err;
        console.log(`  ↻ upload: ${msg.trim().slice(0, 120)} — retry ${i}/5`);
        await new Promise((r) => setTimeout(r, 3000 * i));
      }
    }
  } else if (assetId) console.log(`  = ${FILE} → ${assetId} (already in Sanity, no upload)`);

  const again = await check(); // refuses if a draft opened or the desktop moved meanwhile
  if (again.mob !== mob || (again.hero.imageHasGradient ?? null) !== (hero.imageHasGradient ?? null))
    throw new Error(`hero changed since the plan (mobile ${again.mob}, flag ${again.hero.imageHasGradient}) — re-run`);
  const full = await client.fetch(`*[_id == $id][0]`, { id: DOC_ID });
  mkdirSync(BACKUPS, { recursive: true });
  const backup = join(BACKUPS, `oc-navigator-hero-nov30-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(backup, JSON.stringify(full, null, 2));
  console.log(`  backup → ${backup}`);

  const set: Record<string, unknown> = {};
  for (const s of steps) {
    if (s.path.endsWith("imageMobile")) set[s.path] = { _type: "image", asset: { _type: "reference", _ref: assetId } };
    else set[s.path] = true;
  }
  const res = await client.transaction().patch(DOC_ID, (p) => p.ifRevisionId(again.doc._rev).set(set)).commit();
  console.log(`✓ committed ${steps.length} field(s), transaction ${res.transactionId} at ${new Date().toISOString()}`);

  const after = await client.fetch<Section | null>(`*[_id == $id][0].sections[_key == $k][0]`, { id: DOC_ID, k: HERO_KEY });
  const okMob = after?.imageMobile?.asset?._ref === assetId;
  const okFlag = after?.imageHasGradient === true;
  const okDesk = after?.image?.asset?._ref === CUR_DESKTOP;
  console.log(`read back: mobile ${okMob ? "OK" : "MISMATCH"} (${after?.imageMobile?.asset?._ref}) · gradient flag ${okFlag ? "OK" : "MISMATCH"} · desktop unchanged ${okDesk ? "OK" : "MISMATCH"}`);
  if (!okMob || !okFlag || !okDesk) process.exit(1);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
