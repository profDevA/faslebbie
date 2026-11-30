/**
 * Research → "Design Leadership: The Scalar Framework" → grey pill
 * "commitments and asks": in its reveal copy, link "my Approach" to /approach
 * (Fas, Nov 29 call 06:45–07:28; docs/meetings/2026-11-29-actions.md #2).
 *
 * No code change needed: the Research reveal copy is rich text
 * (`researchExpandProse`) that already has the "Link" annotation, the Research
 * query returns it, and `ResearchContent` draws it as the red underlined link
 * (same classes as the Approach reveal link). Studio could do this by hand too.
 *
 * Two fixes in the one reveal block (by `_key`, pinned before-text):
 *   1. "my Approach" gets a Link annotation, href "/approach";
 *   2. the stray space before the full stop goes: the reveal ended
 *      "…in my Approach " and the sentence's "." follows the pill, so the page
 *      read "my Approach .". Only that one trailing space is removed.
 * The rest of the reveal text and the paragraph around the pill don't change.
 * Refuses unless the block is exactly the pinned before-state; a re-run after
 * apply prints "already set". Published + any draft. Dry by default;
 * `-- --apply` backs up and patches under ifRevisionId, then reads back.
 * Undo: restore the backup's block, or in Studio remove the link and type the
 * space back.
 *
 *   npx sanity exec scripts/patch-research-approach-link-nov29.ts --with-user-token [-- --dry | -- --apply]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { APPLY, BACKUPS, client as cliClient } from "./lib/structure-nov11";

const client = cliClient.withConfig({ perspective: "raw" });

const AREA_KEY = "8cc5b2b28285"; // "Design Leadership: The Scalar Framework"
const PARA_KEY = "9508e3a414fd";
const MARK_KEY = "e32d13fdc923"; // highlight on "commitments and asks"
const BLOCK_KEY = "5d8597844689"; // the reveal copy's one block
const SPAN_KEY = "6e9cf60005cf";
const PILL = "commitments and asks";

const WORDS = "my Approach";
const HREF = "/approach";
const LINK_KEY = "nov29apprlnk";
const LINK_SPAN_KEY = "nov29apprspn";

const BEFORE_TEXT =
  "paired responsibilities across five dimensions: personal, product, team, strategy, and company; see how I put them into practice in my Approach ";
const AFTER_TEXT = BEFORE_TEXT.replace(/ $/, "");
const LEAD = AFTER_TEXT.slice(0, AFTER_TEXT.length - WORDS.length); // "…practice in "

type Span = { _key: string; _type: string; text?: string; marks?: string[] };
type LinkDef = { _key: string; _type: string; href?: string };
type Block = { _key: string; _type: string; style?: string; children?: Span[]; markDefs?: LinkDef[] };
type Found = {
  kicker?: string;
  pill: string;
  after: string;
  block: Block | null;
};
type Doc = { _id: string; _rev: string; found: Found | null };

const PATH = `areas[_key=="${AREA_KEY}"].body[_key=="${PARA_KEY}"].markDefs[_key=="${MARK_KEY}"].expansion[_key=="${BLOCK_KEY}"]`;

const QUERY = `*[_id in ["researchPage", "drafts.researchPage"]]{
  _id, _rev,
  "found": areas[_key == "${AREA_KEY}"][0]{
    kicker,
    "pill": array::join(body[_key == "${PARA_KEY}"][0].children[ "${MARK_KEY}" in marks ].text, ""),
    "after": array::join(body[_key == "${PARA_KEY}"][0].children[ count(marks) == 0 ].text, "|"),
    "block": body[_key == "${PARA_KEY}"][0].markDefs[_key == "${MARK_KEY}"][0].expansion[_key == "${BLOCK_KEY}"][0]
  }
}`;

const joined = (b: Block) => (b.children ?? []).map((c) => c.text ?? "").join("");

function isBefore(b: Block) {
  const kids = b.children ?? [];
  return (
    kids.length === 1 &&
    kids[0]._key === SPAN_KEY &&
    kids[0].text === BEFORE_TEXT &&
    !(kids[0].marks ?? []).length &&
    !(b.markDefs ?? []).length
  );
}

function isAfter(b: Block) {
  const link = (b.markDefs ?? []).find((d) => d._type === "link" && d.href === HREF);
  if (!link) return false;
  const linked = (b.children ?? []).filter((c) => c.marks?.includes(link._key));
  return joined(b) === AFTER_TEXT && linked.map((c) => c.text).join("") === WORDS;
}

function describe(b: Block) {
  return (b.children ?? [])
    .map((c) => {
      const marks = (c.marks ?? []).map((k) => {
        const d = (b.markDefs ?? []).find((m) => m._key === k);
        return d ? `${d._type}${d.href ? ` ${d.href}` : ""}` : k;
      });
      return `    ${JSON.stringify(c.text)}${marks.length ? `  [${marks.join(", ")}]` : ""}`;
    })
    .join("\n");
}

async function main() {
  console.log(`patch-research-approach-link-nov29 (${APPLY ? "APPLY" : "dry"})`);
  const docs = await client.fetch<Doc[]>(QUERY);
  if (!docs.some((d) => d._id === "researchPage")) throw new Error("researchPage not found");

  const newChildren: Span[] = [
    { _key: SPAN_KEY, _type: "span", text: LEAD, marks: [] },
    { _key: LINK_SPAN_KEY, _type: "span", text: WORDS, marks: [LINK_KEY] },
  ];
  const newDefs: LinkDef[] = [{ _key: LINK_KEY, _type: "link", href: HREF }];

  const plans: { doc: Doc; before: Block }[] = [];
  for (const doc of docs) {
    console.log(`\n${doc._id} (rev ${doc._rev})`);
    const f = doc.found;
    if (!f) throw new Error(`refusing: area ${AREA_KEY} not found`);
    console.log(`  area: ${f.kicker}`);
    if (f.pill !== PILL) throw new Error(`refusing: pill is ${JSON.stringify(f.pill)} (want "${PILL}")`);
    console.log(`  pill: "${f.pill}"   unmarked runs end: …${JSON.stringify((f.after ?? "").split("|").pop())} (unchanged)`);
    const b = f.block;
    if (!b) throw new Error(`refusing: reveal block ${BLOCK_KEY} not found`);
    console.log(`  reveal now:\n${describe(b)}`);
    if (isAfter(b)) {
      console.log("  already set — nothing to do");
      continue;
    }
    if (!isBefore(b)) throw new Error("refusing: reveal block isn't the pinned before-state (edited in Studio?)");
    console.log(`  fix 1: link "${WORDS}" → ${HREF}`);
    console.log(`  fix 2: drop the space before the full stop ("…${WORDS} ." → "…${WORDS}.")`);
    console.log(`  reveal after:\n${describe({ ...b, children: newChildren, markDefs: newDefs })}`);
    plans.push({ doc, before: b });
  }

  if (!plans.length) return console.log("\nnothing to do");
  console.log(`\n${plans.length} document(s) to patch`);
  if (!APPLY) return console.log("dry run — nothing written (re-run with -- --apply)");

  mkdirSync(BACKUPS, { recursive: true });
  const file = join(BACKUPS, `research-approach-link-nov29-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(file, JSON.stringify(plans.map((p) => ({ _id: p.doc._id, _rev: p.doc._rev, path: PATH, block: p.before })), null, 1));
  console.log(`backup → ${file}`);

  for (const p of plans) {
    const res = await client
      .patch(p.doc._id)
      .ifRevisionId(p.doc._rev)
      .set({ [`${PATH}.children`]: newChildren, [`${PATH}.markDefs`]: newDefs })
      .commit();
    console.log(`✓ ${p.doc._id} (rev ${res._rev})`);
  }

  // Read back.
  const after = await client.fetch<Doc[]>(QUERY);
  for (const p of plans) {
    const b = after.find((d) => d._id === p.doc._id)?.found?.block;
    const ok = Boolean(b && isAfter(b));
    console.log(`read-back ${p.doc._id}: ${ok ? "OK" : "MISMATCH"}${b ? `\n${describe(b)}` : ""}`);
    if (!ok) process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
