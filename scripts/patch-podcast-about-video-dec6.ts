/**
 * Design Again Podcast → About the show → "Video (looping)": Fas's 6.4 s
 * orange "design.again?" motion (Teams chat Nov 25 7:52 PM, "the design again
 * podcast motion we will show for each podcast and youtube series"; Dec 4 call:
 * the video goes in the About image spot). Plays muted on a loop in the red
 * card; the existing image stays as the still. Field was empty → revert = unset
 * `about.video`. Only the published doc (no draft exists). ifRevisionId, read-back.
 *
 *   npx sanity exec scripts/patch-podcast-about-video-dec6.ts --with-user-token -- --file="C:/…/clip.mp4"
 *   … -- --file="C:/…/clip.mp4" --apply
 */
import { createReadStream, statSync } from "node:fs";
import { getCliClient } from "sanity/cli";

const APPLY = process.argv.includes("--apply");
const FILE = process.argv.find((a) => a.startsWith("--file="))?.slice("--file=".length);
const client = getCliClient({ apiVersion: "2021-06-07" });

async function main() {
  if (!FILE) throw new Error("--file=<path to mp4> is required");
  const size = statSync(FILE).size;
  const docs = await client.fetch<{ _id: string; _rev: string; video?: unknown }[]>(
    `*[_id in ["podcastPage", "drafts.podcastPage"]]{_id, _rev, "video": about.video}`,
  );
  if (!docs.length) throw new Error("podcastPage not found");
  console.log(`patch-podcast-about-video-dec6 (${APPLY ? "APPLY" : "dry"}), file ${size} bytes`);
  docs.forEach((d) => console.log(`  ${d._id} rev ${d._rev}: about.video ${JSON.stringify(d.video ?? null)}`));
  if (!APPLY) {
    console.log("dry run, nothing uploaded or written");
    return;
  }
  const asset = await client.assets.upload("file", createReadStream(FILE), {
    filename: "design-again-podcast-motion.mp4",
    contentType: "video/mp4",
  });
  console.log(`✓ uploaded ${asset._id} ${asset.url}`);
  for (const d of docs) {
    const res = await client
      .patch(d._id)
      .ifRevisionId(d._rev)
      .setIfMissing({ about: {} })
      .set({ "about.video": { _type: "file", asset: { _type: "reference", _ref: asset._id } } })
      .commit();
    console.log(`✓ ${d._id} rev ${res._rev}`);
  }
  const back = await client.fetch<{ _id: string; ref?: string }[]>(
    `*[_id in ["podcastPage", "drafts.podcastPage"]]{_id, "ref": about.video.asset._ref}`,
  );
  console.log(`read-back: ${back.every((b) => b.ref === asset._id) ? "OK" : "MISMATCH"}`, back);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
