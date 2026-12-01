/**
 * Design Again Podcast page (Studio singleton `podcastPage`) ← the Figma content
 * as it is (Xian, Nov 30: "we have figma, we can upload as it is we can change
 * later"; then "show sponsors too, as it is").
 *
 * Figma "Final Cleanup" (4O6ko9fovLnjtUJotdcgmx), Media page, green box
 * 1659:38133: All episodes 1620:18102 (6 cards), Ep 10 more info 1657:31950,
 * Articles 1630:23991, About 1657:34420. Episodes, guests and sponsors are the
 * design's SAMPLE data (stock guests, Jane Street / Jump Trading logos): Fas /
 * Ade replace them in Studio.
 *
 * Xian created the document in Studio on Nov 30 14:21 UTC (showPage on, the
 * rest defaults). This script only fills fields that are EMPTY, never replaces
 * one someone filled, and sets showSponsors = true (Xian). Refuses if a draft
 * exists (publish or discard it in Studio first).
 *
 * Files: exports/podcast-page-figma-2026-11-30/ (built from the Figma exports).
 * Images upload on --apply only, reusing an asset with the same sha1.
 *
 *   npx sanity exec scripts/patch-podcast-page-figma-nov30.ts --with-user-token -- --dry
 *   npx sanity exec scripts/patch-podcast-page-figma-nov30.ts --with-user-token -- --apply
 */
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

import { BACKUPS, client } from "./lib/structure-nov11";

const APPLY = process.argv.includes("--apply");
const DOC_ID = "podcastPage";
const DRAFT_ID = `drafts.${DOC_ID}`;
const DIR = join(process.cwd(), "..", "exports", "podcast-page-figma-2026-11-30");

const key = (s: string) => createHash("sha1").update(`podcast-nov30:${s}`).digest("hex").slice(0, 12);
const mb = (n: number) => `${(n / 1048576).toFixed(2)} MB`;

// ── Content, word for word from Figma (trailing spaces trimmed) ──────────────

const TAGLINE =
  "A podcast and YouTube series exploring how everyday systems cities, schools, apps, rituals, even time are shaped by design.";

const PEOPLE = {
  lisa: { name: "Lisa Kay Solomon", role: "Futurist in Residence and Lecturer", photo: "guest-lisa-kay-solomon.png" },
  ariamA: { name: "Ariam Mogos", role: "Designer and Educator", photo: "guest-ariam-mogos-a.png" },
  ariamB: { name: "Ariam Mogos", role: "Designer and Educator", photo: "guest-ariam-mogos-b.png" },
  // Figma's Ep 8 card repeats the name as the role ("Kofi Boateng"); Ep 7 gives
  // his role as "Urban Planner", used on both cards.
  kofi: { name: "Kofi Boateng", role: "Urban Planner", photo: "guest-kofi-boateng.png" },
  tricia: { name: "Tricia Douglas", role: "Architect", photo: "guest-tricia-douglas.png" },
} as const;
type Person = (typeof PEOPLE)[keyof typeof PEOPLE];

// Newest first, as Figma lists them (1620:18102). Guests in the card's slot
// order (PodcastEpisodes.tsx: 2 = left, right; 3 = left, right top, right
// bottom; 4 = left top, left bottom, right top, right bottom).
const EPISODES: {
  number: number;
  kind: "video" | "audio";
  duration: string;
  title: string;
  guests: Person[];
  about?: string;
  node: string;
}[] = [
  {
    number: 10,
    kind: "video",
    duration: "52 min",
    title: "Designing for futures we have not met yet",
    guests: [PEOPLE.lisa],
    about:
      "Who gets a say in the futures we imagine? Lisa Kay Solomon explores the habits, questions and small experiments that make long-term thinking part of everyday life.",
    node: "1723:12404 / 1657:34320",
  },
  { number: 9, kind: "audio", duration: "47 min", title: "Who gets to imagine the future?", guests: [PEOPLE.ariamA, PEOPLE.lisa], node: "1626:22249" },
  { number: 8, kind: "audio", duration: "47 min", title: "Schools as systems", guests: [PEOPLE.kofi, PEOPLE.ariamB, PEOPLE.lisa], node: "1626:22276" },
  {
    number: 7,
    kind: "audio",
    duration: "47 min",
    title: "Live from Freetown: cities by design",
    guests: [PEOPLE.lisa, PEOPLE.ariamB, PEOPLE.kofi, PEOPLE.tricia],
    node: "1659:38010",
  },
  { number: 6, kind: "audio", duration: "47 min", title: "Diamonds, value and who decides", guests: [PEOPLE.ariamA, PEOPLE.lisa], node: "1626:22347" },
  { number: 5, kind: "video", duration: "52 min", title: "Apps that remember who we are", guests: [PEOPLE.lisa], node: "1626:22373" },
];

