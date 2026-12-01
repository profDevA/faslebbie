/**
 * Design Again Podcast → one hero image (Fas, Nov 30 podcast call 17:59–19:14:
 * "It probably should be one. It's just one image. Always.").
 *
 * The code (Dec 1) renders only `heroImage` and no longer has a `heroLogo`
 * field. This script:
 *   - uploads the one image (texture + "design. again?" wordmark, no tagline,
 *     no "Featured") to `heroImage`, replacing the texture-only image that
 *     patch-podcast-page-figma-nov30.ts uploaded;
 *   - unsets `heroLogo` (left in the data it would show as an unknown field in
 *     Studio and in `sanity documents validate`).
 * Both on the published `podcastPage` AND Fas's open draft
 * (`drafts.podcastPage`, Nov 30 15:50 UTC), so publishing the draft later
 * doesn't bring the old hero back.
 *
 * Image: Figma "Final Cleanup" 4O6ko9fovLnjtUJotdcgmx, page Media 1392:16472,
 * frame "Design Again - About the show" 1816:52283 → hero 1816:53028
 * (1355 × 581), exported at 2× (2710 × 1162): the hero render with the tagline
 * band replaced by the texture-only render (1816:53029), so the image is
 * texture + wordmark exactly as in Figma (checked pixel for pixel outside the
 * tagline band). File: exports/podcast-hero-one-image-2026-12-01/.
 *
 * Refuses a document whose hero is neither empty, nor the Nov 30 texture, nor
 * already this image (= someone uploaded another hero in Studio: check first).
 *
 * Dry by default (no upload, no write); `-- --apply` writes (backup, sha1 asset
 * reuse, ifRevisionId, read-back).
 *   npx sanity exec scripts/patch-podcast-hero-one-image-dec1.ts --with-user-token -- --dry
 *   npx sanity exec scripts/patch-podcast-hero-one-image-dec1.ts --with-user-token -- --apply
 */
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

import { BACKUPS, client } from "./lib/structure-nov11";

const APPLY = process.argv.includes("--apply");
const IDS = ["podcastPage", "drafts.podcastPage"] as const;
const EXPORTS = join(process.cwd(), "..", "exports");
const NEW_FILE = join(EXPORTS, "podcast-hero-one-image-2026-12-01", "hero-one-image-2710x1162.jpg");
/** What patch-podcast-page-figma-nov30.ts uploaded (texture only). */
const OLD_FILE = join(EXPORTS, "podcast-page-figma-2026-11-30", "hero-texture-2710x1162.jpg");

type ImageField = { _type?: string; asset?: { _ref?: string }; hotspot?: unknown; crop?: unknown } | undefined;
type PodcastDoc = { _id: string; _rev: string; _updatedAt?: string; heroImage?: ImageField; heroLogo?: ImageField };

const mb = (n: number) => `${(n / 1048576).toFixed(2)} MB`;
const sha1 = (file: string) => createHash("sha1").update(readFileSync(file)).digest("hex");

async function assetBySha1(hash: string): Promise<string | null> {
  return client.fetch<string | null>(`*[_type == "sanity.imageAsset" && sha1hash == $hash][0]._id`, { hash });
}

const TRANSIENT = /ECONNRESET|ETIMEDOUT|EPIPE|ECONNABORTED|EAI_AGAIN|socket hang up|HTTP 408|Request Timeout/i;

/** APPLY ONLY. Reuses an asset with the same sha1; retries a dropped connection. */
async function upload(file: string, hash: string): Promise<string> {
  if (!APPLY) throw new Error("internal: upload called outside --apply");
  const existing = await assetBySha1(hash);
  if (existing) {
    console.log(`  = already in Sanity: ${existing} (no upload)`);
    return existing;
  }
  for (let i = 1; ; i++) {
    try {
      const asset = await client.assets.upload("image", createReadStream(file), {
        filename: "podcast-hero-one-image-2710x1162.jpg",
      });
      console.log(`  ↑ uploaded → ${asset._id}`);
      return asset._id;
    } catch (err) {
      const msg = err instanceof Error ? `${(err as NodeJS.ErrnoException).code ?? ""} ${err.message}` : String(err);
      if (i >= 6 || !TRANSIENT.test(msg)) throw err;
      console.log(`  ↻ ${msg.trim().slice(0, 120)} — retry ${i}/5`);
      await new Promise((r) => setTimeout(r, 3000 * i));
    }
  }
}

