/**
 * Shared runner for the Dec 1 "pinned single-field" patches
 * (patch-wrong-coral-copy-dec1.ts, patch-ade-green-copy-dec1.ts,
 * patch-israel-qa-text-bands-dec1.ts).
 *
 * Each change names one field by path (`sections[_key=="…"].items[_key=="…"].title`),
 * the value it must have now (`from`, pinned) and the value it gets (`to`;
 * `undefined` = unset). The runner:
 *   - reads only, unless `-- --apply` is passed (`--dry` is the default; both = error);
 *   - `-- --only=a,b` limits the run to those groups (default: every group);
 *   - refuses if a selected document has an open draft (`drafts.<id>`, apiVersion 2021-06-07);
 *   - refuses (before any write, dry or not) if a field holds neither `from` nor `to`,
 *     or a section isn't the pinned `_type`; a field already at `to` is skipped ("already");
 *   - on apply: backs up every touched document to ../exports/sanity-backups/,
 *     writes ONE transaction (one patch per document, `ifRevisionId` = the rev read
 *     at run time, one `set` / `unset` per field), then reads every field back.
 */
import { getCliClient } from "sanity/cli";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const client = getCliClient({ apiVersion: "2021-06-07" }); // raw: drafts visible

export type Change = {
  /** `--only` group name. */
  group: string;
  /** Published document `_id`. */
  doc: string;
  /** Patch path; segments `name` or `name[_key=="…"]`, joined by dots. */
  path: string;
  /** Human label: study · band · field. */
  label: string;
  /** Pinned current value (`undefined` = field absent). */
  from: unknown;
  /** New value (`undefined` = unset). */
  to: unknown;
  /** Compare / print through this view (e.g. a colour's hex + alpha). */
  view?: (v: unknown) => unknown;
  /** The section (first `sections[_key]` segment) must be this `_type`. */
  sectionType?: string;
  /** One line on what changes on the page. */
  effect?: string;
};

type Doc = Record<string, unknown> & { _id: string; _rev: string };
type Status = "change" | "already" | "MISMATCH";

const SEG = /^([A-Za-z_]\w*)(?:\[_key=="([^"]+)"\])?$/;

