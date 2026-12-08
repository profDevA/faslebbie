/**
 * Blogs + Publications filter (Fas's Dec 6 QA recording p1 8:34–10:07, N9:
 * "filter from design, extractives and research… the same filter that we
 * have on the work"). The new Studio field "Categories" (`categories`, a list
 * of "Design" / "Extractives" / "Research") on each blog post and each
 * publication row drives the filter on /blogs and /blogs/publications; the
 * filter stays hidden until at least one item has a category.
 *
 * Proposes categories from text that is already there:
 *   - blog posts: the meta line + modal kicker before the "·" ("Design,
 *     Extractives · 5 min read" → Design, Extractives);
 *   - publication rows (Articles & Papers + Books; Journals isn't shown on the
 *     site): title + tag line, only on obvious words (design → Design;
 *     extractive / extraction / mineral / mining → Extractives; research →
 *     Research). Rows with no match are left empty and listed for Fas.
 * Never overwrites a row that already has categories.
 *
 * Sets `posts[_key].categories`, `currentProjects[_key].categories`,
 * `books[_key].categories` on the published blogsPage. Dry by default;
 * `-- --apply` re-reads, refuses if a draft exists, backs the lists up to
 * ../exports/sanity-backups/, patches under ifRevisionId and reads back.
 * Needs the code that reads the field (local Dec 8); applied before that
 * deploy it shows nothing. Undo: clear "Categories" in Studio.
 *
 *   npx sanity exec scripts/patch-blog-categories-dec8.ts --with-user-token [-- --apply]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { APPLY, BACKUPS, client as cliClient } from "./lib/structure-nov11";

const client = cliClient.withConfig({ perspective: "raw" });

const CATS = ["Design", "Extractives", "Research"] as const;
type Cat = (typeof CATS)[number];

type Post = { _key: string; title?: string; meta?: string; kicker?: string; categories?: string[] | null };
type Row = { _key: string; title?: string; tag?: string; categories?: string[] | null };
type Doc = { _id: string; _rev: string; posts?: Post[]; currentProjects?: Row[]; books?: Row[] };

const QUERY = `*[_type == "blogsPage" && !(_id in path("drafts.**"))][0]{
  _id, _rev,
  "posts": posts[]{ _key, title, meta, kicker, categories },
  "currentProjects": currentProjects[]{ _key, title, tag, categories },
  "books": books[]{ _key, title, tag, categories }
}`;

/** Blog meta / kicker: the words before the first "·" name the topics. */
function fromMeta(...lines: (string | undefined)[]): Cat[] {
  const found = new Set<Cat>();
  for (const line of lines) {
    const head = (line ?? "").split(/[·•|]/)[0] ?? "";
    if (/\bdesign\b/i.test(head)) found.add("Design");
    if (/\bextractives?\b/i.test(head)) found.add("Extractives");
    if (/\bresearch\b/i.test(head)) found.add("Research");
  }
  return CATS.filter((c) => found.has(c));
}

/** Publications: only obvious words in the title / tag line. */
function fromText(...lines: (string | undefined)[]): Cat[] {
  const text = lines.filter(Boolean).join(" ");
  const found = new Set<Cat>();
  if (/\bdesign/i.test(text)) found.add("Design");
  if (/\b(?:post-)?extracti(?:ve|ves|on)\b|\bmineral|\bmining\b/i.test(text)) found.add("Extractives");
  if (/\bresearch/i.test(text)) found.add("Research");
  return CATS.filter((c) => found.has(c));
}

type Change = { path: string; list: string; title: string; source: string; next: Cat[] };

function plan(doc: Doc, log: boolean) {
  const say = (s: string) => log && console.log(s);
  const changes: Change[] = [];
  const empty: string[] = [];
  const kept: string[] = [];

  const visit = (
    list: "posts" | "currentProjects" | "books",
    label: string,
    items: (Post | Row)[] | undefined,
    propose: (it: Post & Row) => { cats: Cat[]; source: string },
  ) => {
    say(`\n${label} (${items?.length ?? 0})`);
    for (const it of (items ?? []) as (Post & Row)[]) {
      const title = it.title ?? "(untitled)";
      if (it.categories?.length) {
        kept.push(`${label}: ${title}`);
        say(`  = ${title}  — already ${it.categories.join(", ")} (kept)`);
        continue;
      }
      const { cats, source } = propose(it);
      if (!cats.length) {
        empty.push(`${label}: ${title}`);
        say(`  · ${title}  — no match, left empty  [${source}]`);
        continue;
      }
      changes.push({ path: `${list}[_key=="${it._key}"].categories`, list: label, title, source, next: cats });
      say(`  + ${title}  → ${cats.join(", ")}  [${source}]`);
    }
  };

  visit("posts", "Blog posts", doc.posts, (p) => ({
    cats: fromMeta(p.meta, p.kicker),
    source: `meta "${p.meta ?? ""}" / kicker "${p.kicker ?? ""}"`,
  }));
  visit("currentProjects", "Articles & Papers", doc.currentProjects, (r) => ({
    cats: fromText(r.title, r.tag),
    source: `tag "${r.tag ?? ""}"`,
  }));
  visit("books", "Books", doc.books, (r) => ({
    cats: fromText(r.title, r.tag),
    source: `tag "${r.tag ?? ""}"`,
  }));
  return { changes, empty, kept };
}

async function main() {
  console.log(`patch-blog-categories-dec8 (${APPLY ? "APPLY" : "dry"})`);
  const doc = await client.fetch<Doc | null>(QUERY);
  if (!doc) throw new Error("blogsPage not found");
  const draft = await client.fetch<string | null>(`*[_id == "drafts." + $id][0]._id`, { id: doc._id });
  console.log(`blogsPage ${doc._id} rev ${doc._rev}${draft ? ` — DRAFT EXISTS (${draft})` : " — no draft"}`);

  const { changes, empty, kept } = plan(doc, true);
  const count = (c: Cat) => changes.filter((x) => x.next.includes(c)).length;
  console.log(
    `\n${changes.length} rows to set · ${empty.length} left empty · ${kept.length} kept` +
      `\nper option after apply: ${CATS.map((c) => `${c} ${count(c)}`).join(" · ")}`,
  );
  if (empty.length) console.log(`\nleft empty (Fas picks in Studio):\n  ${empty.join("\n  ")}`);

  if (!changes.length) return console.log("\nnothing to do");
  if (!APPLY) return console.log(`\ndry run — nothing written (re-run with -- --apply)`);
  if (draft) throw new Error(`a draft exists (${draft}) — publish or discard it in Studio first`);

  // Re-read right before writing: refuse if anything moved since the plan.
  const again = await client.fetch<Doc | null>(QUERY);
  if (!again || again._rev !== doc._rev) throw new Error("blogsPage changed since the plan — re-run");

  mkdirSync(BACKUPS, { recursive: true });
  const file = join(BACKUPS, `blog-categories-dec8-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(file, JSON.stringify(doc, null, 1));
  console.log(`\nbackup → ${file}`);

  const set = Object.fromEntries(changes.map((c) => [c.path, c.next]));
  const res = await client.patch(doc._id).ifRevisionId(doc._rev).set(set).commit();
  console.log(`✓ ${doc._id}: ${changes.length} rows set (rev ${res._rev})`);

  const after = await client.fetch<Doc | null>(QUERY);
  const left = after ? plan(after, false).changes.length : -1;
  console.log(`read-back: ${left === 0 ? "OK, nothing left to set" : `${left} rows still without categories`}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