const ARTICLE = {
  title: "Exodus or Reincarnation?",
  excerpt:
    "Designers are leaving, but design isn't dying. The first Design Again essay asks where creative intelligence goes when institutions stop making room for it.",
  author: "Tricia Douglas",
  date: "2026-11-24",
  thumbnail: "article-exodus-thumb.png",
};

const ABOUT_BODY = [
  "Design. Again? is a podcast that centers African and Afro-Caribbean voices to rethink the systems shaping our world. From colonial infrastructures to contemporary creative practices, we explore how design has been used as both a tool of domination and a path to liberation.",
  "We trace power from the margins inward, challenging dominant narratives and surfacing new ones rooted in culture, resilience, and community. Each episode is a conversation: sometimes critical, sometimes playful, always grounded. It asks what it means to design not just better products, but better worlds.",
  "Whether you're a designer, a thinker, or simply curious about how the world is built, Design. Again? invites you to slow down, unlearn, and imagine otherwise.",
].join("\n\n");

const HOSTS = [
  {
    label: "Co-host",
    name: "Fas Lebbie, Ph.D.",
    role: "Designer, Researcher and Educator",
    photo: "host-fas-lebbie.png",
    bio: "Designer, researcher and educator with a PhD in Transition Design from Carnegie Mellon. Fas has led design at Meta and now runs Thought Cab Design. Through Root Diamonds he works on fairer mineral supply chains in Sierra Leone. He asks who designs the systems we live in, and who gets to redesign them.",
  },
  {
    label: "Co-host",
    name: "Tricia Douglas",
    role: "Design & Strategy Leader, Systems Designer",
    photo: "guest-tricia-douglas.png",
    bio: "Designer and former K-12 teacher completing a PhD in Transition Design at Carnegie Mellon. Tricia founded Bloom Collective, which redesigns the systems that shape how young people learn and belong. She brings a lens that treats learning as liberation.",
  },
];

// Figma 1657:34489: two identical frames, each Jane Street + Jump Trading.
const SPONSORS = [
  { name: "Jane Street", logo: "sponsor-jane-street.svg" },
  { name: "Jump Trading", logo: "sponsor-jump-trading.svg" },
  { name: "Jane Street", logo: "sponsor-jane-street.svg" },
  { name: "Jump Trading", logo: "sponsor-jump-trading.svg" },
];

const FILES = {
  heroImage: "hero-texture-2710x1162.jpg",
  heroLogo: "hero-logo.svg",
  patternImage: "pattern-wallpaper.svg",
  aboutImage: "about-image.png",
};

// ── Files / assets ───────────────────────────────────────────────────────────

type FileInfo = { file: string; abs: string; bytes: number; sha1: string };
const fileCache = new Map<string, FileInfo>();
function fileInfo(file: string): FileInfo {
  const hit = fileCache.get(file);
  if (hit) return hit;
  const abs = join(DIR, file);
  if (!existsSync(abs)) throw new Error(`missing file ${abs}`);
  const info = { file, abs, bytes: statSync(abs).size, sha1: createHash("sha1").update(readFileSync(abs)).digest("hex") };
  fileCache.set(file, info);
  return info;
}

async function findAsset(sha1: string) {
  return client.fetch<string | null>(`*[_type == "sanity.imageAsset" && sha1hash == $sha1][0]._id`, { sha1 });
}

const TRANSIENT = /ECONNRESET|ETIMEDOUT|EPIPE|ECONNABORTED|EAI_AGAIN|socket hang up|HTTP 408|Request Timeout/i;