export function resolvePath(doc: unknown, path: string): unknown {
  let cur: unknown = doc;
  for (const seg of path.split(".")) {
    const m = SEG.exec(seg);
    if (!m) throw new Error(`bad path segment "${seg}" in ${path}`);
    if (cur == null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[m[1]];
    if (m[2] !== undefined) {
      if (!Array.isArray(cur)) return undefined;
      cur = cur.find((x) => x && typeof x === "object" && (x as { _key?: string })._key === m[2]);
    }
  }
  return cur;
}

function stable(v: unknown): string {
  if (v === undefined) return "undefined";
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(stable).join(",")}]`;
  const o = v as Record<string, unknown>;
  return `{${Object.keys(o)
    .filter((k) => o[k] !== undefined)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${stable(o[k])}`)
    .join(",")}}`;
}

const same = (a: unknown, b: unknown) => stable(a) === stable(b);

type Block = { _type?: string; children?: { text?: string }[] };
export function show(v: unknown): string {
  if (v === undefined) return "(unset)";
  if (Array.isArray(v) && v.every((b) => b && typeof b === "object" && (b as Block)._type === "block")) {
    const paras = (v as Block[]).map((b) => (b.children ?? []).map((c) => c.text ?? "").join(""));
    return `${paras.length} paragraph${paras.length === 1 ? "" : "s"}: ${paras
      .map((p) => `"${p.length > 120 ? `${p.slice(0, 117)}…` : p}"`)
      .join(" ¶ ")}`;
  }
  const s = typeof v === "string" ? JSON.stringify(v) : stable(v);
  return s.length > 160 ? `${s.slice(0, 157)}…` : s;
}

/** Portable text from [blockKey, spanKey, text] triples (plain paragraphs, no marks). */
export function pt(rows: [string, string, string][]) {
  return rows.map(([key, spanKey, text]) => ({
    _key: key,
    _type: "block",
    children: [{ _key: spanKey, _type: "span", marks: [], text }],
    markDefs: [],
    style: "normal",
  }));
}

export async function run(opts: { name: string; title: string; changes: Change[]; notes?: string[] }) {
  const { name, title, changes } = opts;
  const argv = process.argv;
  const APPLY = argv.includes("--apply");
  if (APPLY && argv.includes("--dry")) throw new Error("pass --dry or --apply, not both");
  const groups = [...new Set(changes.map((c) => c.group))];
  const onlyArg = argv.find((a) => a.startsWith("--only="));
  const only = onlyArg ? onlyArg.slice("--only=".length).split(",").map((s) => s.trim()).filter(Boolean) : groups;
  const unknown = only.filter((g) => !groups.includes(g));
  if (unknown.length) throw new Error(`unknown group(s) ${unknown.join(", ")}; groups: ${groups.join(", ")}`);
  const selected = changes.filter((c) => only.includes(c.group));

  console.log(`${name} (${APPLY ? "APPLY" : "dry"}) — ${title}`);
  console.log(`  groups: ${only.join(", ")}${onlyArg ? "" : " (all)"}   [available: ${groups.join(", ")}]`);
  for (const n of opts.notes ?? []) console.log(`  note: ${n}`);

  const ids = [...new Set(selected.map((c) => c.doc))];
  const drafts = await client.fetch<string[]>(`*[_id in $ids]._id`, { ids: ids.map((i) => `drafts.${i}`) });
  if (drafts.length) throw new Error(`draft open (${drafts.join(", ")}) — publish or discard it in Studio first`);

  const read = async () => {
    const docs = await client.fetch<Doc[]>(`*[_id in $ids]`, { ids });
    const byId = new Map(docs.map((d) => [d._id, d]));
    for (const id of ids) if (!byId.has(id)) throw new Error(`${id} not found`);
    return byId;
  };
  const before = await read();

  const plan: { c: Change; status: Status; cur: unknown }[] = [];
  for (const c of selected) {
    const doc = before.get(c.doc)!;
    const view = c.view ?? ((v: unknown) => v);
    if (c.sectionType) {
      const sec = /^sections\[_key=="([^"]+)"\]/.exec(c.path);
      const s = sec ? (resolvePath(doc, `sections[_key=="${sec[1]}"]`) as { _type?: string } | undefined) : undefined;
      if (!s || s._type !== c.sectionType) {
        plan.push({ c, status: "MISMATCH", cur: `section is ${s?._type ?? "missing"}, expected ${c.sectionType}` });
        continue;
      }
    }
    const cur = resolvePath(doc, c.path);
    const status: Status = same(view(cur), view(c.to)) ? "already" : same(view(cur), view(c.from)) ? "change" : "MISMATCH";
    plan.push({ c, status, cur });
  }

  for (const g of only) {
    const rows = plan.filter((p) => p.c.group === g);
    console.log(`\n  [${g}] ${rows.length} field${rows.length === 1 ? "" : "s"}`);
    for (const { c, status, cur } of rows) {
      const view = c.view ?? ((v: unknown) => v);
      console.log(`    ${status === "change" ? "CHANGE " : status === "already" ? "already" : "REFUSE "} ${c.doc} rev ${before.get(c.doc)!._rev} · ${c.label}`);
      console.log(`             ${c.path}`);
      if (status === "MISMATCH") {
        console.log(`             now:      ${typeof cur === "string" && cur.startsWith("section is") ? cur : show(view(cur))}`);
        console.log(`             expected: ${show(view(c.from))}`);
      } else {
        console.log(`             before: ${show(view(cur))}`);
        console.log(`             after:  ${show(view(c.to))}`);
      }
      if (c.effect && status === "change") console.log(`             effect: ${c.effect}`);
    }
  }

  const bad = plan.filter((p) => p.status === "MISMATCH");
  if (bad.length) throw new Error(`${bad.length} field(s) differ from the pinned values (changed in Studio?) — nothing written; re-check before writing`);
  const todo = plan.filter((p) => p.status === "change");
  console.log(`\n  ${todo.length} field(s) to write in ${new Set(todo.map((p) => p.c.doc)).size} document(s); ${plan.length - todo.length} already done`);
  if (!todo.length) return console.log("  nothing to do");
  if (!APPLY) {
    console.log("\ndry run — nothing written. To write:");
    console.log(`  npx sanity exec scripts/${name}.ts --with-user-token -- --apply${onlyArg ? ` ${onlyArg}` : ""}`);
    return;
  }

  const touched = [...new Set(todo.map((p) => p.c.doc))];
  const backups = join(process.cwd(), "..", "exports", "sanity-backups");
  mkdirSync(backups, { recursive: true });
  const file = join(backups, `${name.replace(/^patch-/, "")}-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(file, JSON.stringify(touched.map((id) => before.get(id)), null, 2));
  console.log(`  backup → ${file}`);

  const tx = client.transaction();
  for (const id of touched) {
    const mine = todo.filter((p) => p.c.doc === id);
    const sets: Record<string, unknown> = {};
    const unsets: string[] = [];
    for (const { c } of mine) {
      if (c.to === undefined) unsets.push(c.path);
      else sets[c.path] = c.to;
    }
    tx.patch(id, (p) => {
      let q = p.ifRevisionId(before.get(id)!._rev);
      if (Object.keys(sets).length) q = q.set(sets);
      if (unsets.length) q = q.unset(unsets);
      return q;
    });
  }
  const res = await tx.commit();
  console.log(`  ✓ committed, transaction ${res.transactionId}`);

  const after = await read();
  let ok = 0;
  for (const { c } of todo) {
    const view = c.view ?? ((v: unknown) => v);
    const v = resolvePath(after.get(c.doc), c.path);
    const good = same(view(v), view(c.to));
    if (good) ok++;
    console.log(`  read back ${good ? "OK      " : "MISMATCH"} ${c.doc} · ${c.label}`);
  }
  console.log(`  read back: ${ok}/${todo.length} OK; revs ${touched.map((id) => `${id} → ${after.get(id)!._rev}`).join(", ")}`);
  if (ok !== todo.length) process.exitCode = 1;
}

export function main(fn: () => Promise<void>) {
  fn().catch((e) => {
    console.error(`\n✗ ${e instanceof Error ? e.message : e}`);
    process.exit(1);
  });
}
