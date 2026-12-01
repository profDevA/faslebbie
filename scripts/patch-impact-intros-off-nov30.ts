/**
 * Impact sections: remove the intro text above the numbers (Israel's sheet rows
 * 41 Experian Boost, 51 Acme Lending, 86 OC Links; Israel on the Nov 30 call:
 * "I've talked with Fas… any impact section, we are removing the description").
 * These are the only 3 of the 17 Impact (statsSection) bands with text; the
 * other 14 already have none. Unsets `body` only — heading, numbers, gaps and
 * colours unchanged. With no body the band renders like the other 14 (no
 * text block, no body margin; CaseStudyView `s.body?.length`).
 *
 * Dry by default; `-- --apply` writes. Pinned _keys + text starts; refuses if a
 * draft exists or the text changed. Backup, ifRevisionId, read-back.
 *   npx sanity exec scripts/patch-impact-intros-off-nov30.ts --with-user-token -- --dry
 *   npx sanity exec scripts/patch-impact-intros-off-nov30.ts --with-user-token -- --apply
 */
import { getCliClient } from "sanity/cli";
import fs from "node:fs";
import path from "node:path";

const APPLY = process.argv.includes("--apply");
const client = getCliClient({ apiVersion: "2021-06-07" }); // raw perspective: drafts visible

const TARGETS = [
  { row: 41, id: "cs-experian-boost", key: "c22749be07a0", starts: "These are Experian Boost's published results." },
  { row: 51, id: "cs-acme-lending", key: "d96a04995391", starts: "At launch, Finicity projected that VOIE" },
  { row: 86, id: "cs-oc-links", key: "e3d3de5a0a4b", starts: "Measured by the program after my involvement ended." },
];

type Sec = { _key: string; _type: string; sectionTitle?: string; text?: string; items?: number };

async function main() {
  console.log(`patch-impact-intros-off-nov30 (${APPLY ? "APPLY" : "dry"})`);
  const ids = TARGETS.map((t) => t.id);
  const drafts = (await client.fetch(`*[_id in $d]._id`, { d: ids.map((i) => `drafts.${i}`) })) as string[];
  if (drafts.length) throw new Error(`draft(s) open, publish or discard first: ${drafts.join(", ")}`);
  const docs = (await client.fetch(
    `*[_id in $ids]{_id, _rev, "slug": slug.current, "secs": sections[_type == "statsSection"]{_key, _type, sectionTitle, "text": pt::text(body), "items": count(items)}}`,
    { ids },
  )) as { _id: string; _rev: string; slug: string; secs: Sec[] }[];

  const plan: { id: string; rev: string; key: string }[] = [];
  for (const t of TARGETS) {
    const d = docs.find((x) => x._id === t.id);
    if (!d) throw new Error(`${t.id} not found`);
    const s = d.secs.find((x) => x._key === t.key);
    if (!s) throw new Error(`${t.id}: Impact ${t.key} not found`);
    const text = (s.text ?? "").trim();
    if (!text) { console.log(`  row ${t.row} ${d.slug} "${s.sectionTitle}": already no intro — skip`); continue; }
    if (!text.startsWith(t.starts)) throw new Error(`${t.id}: intro text changed since Nov 30 check: "${text.slice(0, 80)}…"`);
    console.log(`  row ${t.row} ${d.slug} (rev ${d._rev}) "${s.sectionTitle}" (${s.items} numbers): remove intro (${text.length} chars)\n      "${text.slice(0, 140)}${text.length > 140 ? "…" : ""}"`);
    plan.push({ id: d._id, rev: d._rev, key: t.key });
  }
  if (!plan.length) return console.log("nothing to do");
  if (!APPLY) return console.log(`${plan.length} Impact intro(s) to remove — dry run, nothing written`);

  const full = await client.fetch(`*[_id in $ids]`, { ids });
  const dir = path.resolve(__dirname, "../../exports/sanity-backups");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `impact-intros-off-nov30-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  fs.writeFileSync(file, JSON.stringify(full, null, 2));
  console.log(`backup → ${file}`);

  const tx = client.transaction();
  for (const p of plan) tx.patch(p.id, (q) => q.ifRevisionId(p.rev).unset([`sections[_key=="${p.key}"].body`]));
  const res = await tx.commit();
  console.log(`✓ transaction ${res.transactionId}`);

  const after = (await client.fetch(`*[_id in $ids]{_id, "secs": sections[_type == "statsSection"]{_key, "text": pt::text(body), "items": count(items)}}`, { ids })) as { _id: string; secs: Sec[] }[];
  for (const p of plan) {
    const s = after.find((d) => d._id === p.id)?.secs.find((x) => x._key === p.key);
    console.log(`read-back ${p.id}: intro ${(s?.text ?? "").trim() ? "STILL THERE" : "gone OK"}, numbers ${s?.items}`);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
