/**
 * AR Handbook · Impact: put the two numbers back to "40%" and "$10M"
 * (Xian, Dec 1: "Put the two numbers back now").
 *
 * `patch-ade-green-copy-dec1.ts` group `ar-impact` (applied 2026-12-01
 * 08:26:51 UTC) added Ade's green words: "Up to 40%" / "About $10M". The
 * Impact value stays on one line (QA X14, Nov 25): a value wider than its
 * column is scaled down on its own, so those two drew much smaller than the
 * "30%" between them. This restores the prefixes from before that apply
 * (stat 1: none; stat 3: "$"). How "Up to" / "About" should be shown is a
 * question for Ade / Israel; the rest of the green copy stays.
 *
 * Dry by default; refuses on an open draft or if a prefix isn't the pinned
 * value; `-- --apply` backs up, writes with ifRevisionId, reads back.
 *   npx sanity exec scripts/revert-ar-impact-prefix-dec1.ts --with-user-token -- --dry
 *   npx sanity exec scripts/revert-ar-impact-prefix-dec1.ts --with-user-token -- --apply
 */
import { main, run, type Change } from "./lib/pinned-field-patch";

const DOC = "cs-remote-assistant-object-detection";
const SECTION = 'sections[_key=="e2451f8b346c"]';

const changes: Change[] = [
  {
    group: "ar-impact",
    doc: DOC,
    path: `${SECTION}.items[_key=="99719dc8d8f3"].prefix`,
    label: "AR Handbook · Impact · stat 1 (Faster Part Recognition) · prefix",
    sectionType: "statsSection",
    from: "Up to ",
    to: undefined,
    effect: '"Up to 40%" → "40%" (full size again)',
  },
  {
    group: "ar-impact",
    doc: DOC,
    path: `${SECTION}.items[_key=="3b696ee0b8a5"].prefix`,
    label: "AR Handbook · Impact · stat 3 (Contract Value) · prefix",
    sectionType: "statsSection",
    from: "About $",
    to: "$",
    effect: '"About $10M" → "$10M" (full size again)',
  },
];

main(async () => {
  await run({
    name: "revert-ar-impact-prefix-dec1",
    title: 'AR Handbook · Impact: "Up to 40%" / "About $10M" → "40%" / "$10M"',
    changes,
  });
});
