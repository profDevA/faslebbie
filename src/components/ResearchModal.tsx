"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PopupShell, {
  PopupDots,
  PopupPagerButton,
} from "@/components/PopupShell";
import { SlideArrow } from "@/components/PagerDots";
import { dragLeanStyle, useDragSlide } from "@/hooks/useDragSlide";
import {
  researchBreadcrumbRoot,
  researchPagerIds,
  researchSectionLabel,
  type FieldNotesContent,
  type ManifestoContent,
  type ModalitiesContent,
  type ParadigmsContent,
  type PrinciplesContent,
  type ResearchSectionContent,
  type ResearchSectionId,
} from "@/lib/research";
import { hiResUrl } from "@/sanity/image";

// Research section popups (Figma 2854:1464–1925 desktop, 2869:* mobile).
// Paradigms / Principles / Modalities / Manifesto share a 4-dot section pager.
// Field Notes pages only its own notes — never mixed into that carousel (Fas Sep 30 QA).
// Popup text is plain, no grey `text-shadow-token` (Fas, Nov 24 call: "regular
// text instead of a shadow… removing the shadows on all of them"). Phones had
// none since Sep 30 (globals.css); this removes it on desktop too.

/** Last three words never split (non-breaking spaces), so a paragraph doesn't
 *  end on a one- or two-word line like "behind it." (Xian, Nov 19, note 7). */
function keepLastWordsTogether(text?: string) {
  const nbsp = String.fromCharCode(160);
  return text?.replace(/\s+(\S+)\s+(\S+)\s*$/, `${nbsp}$1${nbsp}$2`);
}

function SquarePlaceholder({ className = "" }: { className?: string }) {
  return <div className={`aspect-square bg-white ${className}`} />;
}

