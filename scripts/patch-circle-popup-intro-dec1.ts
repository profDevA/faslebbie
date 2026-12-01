/**
 * Circle · Core Experience Flow · View More popup: remove the "Lorem ipsum…"
 * intro (Dec 1). Context: Nov 30 call 19:58–21:13 (Israel, frame 20:32 has the
 * AR Handbook "Classify" popup open with its intro highlighted): "I thought we
 * are removing this… We are not supposed to put text here… did Fas say we
 * should add this text?" → whether popups keep intros at all is Israel → Fas
 * (open). Circle's intro is placeholder, so it goes now; the real ones stay.
 *
 * Scans every published case study for popup intros — `popupBody` on any
 * section (Core Experience) and `viewMorePopups[].popupBody` (AR Handbook's
 * motion bands) — and classifies each as placeholder (lorem / ipsum / dolor sit
 * amet / consectetur adipiscing / placeholder / TBD / TODO) or real. Refuses
 * unless the placeholder set is exactly the pinned one below (same doc, section
 * `_key`, block / span keys, text). Real intros are only listed.
 *
 * Change: unset `popupBody` on cs-circle `coreExperience 9ce2395ae7f8`. The
 * popup keeps its headline (Studio "Popup headline" = "Design Interventions";
 * CaseStudyView `popupHeadline`), the device grid and Load More. No code change.
 *
 * NOT touched (not popup intros, listed for Xian): Circle's other visible
 * Lorem ipsum — Key Product Experiences `a8c6c2bc5f1b` (3 carousel bodies) and
 * Early prototyping `08d5984410a4` (body).
 *
 * Dry by default (reads only). `-- --apply`: re-reads, refuses on a draft /
 * changed rev, backs up cs-circle to ../exports/sanity-backups/, writes with
 * ifRevisionId, reads back. Undo: restore `popupBody` from the backup.
 *
 *   npx sanity exec scripts/patch-circle-popup-intro-dec1.ts --with-user-token -- --dry
 *   npx sanity exec scripts/patch-circle-popup-intro-dec1.ts --with-user-token -- --apply
 */
import { getCliClient } from "sanity/cli";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const APPLY = process.argv.includes("--apply");
if (APPLY && process.argv.includes("--dry")) throw new Error("pass --dry or --apply, not both");
const client = getCliClient({ apiVersion: "2021-06-07" }); // raw: drafts visible
const BACKUPS = join(process.cwd(), "..", "exports", "sanity-backups");

const DOC = "cs-circle";
const SECTION = "9ce2395ae7f8";
const PINNED = {
  blockKey: "0a87d4280fae",
  spanKey: "2c93617b29a9",
  text:
    "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
};
const PLACEHOLDER = /lorem|ipsum|dolor sit amet|consectetur adipiscing|placeholder|\bTBD\b|\bTODO\b/i;

type Span = { _key?: string; _type?: string; text?: string };
type Block = { _key?: string; _type?: string; children?: Span[] };
type Section = { _key: string; _type: string; sectionTitle?: string; popupTitle?: string; popupBody?: Block[]; viewMorePopups?: { _key: string; popupTitle?: string; popupBody?: Block[] }[] };
type Doc = { _id: string; _rev: string; title?: string; slug?: string; sections?: Section[] };
type Intro = { doc: string; title: string; section: string; type: string; where: string; field: string; blocks: Block[]; text: string };

const plain = (blocks: Block[]) => blocks.map((b) => (b.children ?? []).map((c) => c.text ?? "").join("")).join(" ¶ ").trim();

function intros(docs: Doc[]): Intro[] {
  const out: Intro[] = [];
  for (const d of docs) {
    for (const s of d.sections ?? []) {
      const label = s.sectionTitle ?? s._type;
      if (s.popupBody?.length)
        out.push({ doc: d._id, title: d.title ?? d._id, section: s._key, type: s._type, where: `${label} → popup "${s.popupTitle ?? label}"`, field: `sections[_key=="${s._key}"].popupBody`, blocks: s.popupBody, text: plain(s.popupBody) });
      for (const p of s.viewMorePopups ?? [])
        if (p.popupBody?.length)
          out.push({ doc: d._id, title: d.title ?? d._id, section: s._key, type: s._type, where: `${label} → popup page "${p.popupTitle ?? p._key}"`, field: `sections[_key=="${s._key}"].viewMorePopups[_key=="${p._key}"].popupBody`, blocks: p.popupBody, text: plain(p.popupBody) });
    }
  }
  return out;
}

