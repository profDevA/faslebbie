/**
 * Retire the hero switch "Images already include the dark gradient"
 * (`heroSection.imageHasGradient`). Dec 7 team call: Israel asked to remove the
 * site's own image gradient on every case study; designers bake any gradient
 * into the desktop + mobile exports themselves. The code no longer draws the
 * wash and the field is gone from the schema / query / types, so the stored
 * values are leftovers (`sanity documents validate` lists them as unknown-field
 * warnings until this runs).
 *
 * ORDER: apply right AFTER the code deploy. Before it, live code still reads
 * the flag: unsetting it would bring the dark wash back on every study that
 * has it on today.
 *
 * Unsets `sections[_key=="<hero key>"].imageHasGradient` on every document
 * (published + drafts) whose heroSection stores the field, true or false.
 * Dry by default; `-- --apply` re-reads right before writing (refuses if
 * anything moved), backs the hero sections up to ../exports/sanity-backups/,
 * patches under ifRevisionId and reads back. Undo: restore the value from the
 * backup (the field would also need to come back into the schema + code).
 *
 *   npx sanity exec scripts/unset-hero-gradient-flag-dec7.ts --with-user-token [-- --apply]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { APPLY, BACKUPS, client as cliClient } from "./lib/structure-nov11";

const client = cliClient.withConfig({ perspective: "raw" });

type Hero = { _key: string; _type: string; imageHasGradient?: boolean | null } & Record<string, unknown>;
type Doc = { _id: string; _rev: string; _type: string; slug?: string | null; heroes: Hero[] };
type Change = { doc: Doc; hero: Hero; path: string };

const QUERY = `*[count(sections[_type == "heroSection" && defined(imageHasGradient)]) > 0]{
  _id, _rev, _type, "slug": slug.current,
  "heroes": sections[_type == "heroSection" && defined(imageHasGradient)]
} | order(_id asc)`;

async function plan(log: boolean): Promise<Change[]> {
  const say = (s: string) => log && console.log(s);
  const docs = await client.fetch<Doc[]>(QUERY);
  const changes: Change[] = [];
  for (const doc of docs) {
    for (const hero of doc.heroes) {
      say(`  ${doc._id.padEnd(40)} ${doc._type} hero ${hero._key}: imageHasGradient = ${String(hero.imageHasGradient)}`);
      changes.push({ doc, hero, path: `sections[_key=="${hero._key}"].imageHasGradient` });
    }
  }
  return changes;
}

async function main() {
  console.log(`unset-hero-gradient-flag-dec7 (${APPLY ? "APPLY" : "dry"})\n`);
  const first = await plan(true);
  const docIds = new Set(first.map((c) => c.doc._id));
  const drafts = [...docIds].filter((id) => id.startsWith("drafts.")).length;
  const on = first.filter((c) => c.hero.imageHasGradient === true).length;
  console.log(
    `\n${first.length} field(s) to unset in ${docIds.size} document(s) (${docIds.size - drafts} published, ${drafts} drafts); ` +
      `${on} true, ${first.length - on} false`,
  );
  if (!first.length) return console.log("nothing to do");
  if (!APPLY) return console.log(`\ndry run — nothing written (apply only after the code deploy: -- --apply)`);

  // Re-read right before writing; refuse if anything moved since the plan above.
  const changes = await plan(false);
  const sig = (cs: Change[]) => JSON.stringify(cs.map((c) => [c.doc._id, c.doc._rev, c.path]));
  if (sig(changes) !== sig(first)) throw new Error("refusing: the documents changed while planning — run again");

  mkdirSync(BACKUPS, { recursive: true });
  const file = join(BACKUPS, `hero-gradient-flag-dec7-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(
    file,
    JSON.stringify(changes.map((c) => ({ _id: c.doc._id, _rev: c.doc._rev, path: c.path, before: c.hero })), null, 1),
  );
  console.log(`\nbackup → ${file}`);

  const byDoc = new Map<string, Change[]>();
  for (const c of changes) byDoc.set(c.doc._id, [...(byDoc.get(c.doc._id) ?? []), c]);
  for (const [id, cs] of byDoc) {
    const res = await client
      .patch(id)
      .ifRevisionId(cs[0].doc._rev)
      .unset(cs.map((c) => c.path))
      .commit();
    console.log(`✓ ${id} (rev ${cs[0].doc._rev} → ${res._rev}): ${cs.length} unset`);
  }

  console.log(`\nread back:`);
  const after = await plan(true);
  if (after.length) throw new Error(`read-back: ${after.length} field(s) still set`);
  console.log("  none left");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
