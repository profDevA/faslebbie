/**
 * Design Again Podcast: SAMPLE media so the Episodes player can be shown
 * (Xian, Dec 4: "add sample media, and page on, this is meeting time").
 *   - Video episodes (kind "video": Ep 10, Ep 5) → Fas's own talk links from
 *     the Media page (YouTube Xd8WT2kr0Sk, Vimeo 916114028). No Sanity
 *     bandwidth (provider players).
 *   - Audio episodes (Ep 9, 8, 7, 6) → one 15 s MP3 = the voice track of
 *     Fas's intro card video (exports/podcast-sample-media-2026-12-04/),
 *     uploaded once, used by all four.
 *   - showPage → true (the page goes public).
 * Only fills EMPTY media fields; refuses if a draft exists. Backup,
 * ifRevisionId, read-back. Fas / Ade replace the samples in Studio.
 *
 *   npx sanity exec scripts/patch-podcast-sample-media-dec4.ts --with-user-token
 *   npx sanity exec scripts/patch-podcast-sample-media-dec4.ts --with-user-token -- --apply
 */
import { getCliClient } from "sanity/cli";
import fs from "node:fs";
import path from "node:path";

const APPLY = process.argv.includes("--apply");
const client = getCliClient({ apiVersion: "2021-06-07" });
const ROOT = path.resolve(process.cwd(), "..");
const AUDIO = path.join(ROOT, "exports/podcast-sample-media-2026-12-04/sample-episode-audio.mp3");
const VIDEO_LINKS = ["https://www.youtube.com/watch?v=Xd8WT2kr0Sk", "https://vimeo.com/916114028"];

type Ep = {
  _key: string;
  number?: number;
  title?: string;
  kind?: string;
  videoUrl?: string;
  audioUrl?: string;
  audioFile?: { asset?: { _ref?: string } };
};
type Doc = { _id: string; _rev: string; showPage?: boolean; episodes?: Ep[] };

async function main() {
  const draft = await client.fetch<number>(`count(*[_id == "drafts.podcastPage"])`);
  if (draft) throw new Error("drafts.podcastPage exists: stop (publish or discard it first)");
  const doc = await client.fetch<Doc>(`*[_id == "podcastPage"][0]{_id,_rev,showPage,episodes[]{_key,number,title,kind,videoUrl,audioUrl,audioFile}}`);
  if (!doc) throw new Error("podcastPage not found");

  const eps = doc.episodes ?? [];
  const empty = (e: Ep) => !e.videoUrl && !e.audioUrl && !e.audioFile?.asset?._ref;
  const videoEps = eps.filter((e) => e.kind === "video" && empty(e));
  const audioEps = eps.filter((e) => e.kind !== "video" && empty(e));

  console.log(`patch-podcast-sample-media-dec4 (${APPLY ? "APPLY" : "dry"}) — podcastPage rev ${doc._rev}`);
  videoEps.forEach((e, i) =>
    console.log(`  Ep ${e.number} "${e.title}" (video): videoUrl → ${VIDEO_LINKS[i % VIDEO_LINKS.length]}`),
  );
  audioEps.forEach((e) => console.log(`  Ep ${e.number} "${e.title}" (audio): audioFile → sample-episode-audio.mp3`));
  console.log(`  showPage: ${doc.showPage} → true`);
  if (!fs.existsSync(AUDIO)) throw new Error(`missing ${AUDIO}`);
  if (!APPLY) {
    console.log("dry run, nothing written");
    return;
  }

  const backupDir = path.join(ROOT, "exports/sanity-backups");
  fs.mkdirSync(backupDir, { recursive: true });
  const full = await client.getDocument(doc._id);
  const backup = path.join(backupDir, `podcast-sample-media-dec4-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  fs.writeFileSync(backup, JSON.stringify(full, null, 2));
  console.log(`backup → ${backup}`);

  const set: Record<string, unknown> = { showPage: true };
  videoEps.forEach((e, i) => {
    set[`episodes[_key=="${e._key}"].videoUrl`] = VIDEO_LINKS[i % VIDEO_LINKS.length];
  });
  if (audioEps.length) {
    const asset = await client.assets.upload("file", fs.createReadStream(AUDIO), {
      filename: "sample-episode-audio.mp3",
      contentType: "audio/mpeg",
    });
    console.log(`uploaded ${asset._id}`);
    for (const e of audioEps) {
      set[`episodes[_key=="${e._key}"].audioFile`] = { _type: "file", asset: { _type: "reference", _ref: asset._id } };
    }
  }
  const res = await client.patch(doc._id).ifRevisionId(doc._rev).set(set).commit();
  console.log(`✓ rev ${res._rev}`);
  const back = await client.fetch<Doc>(`*[_id == "podcastPage"][0]{_id,_rev,showPage,episodes[]{_key,number,kind,videoUrl,audioFile}}`);
  const ok =
    back.showPage === true &&
    videoEps.every((e) => back.episodes?.find((b) => b._key === e._key)?.videoUrl) &&
    audioEps.every((e) => back.episodes?.find((b) => b._key === e._key)?.audioFile?.asset?._ref);
  console.log(`read-back: ${ok ? "OK" : "MISMATCH"}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