async function plan() {
  const docs = await client.fetch<Doc[]>(
    `*[_type == "caseStudy" && !(_id in path("drafts.**"))] | order(title asc){ _id, _rev, title, "slug": slug.current, sections[]{ _key, _type, sectionTitle, popupTitle, popupBody, viewMorePopups[]{ _key, popupTitle, popupBody } } }`,
  );
  const all = intros(docs);
  const placeholders = all.filter((i) => PLACEHOLDER.test(i.text));
  const real = all.filter((i) => !PLACEHOLDER.test(i.text));
  const circle = docs.find((d) => d._id === DOC);
  if (!circle) throw new Error(`${DOC} not found`);
  return { all, placeholders, real, circle };
}

function checkPinned(placeholders: Intro[]) {
  const ok =
    placeholders.length === 1 &&
    placeholders[0].doc === DOC &&
    placeholders[0].section === SECTION &&
    placeholders[0].type === "coreExperience" &&
    placeholders[0].field === `sections[_key=="${SECTION}"].popupBody` &&
    placeholders[0].blocks.length === 1 &&
    placeholders[0].blocks[0]._key === PINNED.blockKey &&
    placeholders[0].blocks[0].children?.length === 1 &&
    placeholders[0].blocks[0].children[0]._key === PINNED.spanKey &&
    placeholders[0].blocks[0].children[0].text === PINNED.text;
  if (!ok) {
    for (const p of placeholders) console.log(`  found  ${p.title} · ${p.where} · ${p.field} · "${p.text.slice(0, 80)}…"`);
    throw new Error(`placeholder popup intros differ from the pinned one (${DOC} ${SECTION}, block ${PINNED.blockKey}) — changed in Studio? re-check before writing`);
  }
}

async function main() {
  console.log(`patch-circle-popup-intro-dec1 (${APPLY ? "APPLY" : "dry"}) — Circle · Core Experience Flow · View More popup intro`);
  const draft = await client.fetch<string | null>(`*[_id == $d][0]._id`, { d: `drafts.${DOC}` });
  if (draft) throw new Error(`draft open (${draft}) — publish or discard it in Studio first`);
  const { all, placeholders, real, circle } = await plan();

  console.log(`\n  popup intros on the published studies: ${all.length} (${new Set(all.map((i) => i.doc)).size} studies)`);
  console.log(`  REAL (kept — Israel → Fas decides whether popups keep intros): ${real.length}`);
  for (const r of real) console.log(`    · ${r.title} · ${r.where} · ${r.type} ${r.section}\n        "${r.text.slice(0, 110)}${r.text.length > 110 ? "…" : ""}"`);
  console.log(`  PLACEHOLDER: ${placeholders.length}`);
  checkPinned(placeholders);
  const p = placeholders[0];
  console.log(`    · ${p.title} · ${p.where} · ${p.type} ${p.section} · block ${PINNED.blockKey} / span ${PINNED.spanKey}`);
  console.log(`\n  ${DOC} rev ${circle._rev}`);
  console.log(`  CHANGE  unset ${p.field}\n            "${p.text.slice(0, 70)}…" (1 block, ${p.text.length} chars)\n          → (none)`);
  console.log(`  effect  desktop popup: headline "Design Interventions" + device grid, no intro paragraph (the intro is desktop-only, so phones are unchanged); the band itself unchanged`);
  if (!APPLY) return console.log("\ndry run — nothing written");

  // apply: re-check, back up, write, read back
  const again = await client.fetch<string | null>(`*[_id == $d][0]._id`, { d: `drafts.${DOC}` });
  if (again) throw new Error(`draft opened meanwhile (${again})`);
  const full = await client.fetch<Doc & Record<string, unknown>>(`*[_id == $id][0]`, { id: DOC });
  if (full._rev !== circle._rev) throw new Error(`${DOC} changed since the plan (rev ${full._rev}) — re-run`);
  mkdirSync(BACKUPS, { recursive: true });
  const backup = join(BACKUPS, `circle-popup-intro-dec1-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(backup, JSON.stringify(full, null, 2));
  console.log(`  backup → ${backup}`);
  const res = await client.patch(DOC).ifRevisionId(circle._rev).unset([p.field]).commit();
  console.log(`✓ committed, rev ${res._rev} at ${new Date().toISOString()}`);
  const after = await client.fetch<{ body?: unknown[]; title?: string; tabs?: number } | null>(
    `*[_id == $id][0].sections[_key == $k][0]{ "body": popupBody, "title": popupTitle, "tabs": count(popupTabs) }`,
    { id: DOC, k: SECTION },
  );
  const ok = !after?.body && after?.title === "Design Interventions" && (after?.tabs ?? 0) > 0;
  console.log(`read back: popupBody ${after?.body ? "STILL SET" : "unset"} · headline "${after?.title}" · ${after?.tabs} tab(s) → ${ok ? "OK" : "MISMATCH"}`);
  if (!ok) process.exit(1);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
