/**
 * Site Settings → Analytics → "Analytics report" = the faslebbie.com Data Studio
 * embed URL (Xian, Nov 30: "apply analytics url"; report "faslebbie.com Analytics"
 * built from GA4 property Fas Lebbie › faslebbie.com, shared with Fas).
 *
 * Dry by default; `-- --apply` writes. Backs up siteSettings (+ draft if any),
 * writes with ifRevisionID, reads back. A re-run prints "already set".
 *
 *   npx sanity exec scripts/patch-analytics-report-url-nov30.ts --with-user-token -- --dry
 *   npx sanity exec scripts/patch-analytics-report-url-nov30.ts --with-user-token -- --apply
 */
import { getCliClient } from "sanity/cli";
import fs from "node:fs";
import path from "node:path";

const URL =
  "https://datastudio.google.com/embed/reporting/a0965a8a-7335-4aec-99da-eb002239bc87/page/kIV1C";
const APPLY = process.argv.includes("--apply");
const client = getCliClient({ apiVersion: "2025-01-01" });

async function main() {
  const ids = ["siteSettings", "drafts.siteSettings"];
  const docs = (await client.fetch(`*[_id in $ids]{_id, _rev, analyticsReportUrl}`, { ids })) as {
    _id: string;
    _rev: string;
    analyticsReportUrl?: string;
  }[];
  if (!docs.find((d) => d._id === "siteSettings")) throw new Error("siteSettings not found");
  console.log(`patch-analytics-report-url-nov30 (${APPLY ? "APPLY" : "dry"})`);
  const todo = docs.filter((d) => d.analyticsReportUrl !== URL);
  for (const d of docs)
    console.log(`  ${d._id} (rev ${d._rev}): ${d.analyticsReportUrl ?? "(empty)"} → ${URL}${d.analyticsReportUrl === URL ? "  already set" : ""}`);
  if (!todo.length) return console.log("nothing to do");
  if (!APPLY) return console.log(`${todo.length} document(s) to patch — dry run, nothing written`);

  const full = await client.fetch(`*[_id in $ids]`, { ids });
  const dir = path.resolve(__dirname, "../../exports/sanity-backups");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `analytics-report-url-nov30-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  fs.writeFileSync(file, JSON.stringify(full, null, 2));
  console.log(`backup → ${file}`);

  const tx = client.transaction();
  for (const d of todo) tx.patch(d._id, (p) => p.ifRevisionId(d._rev).set({ analyticsReportUrl: URL }));
  const res = await tx.commit();
  console.log(`✓ transaction ${res.transactionId}`);

  const after = (await client.fetch(`*[_id in $ids]{_id, analyticsReportUrl}`, { ids })) as {
    _id: string;
    analyticsReportUrl?: string;
  }[];
  for (const d of after) console.log(`read-back ${d._id}: ${d.analyticsReportUrl === URL ? "OK" : "MISMATCH " + d.analyticsReportUrl}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
