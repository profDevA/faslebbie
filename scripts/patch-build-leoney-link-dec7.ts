/**
 * Build popup: Leoney links to its live site (Fas's Dec 6 QA recording p1
 * 3:00–3:15, X6 in docs/meetings/2026-12-06-fas-qa-actions.md: "make sure
 * this is clickable… it can take them to leoneysupply.com"; Xian, Dec 7: the
 * name is Leoney, the site is leoneysupply.com).
 *
 * Field (Studio → Build Page → Projects → Leoney → Modal tab): `liveUrl`
 * ("Live site link"). Set = the popup's last block "Live site" with a red link
 * opening the site in a new tab; `liveLabel` ("Live site link text") stays
 * empty = the address without https:// ("leoneysupply.com"). Every other
 * project stays empty = no block.
 *
 * The project is addressed by `id == "leoney"` (its _key is read and checked
 * to be the only match). An existing different `liveUrl` is refused (Studio
 * edit since); the same value = "already set". Patches the published
 * buildPage and drafts.buildPage if one exists. Dry by default; `-- --apply`
 * re-reads right before writing (refuses if anything moved), backs the Leoney
 * item up to ../exports/sanity-backups/, patches under ifRevisionId and reads
 * back. Undo: Studio → Leoney → Modal tab → clear "Live site link".
 *
 *   npx sanity exec scripts/patch-build-leoney-link-dec7.ts --with-user-token [-- --apply]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { APPLY, BACKUPS, client as cliClient } from "./lib/structure-nov11";

const client = cliClient.withConfig({ perspective: "raw" });

const BUILD = "buildPage";
const ids = [BUILD, `drafts.${BUILD}`];
const PROJECT_ID = "leoney";
const URL = "https://leoneysupply.com";

type Project = { _key: string; id?: string; title?: string; liveUrl?: string | null; liveLabel?: string | null } & Record<
  string,
  unknown
>;
type Doc = { _id: string; _rev: string; projects?: Project[] | null };
type Change = { doc: Doc; path: string; item: Project };

async function plan(log: boolean): Promise<Change[]> {
  const say = (s: string) => log && console.log(s);
  const docs = await client.fetch<Doc[]>(`*[_id in $ids]{ _id, _rev, projects }`, { ids });
  if (!docs.some((d) => d._id === BUILD)) throw new Error(`${BUILD} not found`);
  if (!docs.some((d) => d._id !== BUILD)) say(`  drafts.${BUILD}: none`);

  const changes: Change[] = [];
  for (const doc of docs.sort((a, b) => a._id.length - b._id.length)) {
    const projects = doc.projects ?? [];
    say(`\n  ${doc._id} (rev ${doc._rev}) — ${projects.length} projects`);
    const matches = projects.filter((p) => p.id === PROJECT_ID);
    if (matches.length !== 1) throw new Error(`refusing: ${doc._id} has ${matches.length} projects with id "${PROJECT_ID}"`);
    const p = matches[0];
    const now = p.liveUrl?.trim() || "";
    if (now && now !== URL) throw new Error(`refusing: ${PROJECT_ID} liveUrl is already "${now}" (Studio edit?)`);

    for (const q of projects) {
      const mark = q === p ? "→" : " ";
      say(`   ${mark} ${(q.id ?? "?").padEnd(16)} _key ${q._key}  liveUrl ${q.liveUrl ?? "(empty)"}  liveLabel ${q.liveLabel ?? "(empty)"}`);
    }
    if (now === URL) say(`    ${PROJECT_ID}: already set — nothing to do`);
    else {
      say(`    ${PROJECT_ID}: liveUrl (empty) → ${URL}  (link text: empty = "leoneysupply.com")`);
      changes.push({ doc, path: `projects[_key=="${p._key}"].liveUrl`, item: p });
    }
  }
  return changes;
}

async function main() {
  console.log(`patch-build-leoney-link-dec7 (${APPLY ? "APPLY" : "dry"})`);
  const first = await plan(true);
  console.log(`\n${first.length} field(s) to set in ${first.length} document(s)`);
  if (!first.length) return console.log("nothing to do");
  for (const c of first) console.log(`  ${c.doc._id}: ${c.path} = ${JSON.stringify(URL)}`);
  if (!APPLY) return console.log(`\ndry run — nothing written (re-run with -- --apply)`);

  // Re-read right before writing; refuse if anything moved since the plan above.
  const changes = await plan(false);
  const sig = (cs: Change[]) => JSON.stringify(cs.map((c) => [c.doc._id, c.doc._rev, c.path]));
  if (sig(changes) !== sig(first)) throw new Error("refusing: the documents changed while planning — run again");

  mkdirSync(BACKUPS, { recursive: true });
  const file = join(BACKUPS, `build-leoney-link-dec7-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(file, JSON.stringify(changes.map((c) => ({ _id: c.doc._id, _rev: c.doc._rev, before: c.item })), null, 1));
  console.log(`\nbackup → ${file}`);

  for (const c of changes) {
    const res = await client.patch(c.doc._id).ifRevisionId(c.doc._rev).set({ [c.path]: URL }).commit();
    console.log(`✓ ${c.doc._id} (rev ${c.doc._rev} → ${res._rev}): liveUrl set`);
  }

  console.log(`\nread back:`);
  const after = await plan(true);
  if (after.length) throw new Error("read-back: liveUrl still not set");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
