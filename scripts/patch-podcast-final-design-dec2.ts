/**
 * Design Again Podcast → Israel's final About design (Dec 2, Figma
 * "Final Cleanup" 4O6ko9fovLnjtUJotdcgmx: 1924:45122, More info 1924:45251).
 * Copy only — no images, no episodes:
 *   - about.title "About the show" → "About" (Figma heading);
 *   - closing band = "Become a sponsor" (heading, body, "Get in touch");
 *     the hidden old "Play latest episode" label is unset;
 *   - Fas (first host): More info columns from Figma — Focus "Transition
 *     design · Design", Background "Ph.D., Carnegie Mellon University",
 *     Connect faslebbie.com · LinkedIn. Only fills empty fields.
 * Not touched: host bios (live copy is complete; Figma's Fas paragraph is cut
 * off mid-sentence), Tricia's columns (Figma repeats Fas's — placeholder),
 * About paragraphs, the About video (Studio upload), showPage, episodes.
 * Sets the published document AND an open draft (drafts.podcastPage), so
 * publishing that draft later doesn't bring the old copy back.
 *
 * Dry by default; `-- --apply` writes (backup, ifRevisionId, read-back).
 *   npx sanity exec scripts/patch-podcast-final-design-dec2.ts --with-user-token
 *   npx sanity exec scripts/patch-podcast-final-design-dec2.ts --with-user-token -- --apply
 */
import { getCliClient } from "sanity/cli";
import fs from "node:fs";
import path from "node:path";

const APPLY = process.argv.includes("--apply");
const client = getCliClient({ apiVersion: "2021-06-07" }); // raw perspective: drafts visible
const IDS = ["podcastPage", "drafts.podcastPage"];

const ABOUT_TITLE = "About";
const CLOSING = {
  heading: "Become a sponsor",
  body: "Design. Again? is looking for its first sponsors: partners who want to back honest conversations about how the world is designed. Guest pitches and topic ideas are welcome too.",
  contactLabel: "Get in touch",
};
const FAS = {
  focus: "Transition design · Design",
  background: "Ph.D., Carnegie Mellon University",
  connect: [
    { _key: "fasweb", _type: "podcastHostLink", label: "faslebbie.com", url: "https://faslebbie.com" },
    { _key: "faslinkedin", _type: "podcastHostLink", label: "LinkedIn", url: "https://www.linkedin.com/in/faslebbie/" },
  ],
};

type Host = { _key: string; name?: string; focus?: string; background?: string; connect?: unknown[] };
type Doc = {
  _id: string;
  _rev: string;
  about?: { title?: string };
  closing?: { heading?: string; body?: string; contactLabel?: string; playLabel?: string };
  hosts?: Host[];
};

function plan(d: Doc) {
  const set: Record<string, unknown> = {};
  const unset: string[] = [];
  const lines: string[] = [];
  if (d.about?.title !== ABOUT_TITLE) {
    set["about.title"] = ABOUT_TITLE;
    lines.push(`about.title: ${JSON.stringify(d.about?.title)} → "${ABOUT_TITLE}"`);
  }
  for (const k of ["heading", "body", "contactLabel"] as const) {
    if (d.closing?.[k] !== CLOSING[k]) {
      set[`closing.${k}`] = CLOSING[k];
      lines.push(`closing.${k}: ${JSON.stringify(d.closing?.[k])} → ${JSON.stringify(CLOSING[k])}`);
    }
  }
  if (d.closing?.playLabel !== undefined) {
    unset.push("closing.playLabel");
    lines.push(`closing.playLabel: ${JSON.stringify(d.closing.playLabel)} → (unset)`);
  }
  const fas = (d.hosts ?? []).find((h) => /^fas lebbie/i.test(h.name ?? ""));
  if (!fas) lines.push("host Fas Lebbie: not found — columns skipped");
  else {
    const base = `hosts[_key=="${fas._key}"]`;
    if (!fas.focus) { set[`${base}.focus`] = FAS.focus; lines.push(`Fas focus: (empty) → "${FAS.focus}"`); }
    else lines.push(`Fas focus kept: "${fas.focus}"`);
    if (!fas.background) { set[`${base}.background`] = FAS.background; lines.push(`Fas background: (empty) → "${FAS.background}"`); }
    else lines.push(`Fas background kept: "${fas.background}"`);
    if (!fas.connect?.length) { set[`${base}.connect`] = FAS.connect; lines.push(`Fas connect: (empty) → faslebbie.com · LinkedIn`); }
    else lines.push(`Fas connect kept: ${fas.connect.length} link(s)`);
  }
  return { set, unset, lines };
}

async function main() {
  const docs = (await client.fetch(`*[_id in $ids]{_id, _rev, about{title}, closing, hosts[]{_key, name, focus, background, connect}}`, { ids: IDS })) as Doc[];
  console.log(`patch-podcast-final-design-dec2 (${APPLY ? "APPLY" : "dry"}) — ${docs.length} document(s): ${docs.map((d) => d._id).join(", ") || "none"}`);
  const plans = docs.map((d) => ({ d, ...plan(d) }));
  for (const p of plans) {
    console.log(`  ${p.d._id} (rev ${p.d._rev})`);
    for (const l of p.lines) console.log(`    ${l}`);
  }
  const todo = plans.filter((p) => Object.keys(p.set).length || p.unset.length);
  const fields = todo.reduce((n, p) => n + Object.keys(p.set).length + p.unset.length, 0);
  if (!todo.length) return console.log("nothing to do");
  if (!APPLY) return console.log(`${fields} field change(s) on ${todo.length} document(s) — dry run, nothing written`);

  const full = await client.fetch(`*[_id in $ids]`, { ids: IDS });
  const dir = path.resolve(__dirname, "../../exports/sanity-backups");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `podcast-final-design-dec2-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  fs.writeFileSync(file, JSON.stringify(full, null, 2));
  console.log(`backup → ${file}`);

  const tx = client.transaction();
  for (const p of todo)
    tx.patch(p.d._id, (q) => {
      let r = q.ifRevisionId(p.d._rev);
      if (Object.keys(p.set).length) r = r.set(p.set);
      if (p.unset.length) r = r.unset(p.unset);
      return r;
    });
  const res = await tx.commit();
  console.log(`✓ transaction ${res.transactionId}`);

  const after = (await client.fetch(`*[_id in $ids]{_id, _rev, about{title}, closing, hosts[]{_key, name, focus, background, connect}}`, { ids: IDS })) as Doc[];
  for (const d of after) {
    const left = plan(d);
    const ok = !Object.keys(left.set).length && !left.unset.length;
    console.log(`read-back ${d._id}: ${ok ? "OK" : `MISMATCH ${left.lines.join("; ")}`}`);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
