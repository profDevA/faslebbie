/**
 * Design Again Podcast → "Show sponsors" OFF (Xian, Nov 30: "sponsors off").
 * Fas on the Nov 30 podcast call: "We don't have sponsors yet" — the Figma
 * placeholders (Jane Street / Jump Trading) were live since 14:43 UTC.
 * Sponsor entries stay in Studio; only the switch changes. Sets it on the
 * published document AND Fas's open draft (drafts.podcastPage, 15:50 UTC),
 * so publishing that draft later doesn't turn sponsors back on.
 *
 * Dry by default; `-- --apply` writes (backup, ifRevisionId, read-back).
 *   npx sanity exec scripts/patch-podcast-sponsors-off-nov30.ts --with-user-token -- --apply
 */
import { getCliClient } from "sanity/cli";
import fs from "node:fs";
import path from "node:path";

const APPLY = process.argv.includes("--apply");
const client = getCliClient({ apiVersion: "2021-06-07" }); // raw perspective: drafts visible
const IDS = ["podcastPage", "drafts.podcastPage"];

async function main() {
  const docs = (await client.fetch(`*[_id in $ids]{_id, _rev, showSponsors, "sponsors": count(sponsors)}`, { ids: IDS })) as {
    _id: string; _rev: string; showSponsors?: boolean; sponsors?: number;
  }[];
  console.log(`patch-podcast-sponsors-off-nov30 (${APPLY ? "APPLY" : "dry"})`);
  for (const d of docs) console.log(`  ${d._id} (rev ${d._rev}): showSponsors ${d.showSponsors} → false; sponsor entries kept: ${d.sponsors ?? 0}`);
  const todo = docs.filter((d) => d.showSponsors !== false);
  if (!todo.length) return console.log("nothing to do");
  if (!APPLY) return console.log(`${todo.length} document(s) to patch — dry run, nothing written`);

  const full = await client.fetch(`*[_id in $ids]`, { ids: IDS });
  const dir = path.resolve(__dirname, "../../exports/sanity-backups");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `podcast-sponsors-off-nov30-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  fs.writeFileSync(file, JSON.stringify(full, null, 2));
  console.log(`backup → ${file}`);

  const tx = client.transaction();
  for (const d of todo) tx.patch(d._id, (p) => p.ifRevisionId(d._rev).set({ showSponsors: false }));
  const res = await tx.commit();
  console.log(`✓ transaction ${res.transactionId}`);
  const after = (await client.fetch(`*[_id in $ids]{_id, showSponsors}`, { ids: IDS })) as { _id: string; showSponsors?: boolean }[];
  for (const d of after) console.log(`read-back ${d._id}: showSponsors ${d.showSponsors} ${d.showSponsors === false ? "OK" : "MISMATCH"}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
