/**
 * Design Again Podcast: hide the page again (Dec 4 team call, Fas: "Chang,
 * hide it" — Israel redesigns the podcast first). Sets showPage → false on the
 * published document and on a draft if one exists (so publishing an old
 * draft can't turn it back on). Sample media stays. ifRevisionId, read-back.
 *
 *   npx sanity exec scripts/patch-podcast-hide-dec4.ts --with-user-token
 *   npx sanity exec scripts/patch-podcast-hide-dec4.ts --with-user-token -- --apply
 */
import { getCliClient } from "sanity/cli";

const APPLY = process.argv.includes("--apply");
const client = getCliClient({ apiVersion: "2021-06-07" });

async function main() {
  const docs = await client.fetch<{ _id: string; _rev: string; showPage?: boolean }[]>(
    `*[_id in ["podcastPage", "drafts.podcastPage"]]{_id,_rev,showPage}`,
  );
  if (!docs.length) throw new Error("podcastPage not found");
  console.log(`patch-podcast-hide-dec4 (${APPLY ? "APPLY" : "dry"})`);
  docs.forEach((d) => console.log(`  ${d._id} rev ${d._rev}: showPage ${d.showPage} → false`));
  if (!APPLY) {
    console.log("dry run, nothing written");
    return;
  }
  for (const d of docs) {
    const res = await client.patch(d._id).ifRevisionId(d._rev).set({ showPage: false }).commit();
    console.log(`✓ ${d._id} rev ${res._rev}`);
  }
  const back = await client.fetch<{ _id: string; showPage?: boolean }[]>(
    `*[_id in ["podcastPage", "drafts.podcastPage"]]{_id,showPage}`,
  );
  console.log(`read-back: ${back.every((b) => b.showPage === false) ? "OK" : "MISMATCH"}`, back);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
