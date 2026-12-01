/**
 * Coral Health copy showing on three other studies (Dec 1 open-items audit #1 / #2).
 * Live since Studio edits under the shared "Fas Lebbie" Sanity login
 * (user pQ1Pddflo; Fas, Israel, Ade and our CLI scripts all use it, so the
 * person can't be told apart). Each came in the same Studio session as the
 * Copy Review paragraph merges (Ade's rows), and it is the placeholder text in
 * Israel's END DESIGN frames (Editor `8:27921`, Chalk `9:39615`), so most
 * likely pasted from Figma:
 *   - Vuforia Editor · My Approach side text: 2026-11-28 22:29:38 UTC (tx Ua5TnrcSwzaDG1Rdweq7J3);
 *   - Vuforia Chalk · My Approach side text:  2026-11-30 16:25:56 UTC (tx oT55SxeA4UH61TbSMEDZDQ);
 *   - Life of a Miner VR · Research Artifacts intro: 2026-11-30 17:34:44 UTC (tx oT55SxeA4UH61TbSMEc760).
 * The text is word for word Coral Health's (`341b3e54e40a.sideBody`,
 * `2e3859d535c4.introBody`; checked again at run time).
 *
 * The real copy isn't final anywhere: Ade's Chalk / Editor docs (Nov 19 / 23)
 * have no My Approach paragraph (sheet rows 127 / 219: "Ade: My Approach
 * paragraph"); the Miner doc's Research Artifacts line is RED (row 155 "Not
 * started"; Copy Review row 524 waits for Fas). So each field is unset: the
 * page goes back to the state before the Studio edit (Chalk / Editor: the
 * "My Approach" heading alone; Miner: band title + slides, no intro). When
 * Ade's text arrives it goes in the same Studio field.
 *
 * Groups (`-- --only=chalk,editor,miner`):
 *   chalk   cs-vuforia-chalk          accordionSection e85e08287c31 sideBody   (block 65be53271922) → unset
 *   editor  cs-vuforia-expert-capture accordionSection a4b13a65d6f6 sideBody   (block 3aa27860cdb8) → unset
 *   miner   cs-life-of-a-miner-vr     showcaseGallery  726abb64d709 introBody  (block 32edcfce06b5) → unset
 *
 * Dry by default; refuses on an open draft or if a field isn't the pinned Coral
 * text; `-- --apply` backs up, writes with ifRevisionId, reads back.
 *   npx sanity exec scripts/patch-wrong-coral-copy-dec1.ts --with-user-token -- --dry
 *   npx sanity exec scripts/patch-wrong-coral-copy-dec1.ts --with-user-token -- --apply [--only=chalk,editor,miner]
 * Undo: restore the field from the backup (or retype it in Studio).
 */
import { client, main, pt, run, type Change } from "./lib/pinned-field-patch";

const CORAL_APPROACH =
  "I applied a user-centered, culturally sensitive process, starting with in-depth interviews across patients and providers to surface lived experience of inequity, then iterated through continuous feedback loops addressing both cultural and practical barriers to care.";
const CORAL_RESEARCH_INTRO =
  "A library of strategic research artifacts aligning the team around patient experience and metrics.";

const changes: Change[] = [
  {
    group: "chalk",
    doc: "cs-vuforia-chalk",
    path: 'sections[_key=="e85e08287c31"].sideBody',
    label: "Vuforia Chalk · My Approach / Design Process · side text (My Approach)",
    sectionType: "accordionSection",
    from: pt([["65be53271922", "fe7e08585adf", CORAL_APPROACH]]),
    to: undefined,
    effect: "the Coral Health paragraph goes; \"My Approach\" heading stays alone until Ade's text (row 127)",
  },
  {
    group: "editor",
    doc: "cs-vuforia-expert-capture",
    path: 'sections[_key=="a4b13a65d6f6"].sideBody',
    label: "Vuforia Editor · My Approach / Design Process · side text (My Approach)",
    sectionType: "accordionSection",
    from: pt([["3aa27860cdb8", "ff99990bdabf", CORAL_APPROACH]]),
    to: undefined,
    effect: "the Coral Health paragraph goes; \"My Approach\" heading stays alone until Ade's text (row 219)",
  },
  {
    group: "miner",
    doc: "cs-life-of-a-miner-vr",
    path: 'sections[_key=="726abb64d709"].introBody',
    label: "Life of a Miner VR · Research Artifacts · intro",
    sectionType: "showcaseGallery",
    from: pt([["32edcfce06b5", "272bd322f556", CORAL_RESEARCH_INTRO]]),
    to: undefined,
    effect: "the Coral line (\"…patient experience and metrics.\") goes; band title + slides stay (row 155, Ade)",
  },
];

main(async () => {
  const coral = await client.fetch<{ a?: string; r?: string }>(
    `*[_id == "cs-coral-health"][0]{ "a": pt::text(sections[_key == "341b3e54e40a"][0].sideBody), "r": pt::text(sections[_key == "2e3859d535c4"][0].introBody) }`,
  );
  await run({
    name: "patch-wrong-coral-copy-dec1",
    title: "Coral Health copy on Chalk / Editor My Approach and Miner Research Artifacts → unset",
    changes,
    notes: [
      `Coral Health My Approach (341b3e54e40a) ${coral?.a === CORAL_APPROACH ? "= the pinned text (same paragraph)" : "differs from the pinned text now (Coral was edited; the pins below still decide)"}`,
      `Coral Health Research intro (2e3859d535c4) ${coral?.r === CORAL_RESEARCH_INTRO ? "= the pinned text (same line)" : "differs from the pinned text now"}`,
    ],
  });
});
