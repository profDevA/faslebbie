/**
 * Coral Health: the Project Highlights band's title becomes "Branding and
 * Early Explorations" (Fas's Dec 6 QA recording p3, segment 1:40–5:16, N14 in
 * docs/meetings/2026-12-06-fas-qa-actions.md: "this project highlights are
 * going to be branding and early exploration… clean the title up to that").
 *
 * Field (Studio → Coral Health → Project Highlights band → Section title):
 * `sectionTitle` on the `highlightReel` section `_key` b6a0dbfe695c. The site
 * shows section titles with CSS `capitalize`, so it reads "Branding And Early
 * Explorations" on the page (same as "Old Vs New").
 *
 * Patches cs-coral-health and drafts.cs-coral-health if one exists. Refuses if
 * the title is something other than "Project Highlights" (Studio edit since);
 * the new value = "already set". Dry by default; `-- --apply` re-reads right
 * before writing (refuses if anything moved), backs the section up to
 * ../exports/sanity-backups/, patches under ifRevisionId and reads back.
 * Undo: Studio → Section title → "Project Highlights".
 *
 *   npx sanity exec scripts/patch-coral-highlights-title-dec7.ts --with-user-token [-- --apply]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { APPLY, BACKUPS, client as cliClient } from "./lib/structure-nov11";

const client = cliClient.withConfig({ perspective: "raw" });

const DOC = "cs-coral-health";
const ids = [DOC, `drafts.${DOC}`];
const KEY = "b6a0dbfe695c";
const OLD = "Project Highlights";
const NEW = "Branding and Early Explorations";

type Section = { _key: string; _type: string; sectionTitle?: string | null } & Record<string, unknown>;
type Doc = { _id: string; _rev: string; sections?: Section[] | null };
type Change = { doc: Doc; path: string; item: Section };

async function plan(log: boolean): Promise<Change[]> {
  const say = (s: string) => log && console.log(s);
  const docs = await client.fetch<Doc[]>(`*[_id in $ids]{ _id, _rev, sections }`, { ids });
  if (!docs.some((d) => d._id === DOC)) throw new Error(`${DOC} not found`);
  if (!docs.some((d) => d._id !== DOC)) say(`  drafts.${DOC}: none`);

  const changes: Change[] = [];
  for (const doc of docs.sort((a, b) => a._id.length - b._id.length)) {
    const sections = doc.sections ?? [];
    const matches = sections.filter((s) => s._key === KEY);
    if (matches.length !== 1) throw new Error(`refusing: ${doc._id} has ${matches.length} sections with _key ${KEY}`);
    const s = matches[0];
    if (s._type !== "highlightReel") throw new Error(`refusing: ${doc._id} ${KEY} is a ${s._type}, not highlightReel`);
    const now = (s.sectionTitle ?? "").trim();
    say(`\n  ${doc._id} (rev ${doc._rev}) — section ${sections.indexOf(s) + 1} of ${sections.length}, ${s._type} ${KEY}`);
    say(`    sectionTitle: ${JSON.stringify(s.sectionTitle ?? null)}`);
    if (now === NEW) {
      say(`    already set — nothing to do`);
      continue;
    }
    if (now !== OLD) throw new Error(`refusing: ${doc._id} title is ${JSON.stringify(now)}, expected "${OLD}" (Studio edit?)`);
    say(`    → ${JSON.stringify(NEW)}  (shows as "Branding And Early Explorations": titles are CSS-capitalized)`);
    changes.push({ doc, path: `sections[_key=="${KEY}"].sectionTitle`, item: s });
  }
  return changes;
}

async function main() {
  console.log(`patch-coral-highlights-title-dec7 (${APPLY ? "APPLY" : "dry"})`);
  const first = await plan(true);
  console.log(`\n${first.length} field(s) to set in ${first.length} document(s)`);
  if (!first.length) return console.log("nothing to do");
  for (const c of first) console.log(`  ${c.doc._id}: ${c.path} = ${JSON.stringify(NEW)}`);
  if (!APPLY) return console.log(`\ndry run — nothing written (re-run with -- --apply)`);

  // Re-read right before writing; refuse if anything moved since the plan above.
  const changes = await plan(false);
  const sig = (cs: Change[]) => JSON.stringify(cs.map((c) => [c.doc._id, c.doc._rev, c.path]));
  if (sig(changes) !== sig(first)) throw new Error("refusing: the documents changed while planning — run again");

  mkdirSync(BACKUPS, { recursive: true });
  const file = join(BACKUPS, `coral-highlights-title-dec7-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(file, JSON.stringify(changes.map((c) => ({ _id: c.doc._id, _rev: c.doc._rev, before: c.item })), null, 1));
  console.log(`\nbackup → ${file}`);

  for (const c of changes) {
    const res = await client.patch(c.doc._id).ifRevisionId(c.doc._rev).set({ [c.path]: NEW }).commit();
    console.log(`✓ ${c.doc._id} (rev ${c.doc._rev} → ${res._rev}): title set`);
  }

  console.log(`\nread back:`);
  const after = await plan(true);
  if (after.length) throw new Error("read-back: title still not set");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
