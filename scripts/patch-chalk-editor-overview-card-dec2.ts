/**
 * Vuforia Chalk + Vuforia Editor · Overview: "Video in a white card" ON (Dec 2).
 *
 * Dec 2 call (docs/meetings/2026-12-02-call-actions.md X1): Sakib uploaded the
 * raw Overview videos (Chalk "Overview Chalk.mov", Editor "Overview -
 * Editor.mov", Dec 2 12:58 / 13:00 UTC) and asked "just put a frame and a
 * shadow for these videos… like Memory Tubes Overview". Memory Tubes has
 * `sideVideoCard` on; these two have it unset. Only that switch changes
 * (white border, rounded, soft shadow, 555 px wide at 1440, centred on the
 * plate; video only, a side image would be hidden — neither has one).
 *
 * Refuses on an open draft, a missing video, or a set side image.
 * Dry by default. `-- --apply`: backup to ../exports/sanity-backups/,
 * ifRevisionId, read-back. Undo: unset `sideVideoCard` on both sections.
 *
 *   npx sanity exec scripts/patch-chalk-editor-overview-card-dec2.ts --with-user-token -- --dry
 *   npx sanity exec scripts/patch-chalk-editor-overview-card-dec2.ts --with-user-token -- --apply
 */
import { getCliClient } from "sanity/cli";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const APPLY = process.argv.includes("--apply");
if (APPLY && process.argv.includes("--dry")) throw new Error("pass --dry or --apply, not both");
const client = getCliClient({ apiVersion: "2021-06-07" }); // raw: drafts visible
const BACKUPS = join(process.cwd(), "..", "exports", "sanity-backups");

const TARGETS = [
  { doc: "cs-vuforia-chalk", slug: "vuforia-chalk", key: "f59f81ecc196" },
  { doc: "cs-vuforia-expert-capture", slug: "vuforia-expert-capture", key: "6dbb20f02a1c" },
];

type Row = { _rev: string; slug?: string; s?: { _type?: string; video?: string; img?: string; card?: boolean | null; fill?: boolean | null } };
const Q = `*[_id == $id][0]{ _rev, "slug": slug.current, "s": sections[_key == $k][0]{ _type,
  "video": sideVideo.asset._ref, "img": sideImage.asset._ref, "card": sideVideoCard, "fill": sideVideoFill } }`;

async function main() {
  console.log(`patch-chalk-editor-overview-card-dec2 (${APPLY ? "APPLY" : "dry"})`);
  const rows: (typeof TARGETS[number] & { r: Row })[] = [];
  for (const t of TARGETS) {
    const draft = await client.fetch<string | null>(`*[_id == $d][0]._id`, { d: `drafts.${t.doc}` });
    if (draft) throw new Error(`draft open (${draft}) — publish or discard it in Studio first`);
    const r = await client.fetch<Row | null>(Q, { id: t.doc, k: t.key });
    if (!r || r.slug !== t.slug) throw new Error(`${t.doc} not found / slug ${r?.slug}`);
    if (r.s?._type !== "overviewSection") throw new Error(`${t.doc}: overviewSection ${t.key} not found`);
    if (!r.s.video) throw new Error(`${t.doc}: no side video`);
    if (r.s.img) throw new Error(`${t.doc}: has a side image (would be hidden) — stop`);
    console.log(`  ${t.slug} rev ${r._rev} · ${t.key} video ${r.s.video} · card ${r.s.card ?? "unset"} → true · fill ${r.s.fill ?? "unset"}`);
    rows.push({ ...t, r });
  }
  const todo = rows.filter((x) => x.r.s?.card !== true);
  console.log(`  ${todo.length} field(s) to set`);
  if (!APPLY || !todo.length) return;

  mkdirSync(BACKUPS, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  for (const x of todo) {
    const full = await client.getDocument(x.doc);
    writeFileSync(join(BACKUPS, `${x.doc}-${stamp}.json`), JSON.stringify(full, null, 2));
  }
  const tx = client.transaction();
  for (const x of todo) {
    tx.patch(x.doc, (p) => p.ifRevisionId(x.r._rev).set({ [`sections[_key=="${x.key}"].sideVideoCard`]: true }));
  }
  const res = await tx.commit();
  console.log(`  committed tx ${res.transactionId}`);
  for (const x of todo) {
    const after = await client.fetch<Row | null>(Q, { id: x.doc, k: x.key });
    console.log(`  read-back ${x.slug}: card ${after?.s?.card}`);
    if (after?.s?.card !== true) throw new Error(`${x.doc}: read-back failed`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