const describe = (f: ImageField) =>
  f?.asset?._ref ? `${f.asset._ref}${f.hotspot ? " +hotspot" : ""}${f.crop ? " +crop" : ""}` : "(empty)";

async function main() {
  console.log(`patch-podcast-hero-one-image-dec1 (${APPLY ? "APPLY — production" : "dry run"})`);
  for (const f of [NEW_FILE, OLD_FILE]) if (!existsSync(f)) throw new Error(`missing file ${f}`);
  const newHash = sha1(NEW_FILE);
  const oldHash = sha1(OLD_FILE);
  const [newAsset, oldAsset] = await Promise.all([assetBySha1(newHash), assetBySha1(oldHash)]);
  console.log(`  new image  ${NEW_FILE}`);
  console.log(`             2710 × 1162 JPEG, ${mb(statSync(NEW_FILE).size)}, sha1 ${newHash.slice(0, 12)}… → ${newAsset ? `in Sanity as ${newAsset} (reuse)` : "UPLOAD on --apply"}`);
  console.log(`  Nov 30 texture asset: ${oldAsset ?? "(not found by sha1)"}`);

  const docs: PodcastDoc[] = [];
  for (const id of IDS) {
    const d = await client.getDocument<PodcastDoc>(id);
    if (d) docs.push(d);
    else console.log(`  ${id}: none`);
  }
  if (!docs.some((d) => d._id === "podcastPage")) throw new Error("refusing: no published podcastPage document");

  type Plan = { doc: PodcastDoc; setHero: boolean; unsetLogo: boolean };
  const plans: Plan[] = [];
  const blocked: string[] = [];
  for (const d of docs) {
    const cur = d.heroImage?.asset?._ref;
    const already = Boolean(cur && newAsset && cur === newAsset);
    const replaceable = !cur || cur === oldAsset;
    console.log(`\n  ${d._id} (rev ${d._rev}, updated ${d._updatedAt})`);
    console.log(`    heroImage  ${describe(d.heroImage)}`);
    console.log(`    heroLogo   ${describe(d.heroLogo)}`);
    if (!already && !replaceable) {
      blocked.push(d._id);
      console.log("    ✗ heroImage is not the Nov 30 texture (someone uploaded another hero in Studio) — refusing; check with Xian / Fas first");
      continue;
    }
    const plan: Plan = { doc: d, setHero: !already, unsetLogo: d.heroLogo !== undefined };
    console.log(`    → heroImage ${plan.setHero ? "= the one image (texture + wordmark), no hotspot / crop" : "already the one image — kept"}`);
    console.log(`    → heroLogo  ${plan.unsetLogo ? "unset" : "already absent"}`);
    if (plan.setHero || plan.unsetLogo) plans.push(plan);
  }

  if (blocked.length) throw new Error(`refusing: ${blocked.join(", ")} hold(s) a hero image this script doesn't know`);
  if (!plans.length) return console.log("\nnothing to do");
  console.log(`\n  ${plans.length} document(s) to patch${newAsset ? "" : `, 1 upload (${mb(statSync(NEW_FILE).size)})`}`);
  if (!APPLY) return console.log("dry run — nothing uploaded or written (re-run with -- --apply)");

  mkdirSync(BACKUPS, { recursive: true });
  const backup = join(BACKUPS, `podcast-hero-one-image-dec1-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(backup, JSON.stringify(docs, null, 2));
  console.log(`\nbackup → ${backup}`);

  const assetId = plans.some((p) => p.setHero) ? await upload(NEW_FILE, newHash) : newAsset!;
  const tx = client.transaction();
  for (const p of plans) {
    tx.patch(p.doc._id, (patch) => {
      let q = patch.ifRevisionId(p.doc._rev);
      if (p.setHero) q = q.set({ heroImage: { _type: "image", asset: { _type: "reference", _ref: assetId } } });
      if (p.unsetLogo) q = q.unset(["heroLogo"]);
      return q;
    });
  }
  const res = await tx.commit();
  console.log(`✓ transaction ${res.transactionId} at ${new Date().toISOString()}`);

  for (const id of plans.map((p) => p.doc._id)) {
    const after = await client.getDocument<PodcastDoc>(id);
    const ok = after?.heroImage?.asset?._ref === assetId && after?.heroLogo === undefined;
    console.log(`read-back ${id}: heroImage ${describe(after?.heroImage)}, heroLogo ${describe(after?.heroLogo)} ${ok ? "OK" : "MISMATCH"}`);
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