/** APPLY ONLY. Reuses an asset with the same sha1; retries a dropped connection. */
async function upload(f: FileInfo): Promise<string> {
  if (!APPLY) throw new Error("internal: upload called outside --apply");
  const existing = await findAsset(f.sha1);
  if (existing) {
    console.log(`  = ${f.file} → ${existing} (already in Sanity, no upload)`);
    return existing;
  }
  for (let i = 1; ; i++) {
    try {
      const asset = await client.assets.upload("image", createReadStream(f.abs), { filename: `podcast-${f.file}` });
      console.log(`  ↑ ${f.file} (${mb(f.bytes)}) → ${asset._id}`);
      return asset._id;
    } catch (err) {
      const msg = err instanceof Error ? `${(err as NodeJS.ErrnoException).code ?? ""} ${err.message}` : String(err);
      if (i >= 6 || !TRANSIENT.test(msg)) throw err;
      console.log(`  ↻ ${f.file}: ${msg.trim().slice(0, 120)} — retry ${i}/5`);
      await new Promise((r) => setTimeout(r, 3000 * i));
    }
  }
}

const image = (ref: string) => ({ _type: "image", asset: { _type: "reference", _ref: ref } });

// ── Build the field values (ref = asset id, or a placeholder in the dry run) ─

function buildValues(ref: (file: string) => string): Record<string, unknown> {
  return {
    heroImage: image(ref(FILES.heroImage)),
    heroLogo: image(ref(FILES.heroLogo)),
    tagline: TAGLINE,
    episodes: EPISODES.map((e) => ({
      _type: "podcastEpisode",
      _key: key(`ep${e.number}`),
      number: e.number,
      title: e.title,
      kind: e.kind,
      duration: e.duration,
      guests: e.guests.map((g, i) => ({
        _type: "podcastGuest",
        _key: key(`ep${e.number}-guest${i}`),
        name: g.name,
        role: g.role,
        photo: image(ref(g.photo)),
      })),
      ...(e.about ? { about: e.about } : {}),
    })),
    articles: [
      {
        _type: "podcastArticle",
        _key: key("article-exodus"),
        title: ARTICLE.title,
        excerpt: ARTICLE.excerpt,
        author: ARTICLE.author,
        date: ARTICLE.date,
        thumbnail: image(ref(ARTICLE.thumbnail)),
      },
    ],
    "about.image": image(ref(FILES.aboutImage)),
    "about.body": ABOUT_BODY,
    patternImage: image(ref(FILES.patternImage)),
    hosts: HOSTS.map((h, i) => ({
      _type: "podcastHost",
      _key: key(`host${i}`),
      label: h.label,
      name: h.name,
      role: h.role,
      photo: image(ref(h.photo)),
      bio: h.bio,
    })),
    sponsors: SPONSORS.map((s, i) => ({
      _type: "podcastSponsor",
      _key: key(`sponsor${i}`),
      name: s.name,
      logo: image(ref(s.logo)),
    })),
  };
}

/** The file each top-level value needs (for the upload list). */
function filesFor(path: string): string[] {
  switch (path) {
    case "heroImage":
      return [FILES.heroImage];
    case "heroLogo":
      return [FILES.heroLogo];
    case "patternImage":
      return [FILES.patternImage];
    case "about.image":
      return [FILES.aboutImage];
    case "episodes":
      return EPISODES.flatMap((e) => e.guests.map((g) => g.photo));
    case "articles":
      return [ARTICLE.thumbnail];
    case "hosts":
      return HOSTS.map((h) => h.photo);
    case "sponsors":
      return SPONSORS.map((s) => s.logo);
    default:
      return [];
  }
}

function getPath(doc: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), doc);
}
const isEmpty = (v: unknown) =>
  v === undefined || v === null || (typeof v === "string" && !v.trim()) || (Array.isArray(v) && v.length === 0);

function summary(v: unknown): string {
  if (Array.isArray(v)) return `${v.length} item(s)`;
  if (v && typeof v === "object") return "image";
  return JSON.stringify(v)?.slice(0, 70) ?? String(v);
}

// ── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log(`patch-podcast-page-figma-nov30 (${APPLY ? "APPLY — production" : "dry run"})`);
  const [pub, draft] = await Promise.all([
    client.getDocument<Record<string, unknown> & { _rev: string }>(DOC_ID),
    client.getDocument(DRAFT_ID),
  ]);
  if (!pub) throw new Error(`refusing: no published ${DOC_ID} document (create it in Studio first)`);
  if (draft) throw new Error(`refusing: ${DRAFT_ID} exists (unpublished Studio edits) — publish or discard it first`);
  console.log(`  ${DOC_ID} rev ${pub._rev}, updated ${pub._updatedAt}; showPage ${pub.showPage}; showSponsors ${pub.showSponsors}`);

  const preview = buildValues((f) => `(file ${f})`);
  const todo: string[] = [];
  for (const path of Object.keys(preview)) {
    const cur = getPath(pub, path);
    if (isEmpty(cur)) {
      todo.push(path);
      console.log(`  + ${path.padEnd(13)} empty → ${summary(preview[path])}`);
    } else {
      console.log(`  = ${path.padEnd(13)} already filled (${summary(cur)}) — kept`);
    }
  }
  const setSponsors = pub.showSponsors !== true;
  console.log(`  ${setSponsors ? "+" : "="} showSponsors  ${pub.showSponsors ?? "(unset)"} → true${setSponsors ? "" : " (already)"}`);
  const setShowPage = pub.showPage !== true;
  console.log(`  ${setShowPage ? "+" : "="} showPage      ${pub.showPage ?? "(unset)"} → true${setShowPage ? "" : " (already)"}`);
  for (const k of ["articlesEmpty", "closing", "sponsorsHeading", "about.title"]) console.log(`  · ${k.padEnd(13)} kept: ${JSON.stringify(getPath(pub, k))}`);

  console.log("\n  Episodes (Figma 1620:18102, newest first):");
  for (const e of EPISODES)
    console.log(`   Ep:${String(e.number).padEnd(2)} ${e.kind.padEnd(5)} ${e.duration.padEnd(6)} ${e.title.padEnd(42)} ${e.guests.map((g) => g.name).join(", ")}${e.about ? " + about" : ""}`);

  const files = [...new Set(todo.flatMap(filesFor))].map(fileInfo);
  const existing = new Map<string, string | null>();
  for (const f of files) existing.set(f.sha1, await findAsset(f.sha1));
  console.log("\n  Files:");
  for (const f of files) console.log(`   ${f.file.padEnd(32)} ${mb(f.bytes)} sha1 ${f.sha1.slice(0, 12)}… ${existing.get(f.sha1) ? `= ${existing.get(f.sha1)} (reuse)` : "→ UPLOAD"}`);
  const toUpload = files.filter((f) => !existing.get(f.sha1));
  console.log(`   ${files.length} file(s), ${toUpload.length} new upload(s) ${mb(toUpload.reduce((n, f) => n + f.bytes, 0))}`);

  if (!todo.length && !setSponsors && !setShowPage) return console.log("\nnothing to do");
  if (!APPLY) return console.log("\ndry run — nothing uploaded or written (re-run with -- --apply)");

  // Backup, uploads, write.
  mkdirSync(BACKUPS, { recursive: true });
  const backup = join(BACKUPS, `podcast-page-figma-nov30-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(backup, JSON.stringify(pub, null, 2));
  console.log(`\nbackup → ${backup}`);

  console.log("uploads:");
  const assetByFile = new Map<string, string>();
  for (const f of files) assetByFile.set(f.file, await upload(f));
  const values = buildValues((file) => {
    const id = assetByFile.get(file);
    if (!id) throw new Error(`internal: no asset for ${file}`);
    return id;
  });

  const set: Record<string, unknown> = {};
  for (const p of todo) set[p] = values[p];
  if (setSponsors) set.showSponsors = true;
  if (setShowPage) set.showPage = true;
  const res = await client.patch(DOC_ID).ifRevisionId(pub._rev).set(set).commit();
  console.log(`✓ committed rev ${res._rev} at ${new Date().toISOString()}`);

  const after = await client.fetch<Record<string, unknown>>(
    `*[_id == $id][0]{showPage, showSponsors, tagline, "hero": defined(heroImage.asset), "logo": defined(heroLogo.asset), "pattern": defined(patternImage.asset), "aboutImage": defined(about.image.asset), "aboutBody": length(about.body), "episodes": count(episodes), "guests": count(episodes[].guests[]), "guestPhotos": count(episodes[].guests[defined(photo.asset)]), "articles": count(articles), "hosts": count(hosts), "sponsors": count(sponsors)}`,
    { id: DOC_ID },
  );
  console.log("read back:", JSON.stringify(after));
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