function SectionCover({
  src,
  alt,
  className = "",
}: {
  src?: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const url = hiResUrl(src, 2400);
  if (!url || failed) return <SquarePlaceholder className={className} />;
  return (
    /* eslint-disable-next-line @next/next/no-img-element -- Sanity CDN URL */
    <img
      src={url}
      alt={alt}
      className={`block h-auto max-w-full ${className}`}
      onError={() => setFailed(true)}
    />
  );
}

function NumberedList({
  items,
  flushEnd = false,
}: {
  items: { n: string; title: string; body: string }[];
  /** The list ends the popup (Paradigms): drop the last item's bottom
   *  padding so only the body's own py-10 / lg:py-14 sits above the pager
   *  (Nov 24 evening #14, "white space at the bottom"). Principles keeps it —
   *  its conclusion follows the list. */
  flushEnd?: boolean;
}) {
  return (
    <div>
      {items.map((it) => (
        <div
          key={it.n}
          className={`border-t border-black py-6 first:border-t-0 first:pt-0 lg:mt-8 lg:grid lg:grid-cols-[48px_minmax(0,1fr)] lg:gap-x-3 lg:py-8 lg:first:mt-0${
            flushEnd ? " last:pb-0" : ""
          }`}
        >
          <span className="mb-6 block font-grotesk text-[36px] leading-[1.2] text-black lg:mb-0 lg:text-[27px]">
            {it.n}
          </span>
          <div>
            <h4 className="font-grotesk text-[28px] font-medium leading-[1.28] text-black lg:text-[32px]">
              {it.title}
            </h4>
            <p className="mt-3 font-grotesk text-[18px] font-light leading-[1.6] text-black">
              {it.body}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

function ParadigmsView({ c }: { c: ParadigmsContent }) {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[207px_minmax(0,1fr)] lg:gap-12">
      <SectionCover
        src={c.image}
        alt={c.label}
        className="mx-auto w-[232px] lg:sticky lg:top-0 lg:mx-0 lg:w-[207px]"
      />
      {/* Text column capped at its 1440 width (1018) so lines stop growing on
          wider screens (~200 characters a line at 1920, D2 R11). */}
      <div className="lg:max-w-[1018px]">
          <p className="font-grotesk text-[20px] font-medium text-black lg:text-[24px]">
            {c.label}
          </p>
          <p className="mt-2 max-w-none font-grotesk text-[24px] font-medium leading-[1.6] text-black lg:text-[42px] lg:leading-[1.6]">
            {c.intro}
          </p>
          <div className="mt-10">
            <NumberedList items={c.items} flushEnd />
          </div>
      </div>
    </div>
  );
}

function PrinciplesView({ c }: { c: PrinciplesContent }) {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[207px_minmax(0,1fr)] lg:gap-12">
      <SectionCover
        src={c.image}
        alt={c.label}
        className="mx-auto w-[232px] lg:sticky lg:top-0 lg:mx-0 lg:w-[207px]"
      />
      {/* Text column capped at its 1440 width (1018) so lines stop growing on
          wider screens (~200 characters a line at 1920, D2 R11). */}
      <div className="lg:max-w-[1018px]">
          <p className="font-grotesk text-[20px] font-medium text-black lg:text-[24px]">
            {c.label}
          </p>
          <p className="mt-2 max-w-none font-grotesk text-[24px] font-medium leading-[1.35] text-black lg:text-[42px]">
            {c.intro}
          </p>
          <div className="mt-10">
            <NumberedList items={c.items} />
          </div>
          <div className="mt-12 max-w-none pt-8">
            <p className="font-grotesk text-[18px] font-medium text-black">
              {c.conclusion.kicker}
            </p>
            <p className="mt-3 font-grotesk text-[24px] font-medium leading-[1.6] text-black lg:text-[32px]">
              {c.conclusion.body}
            </p>
          </div>
      </div>
    </div>
  );
}

// Organic "pebble" positions for the two channel clusters (Figma 2854:1809).
type Blob = { top: string; left: string; r: string };
const NODE_LAYOUT: Blob[][] = [
  [
    { top: "0%", left: "27%", r: "52% 48% 46% 54% / 54% 46% 52% 48%" },
    { top: "33%", left: "0%", r: "48% 52% 55% 45% / 45% 56% 44% 52%" },
    { top: "38%", left: "43%", r: "55% 45% 47% 53% / 52% 48% 53% 47%" },
    { top: "66%", left: "7%", r: "47% 53% 52% 48% / 50% 50% 46% 54%" },
    { top: "68%", left: "40%", r: "54% 46% 50% 50% / 48% 52% 45% 55%" },
  ],
  [
    { top: "2%", left: "22%", r: "52% 48% 48% 52% / 53% 47% 51% 49%" },
    { top: "26%", left: "52%", r: "48% 52% 54% 46% / 46% 55% 45% 53%" },
    { top: "45%", left: "4%", r: "55% 45% 46% 54% / 51% 49% 54% 46%" },
    { top: "66%", left: "46%", r: "50% 50% 52% 48% / 49% 51% 46% 54%" },
  ],
];

function PebbleLabel({ label }: { label: string }) {
  const i = label.lastIndexOf(" ");
  if (i === -1) return <span className="font-bold">{label}</span>;
  return (
    <span className="leading-tight">
      <span className="font-bold">{label.slice(0, i)}</span>
      <br />
      <span className="font-light">{label.slice(i + 1)}</span>
    </span>
  );
}

function NodeCluster({
  items,
  groupIndex,
}: {
  items: string[];
  groupIndex: number;
}) {
  const layout = NODE_LAYOUT[groupIndex] ?? NODE_LAYOUT[0];
  return (
    <>
      <div className="relative mx-auto hidden h-[360px] w-full max-w-[400px] sm:block">
        {items.map((label, i) => (
          <div
            key={label}
            style={{
              top: layout[i]?.top ?? "0%",
              left: layout[i]?.left ?? "0%",
              borderRadius: layout[i]?.r,
            }}
            className="absolute flex h-[146px] w-[152px] items-center justify-center border border-black px-4 text-center font-grotesk text-[15px] lowercase text-black"
          >
            <PebbleLabel label={label} />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-3 sm:hidden">
        {items.map((label, i) => (
          <div
            key={label}
            style={{ borderRadius: layout[i]?.r }}
            className="flex h-[116px] w-[136px] items-center justify-center border border-black px-3 text-center font-grotesk text-[14px] lowercase text-black"
          >
            <PebbleLabel label={label} />
          </div>
        ))}
      </div>
    </>
  );
}

function ModalitiesView({ c }: { c: ModalitiesContent }) {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[207px_minmax(0,1fr)] lg:gap-12">
      <SectionCover
        src={c.image}
        alt="Modalities"
        className="mx-auto w-[232px] lg:sticky lg:top-0 lg:mx-0 lg:w-[207px]"
      />
      <div>
      <div className="border-b border-black pb-10">
        <p className="font-grotesk text-[18px] font-medium text-black lg:text-[24px]">
          {c.kicker}
        </p>
        <p className="mt-6 font-grotesk text-[24px] font-medium leading-[1.35] text-balance text-black lg:text-[42px]">
          {c.statement}
        </p>
      </div>
      <div className="mt-2">
        {c.items.map((it) => (
          <div
            key={it.n}
            className="grid grid-cols-[40px_minmax(0,1fr)] items-center gap-x-4 border-b border-black py-4 first:border-t-0 lg:py-5"
          >
            <span className="font-grotesk text-[18px] text-black lg:text-[24px]">
              {it.n}
            </span>
            <span className="font-grotesk text-[22px] font-medium lowercase leading-[1.28] text-black lg:text-[32px]">
              {it.label}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-16 grid grid-cols-1 gap-10 sm:grid-cols-2">
        {c.groups.map((g, gi) => (
          <div key={g.title} className="flex flex-col">
            <p className="mx-auto mb-4 inline-block font-grotesk text-[22px] font-bold lowercase text-black underline underline-offset-4 lg:text-[32px]">
              {g.title}
            </p>
            <NodeCluster items={g.items} groupIndex={gi} />
          </div>
        ))}
      </div>
      <p className="-mt-2 text-center font-grotesk text-[15px] text-black/70 lg:text-[18px]">
        {c.footnote}
      </p>
      </div>
    </div>
  );
}

function ManifestoView({ c }: { c: ManifestoContent }) {
  return (
    <div className="mx-auto max-w-[900px]">
      {/* last:mb-0 — the body's py-10 / lg:py-14 is the only space under the
          last paragraph (Nov 24 evening #14: it was 32 / 40 px extra). */}
      {c.paragraphs.map((runs, i) => (
        <div
          key={i}
          className={`mb-8 max-w-[704px] last:mb-0 lg:mb-10 ${
            i % 2 === 0 ? "lg:ml-auto" : "lg:ml-0"
          }`}
        >
          {i === 0 && (
            <p className="mb-3 font-grotesk text-[18px] font-medium text-black lg:text-[24px]">
              Manifesto
            </p>
          )}
          <p className="font-grotesk text-[22px] font-medium leading-[1.4] text-black lg:text-[32px] lg:leading-[1.35]">
            {runs.map((run, j) =>
              run.bold ? (
                <span key={j} className="font-black">
                  {run.text}
                </span>
              ) : (
                <span key={j}>{run.text}</span>
              ),
            )}
          </p>
        </div>
      ))}
    </div>
  );
}

function FieldNotesView({
  c,
  index,
}: {
  c: FieldNotesContent;
  index: number;
}) {
  const n = c.notes.length;
  const note = c.notes[Math.min(index, n - 1)];
  const images = note.images?.length
    ? note.images
    : note.image
      ? [note.image]
      : [];
  const [slide, setSlide] = useState(0);
  useEffect(() => setSlide(0), [index]);

  const goImage = useCallback(
    (d: 1 | -1) => {
      if (images.length <= 1) return;
      setSlide((p) => (p + d + images.length) % images.length);
    },
    [images.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") goImage(1);
      else if (e.key === "ArrowLeft") goImage(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goImage]);

  const src = images[Math.min(slide, Math.max(images.length - 1, 0))];
  // QA X4 (Dec 6): drag / swipe the images too (arrows + keys unchanged).
  const { dragging, dragProps, dragClass } = useDragSlide({
    enabled: images.length > 1,
    onPrev: () => goImage(-1),
    onNext: () => goImage(1),
  });

  // Israel's field-note images are his Figma image panel exported whole (549×797
  // at 2× = 1099×1594, holistic "Field notes" page), credit included. Desktop
  // gives the panel that ratio so nothing is cropped; mobile shows the whole
  // image on the dark panel (no mobile Figma yet).
  const imageEl = (fit: "cover" | "contain") => (
    <div
      className={`relative h-full min-h-0 w-full overflow-hidden bg-[#1a1a1a] ${dragClass}`}
      {...dragProps}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- static design asset
        <img
          // A new element per image: the next one shows in place; only a
          // short drag that springs back eases home.
          key={src}
          src={src}
          alt={note.place}
          draggable={false}
          style={dragLeanStyle({ active: true, dragging, ms: 250, factor: 1 })}
          className={`h-full w-full object-center ${
            fit === "contain" ? "object-contain" : "object-cover"
          }`}
        />
      ) : (
        <div className="h-full min-h-[280px] w-full bg-white lg:min-h-0" />
      )}
      {/* Shared slide arrows in their old place — left / right edges of the
          image (Nov 20: one pager style site-wide, positions kept). */}
      {images.length > 1 && (
        <>
          <SlideArrow
            dir={-1}
            onClick={() => goImage(-1)}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-white lg:left-6"
          />
          <SlideArrow
            dir={1}
            onClick={() => goImage(1)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-white lg:right-6"
          />
        </>
      )}
    </div>
  );

  const noteCopy = (
    <>
      {/* Kicker 14 / 18 like the Student and Build popups (was 12 / 11 — the
          size Fas called "too tiny" on the student popup, Nov 19 call). */}
      <p className="font-grotesk text-[14px] font-light tracking-wide capitalize lg:text-[18px]">
        {note.place}
      </p>
      {/* Desktop text block = the blog header's widths (Xian, Nov 19: wider
          block, "similar to" /blogs/trust-through-five-expectations): title 656
          (was 389), paragraph 560 ≈ 75 characters a line (was 329). Mobile keeps
          282. text-balance: a title that still wraps splits evenly ("My
          grandmother's / oldest friend", not "…oldest / friend"). */}
      <p className="mt-2 font-grotesk text-[28px] font-normal leading-[1.15] tracking-tight max-lg:mx-auto max-lg:max-w-[282px] lg:mt-2 lg:max-w-[656px] lg:text-balance lg:text-[36px] xl:text-[50px] xl:leading-[1.09]">
        {note.quote}
      </p>
      {/* Popup text = one style site-wide: line height 1.6, no extra tracking
          (was 1.2 / +1px on desktop — read "squished"; Fas, Nov 18 evening:
          "one consistent look"). Desktop 16px like Design Again / blog header
          description (Xian, Nov 19); mobile stays 14. No one- or two-word last
          line (Xian, Nov 19): keepLastWordsTogether + text-pretty (Chrome's
          pretty alone only avoids a single-word line). */}
      <p className="mt-3 font-grotesk text-[14px] font-light leading-[1.6] max-lg:mx-auto max-lg:max-w-[282px] lg:mt-4 lg:max-w-[560px] lg:text-[16px] lg:text-pretty">
        {keepLastWordsTogether(note.insight)}
      </p>
      <p className="mt-3 font-grotesk text-[14px] font-light italic leading-[1.35] max-lg:mx-auto max-lg:max-w-[282px] lg:mt-4 lg:text-[16px]">
        {note.themes}
      </p>
    </>
  );

  return (
    <>
      {/* Desktop (Figma 4939:27889): image column = body height × 549/797, the
          copy panel takes the rest. Nov 9 — Fas: images "not cut properly". */}
      <div className="hidden h-full min-h-0 lg:flex">
        <div className="aspect-[549/797] h-full min-h-0 shrink-0 overflow-hidden">
          {imageEl("cover")}
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center bg-[#1a1a1a] px-10 text-center text-[#e0e0d7]">
          {noteCopy}
        </div>
      </div>

      {/* Mobile (Figma Field Notes): inset PopupShell card; image + text fill body height 50/50. */}
      <div className="flex min-h-0 flex-1 flex-col lg:hidden">
        <div className="relative min-h-0 flex-1 basis-0 overflow-hidden">
          {imageEl("contain")}
        </div>
        <div className="flex min-h-0 flex-1 basis-0 flex-col items-center justify-center overflow-y-auto bg-[#1a1a1a] px-6 py-5 text-center text-[#e0e0d7]">
          {noteCopy}
        </div>
      </div>
    </>
  );
}

function SectionView({
  content,
  noteIndex,
}: {
  content: ResearchSectionContent;
  noteIndex: number;
}) {
  switch (content.kind) {
    case "paradigms":
      return <ParadigmsView c={content} />;
    case "principles":
      return <PrinciplesView c={content} />;
    case "modalities":
      return <ModalitiesView c={content} />;
    case "manifesto":
      return <ManifestoView c={content} />;
    case "field-notes":
      return <FieldNotesView c={content} index={noteIndex} />;
  }
}

export default function ResearchModal({
  openId,
  onNavigate,
  onClose,
  sections = {},
  noteIndex: noteIndexProp,
  onNoteIndex,
}: {
  openId: ResearchSectionId | null;
  onNavigate: (id: ResearchSectionId) => void;
  onClose: () => void;
  sections?: Partial<Record<ResearchSectionId, ResearchSectionContent>>;
  /** Field note shown (0-based). Controlled by ResearchBody so each note has
   *  its own address, /research/field-notes/<n> (Nov 18). */
  noteIndex?: number;
  onNoteIndex?: (index: number) => void;
}) {
  const [innerNote, setInnerNote] = useState(0);
  const noteIndex = noteIndexProp ?? innerNote;
  const setNote = (i: number) => {
    if (onNoteIndex) onNoteIndex(i);
    else setInnerNote(i);
  };
  const bodyRef = useRef<HTMLDivElement>(null);
  const sectionPagerIds = useMemo(
    () =>
      researchPagerIds.filter(
        (id) => id !== "field-notes" && sections[id],
      ),
    [sections],
  );
  const fieldNotes = sections["field-notes"];
  const noteCount =
    fieldNotes?.kind === "field-notes" ? fieldNotes.notes.length : 0;
  const isFieldNotesOpen = openId === "field-notes";
  /** Footer always on Field Notes; section carousel never (Fas Oct 2026 / Sep 30 R6). */
  const showFieldNotesFooter = isFieldNotesOpen && noteCount > 0;
  const canPageNotes = noteCount > 1; // keyboard + meaningful Next
  const sectionPagerIndex =
    openId && !isFieldNotesOpen ? sectionPagerIds.indexOf(openId) : -1;
  const inSectionPager = sectionPagerIndex >= 0;

  useEffect(() => {
    if (noteIndexProp === undefined) setInnerNote(0);
  }, [openId, noteIndexProp]);
  useEffect(() => {
    bodyRef.current?.scrollTo(0, 0);
  }, [openId, noteIndex]);

  useEffect(() => {
    if (showFieldNotesFooter && canPageNotes) {
      const onKey = (e: KeyboardEvent) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const d = e.key === "ArrowRight" ? 1 : -1;
        setNote((noteIndex + d + noteCount) % noteCount);
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }
    if (!inSectionPager) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const d = e.key === "ArrowRight" ? 1 : -1;
      const next =
        sectionPagerIds[
          (sectionPagerIndex + d + sectionPagerIds.length) %
            sectionPagerIds.length
        ];
      onNavigate(next);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- setNote only calls the latest prop / setter
  }, [
    noteIndex,
    inSectionPager,
    noteCount,
    onNavigate,
    showFieldNotesFooter,
    canPageNotes,
    sectionPagerIds,
    sectionPagerIndex,
  ]);

  if (!openId) return null;

  const content = sections[openId];
  if (!content) return null;
  const isFieldNotes = content.kind === "field-notes";
  const notes = isFieldNotes ? content.notes : [];
  const goNote = (d: 1 | -1) =>
    setNote((noteIndex + d + notes.length) % notes.length);

  const goSection = (d: 1 | -1) => {
    if (!inSectionPager) return;
    const next =
      sectionPagerIds[
        (sectionPagerIndex + d + sectionPagerIds.length) %
          sectionPagerIds.length
      ];
    onNavigate(next);
  };

  const pagerRow = (
    count: number,
    active: number,
    onPrev: () => void,
    onNext: () => void,
    onSelect: (i: number) => void,
    labelFor: (i: number) => string,
    disableStep?: boolean,
  ) => (
    <div className="flex w-full max-w-[620px] items-center justify-between gap-2">
      <PopupPagerButton
        onClick={onPrev}
        disabled={disableStep}
      >
        {"< Previous"}
      </PopupPagerButton>
      <PopupDots
        className="flex min-w-0 flex-nowrap overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        count={count}
        active={active}
        onSelect={onSelect}
        labelFor={labelFor}
      />
      <PopupPagerButton
        onClick={onNext}
        disabled={disableStep}
      >
        {"Next >"}
      </PopupPagerButton>
    </div>
  );

  const sectionFooter = showFieldNotesFooter
    ? pagerRow(
        notes.length,
        noteIndex,
        () => goNote(-1),
        () => goNote(1),
        setNote,
        (i) => `Field note ${notes[i].n}`,
      )
    : inSectionPager
      ? pagerRow(
          sectionPagerIds.length,
          sectionPagerIndex,
          () => goSection(-1),
          () => goSection(1),
          (i) => onNavigate(sectionPagerIds[i]),
          (i) => researchSectionLabel[sectionPagerIds[i]],
        )
      : undefined;

  return (
    <PopupShell
      onClose={onClose}
      bodyRef={bodyRef}
      label={researchSectionLabel[openId]}
      cardClassName="bg-white"
      overlayProps={{ "data-research-modal": "" }}
      crumbs={[
        { label: "Research", href: "/research", hideOnMobile: true },
        { label: researchBreadcrumbRoot },
        { label: researchSectionLabel[openId] },
      ]}
      bodyClassName={
        isFieldNotes
          ? "flex min-h-0 flex-1 flex-col overflow-hidden"
          : "min-h-0 flex-1 overflow-y-auto px-6 py-10 sm:px-10 lg:px-14 lg:py-14"
      }
      footer={sectionFooter}
    >
      <SectionView content={content} noteIndex={noteIndex} />
    </PopupShell>
  );
}
