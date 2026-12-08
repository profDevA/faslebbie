"use client";

import { useRef, useState, type ReactNode } from "react";

// The Work `.img` filter, shared (Fas's Dec 6 QA, N9: "we can do the same
// filter that we have on the work… just to stay consistent"): the vertical
// "FILTER …" tab, the panel (Close · ALL · options with counts · Apply) and
// the chip with ✕ above the list. Markup and classes are WorkBody's as of
// Dec 7 (Figma 1111:4653 / 1251:6335 / 2869:63796); each page places them.
// Consumers: WorkBody (/work); ListFilterFrame below, used by BlogsBody
// (/blogs) and WordsPublications (/blogs/publications).

export const FILTER_ALL = "All";

/** Applied filter (chip + blur after Apply) and the pending one previewed while
 *  the panel is open. `onReorder` runs whenever the visible order changes
 *  (Work re-mounts its cards with the pop-in then). */
export function useCategoryFilter(onReorder?: () => void) {
  const [applied, setApplied] = useState<string>(FILTER_ALL);
  const [pending, setPending] = useState<string>(FILTER_ALL);
  const [open, setOpen] = useState(false);

  const select = (cat: string) => {
    if (cat === pending) return;
    onReorder?.();
    setPending(cat);
  };
  const openPanel = () => {
    setPending(applied);
    setOpen(true);
  };
  const close = () => {
    if (pending !== applied) onReorder?.();
    setPending(applied);
    setOpen(false);
  };
  const apply = () => {
    setApplied(pending);
    setOpen(false);
  };
  const clear = () => {
    if (applied === FILTER_ALL && pending === FILTER_ALL) return;
    onReorder?.();
    setApplied(FILTER_ALL);
    setPending(FILTER_ALL);
  };

  return {
    applied,
    pending,
    open,
    /** Preview while the panel is open; the applied filter otherwise. */
    active: open ? pending : applied,
    showApply: open && pending !== applied,
    /** The chip shows: a filter is applied and the panel is closed. */
    showChip: applied !== FILTER_ALL && !open,
    select,
    openPanel,
    close,
    apply,
    clear,
  };
}

export type CategoryFilterState = ReturnType<typeof useCategoryFilter>;

function CrossIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden
      className={className}
    >
      <path
        d="M0.832031 16.8324L8.83203 8.8324L16.832 0.832397M8.83203 8.8324L0.832031 0.832397L16.832 16.8324"
        stroke="currentColor"
        strokeWidth="1.66478"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Vertical "FILTER …" tab. `className` positions it. */
export function FilterTab({
  label,
  onClick,
  className = "",
}: {
  label: string;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-cursor="hover"
      aria-expanded={false}
      // max-lg:py-2.5: 40 px wide tap area on phones / tablets (was the
      // 20 px text column; centred, so the label doesn't move — Nov 26).
      // py, not px: Tailwind's py is padding-block, which is horizontal
      // in this vertical writing mode.
      className={`pointer-events-auto max-lg:py-2.5 font-grotesk text-[13px] font-medium uppercase tracking-[0.2em] text-black/70 [writing-mode:vertical-rl] transition-colors hover:text-black ${className}`}
    >
      {label}
    </button>
  );
}

/** The open panel: Close (desktop) · ALL · options with counts · Apply. */
export function FilterPanel({
  filter,
  options,
  counts,
  width,
  className = "",
}: {
  filter: CategoryFilterState;
  options: readonly string[];
  counts: Record<string, number>;
  width: number;
  /** Position (the panel itself is a flex column `width` px wide). */
  className?: string;
}) {
  return (
    <div
      className={`work-filter-expand pointer-events-auto flex flex-col items-stretch ${className}`}
      style={{ width }}
    >
      <button
        type="button"
        onClick={filter.close}
        data-cursor="hover"
        aria-label="Close filter"
        className="mb-[18px] hidden items-center justify-between gap-6 border-b border-black/15 pb-[14px] font-grotesk text-[13px] font-medium uppercase tracking-[0.2em] text-black/70 transition-colors hover:text-black lg:mb-[22px] lg:flex"
      >
        <span>Close</span>
        <CrossIcon className="shrink-0" />
      </button>
      <div className="flex flex-col gap-[8px]">
        {[FILTER_ALL, ...options].map((cat) => {
          const active = filter.pending === cat;
          const isAll = cat === FILTER_ALL;
          return (
            <button
              key={cat}
              type="button"
              data-cursor="hover"
              onClick={() => filter.select(cat)}
              className={`flex w-full items-baseline justify-between gap-6 font-grotesk font-medium transition-colors ${
                isAll
                  ? "text-[16px] uppercase leading-[19.2px]"
                  : "text-[20px] leading-[36px] tracking-[-0.225px]"
              } ${active ? "text-accent" : "text-black hover:text-accent"}`}
            >
              <span>{isAll ? "ALL" : cat}</span>
              <span className="tabular-nums">{counts[cat]}</span>
            </button>
          );
        })}
      </div>
      {filter.showApply && (
        <button
          type="button"
          data-cursor="hover"
          onClick={filter.apply}
          className="mx-auto mt-6 h-[37px] min-w-[175px] rounded-[35px] bg-black px-6 font-grotesk text-[14px] font-medium leading-none text-white transition-opacity hover:opacity-85 lg:mt-8 lg:h-[34px] lg:min-w-[120px] lg:rounded-[39px]"
        >
          Apply
        </button>
      )}
    </div>
  );
}

/** "Design  3  ✕" above the list once a filter is applied. */
export function FilterChip({
  filter,
  counts,
  className = "",
}: {
  filter: CategoryFilterState;
  counts: Record<string, number>;
  /** Padding / position of the row. */
  className?: string;
}) {
  return (
    <div className={`relative z-10 flex items-center gap-[10px] ${className}`}>
      <span className="font-grotesk text-[20px] tracking-[0.5px] text-black/50 lg:text-[24px]">
        {filter.applied}
        <span className="ml-6 tabular-nums">{counts[filter.applied]}</span>
      </span>
      <button
        type="button"
        data-cursor="hover"
        onClick={filter.clear}
        aria-label={`Clear ${filter.applied} filter`}
        // Phones / tablets: 40 × 40 tap area around the 12 px ✕ (responsive
        // pass, Nov 26); the equal negative margin keeps the glyph in place.
        className="flex size-3 shrink-0 items-center justify-center text-black transition-opacity hover:opacity-60 max-lg:-m-3.5 max-lg:box-content max-lg:p-3.5 lg:size-[18px]"
      >
        <CrossIcon className="size-full" />
      </button>
    </div>
  );
}

/** Transparent layer under the open panel: a click outside closes it. */
export function FilterBackdrop({ filter, className = "" }: { filter: CategoryFilterState; className?: string }) {
  return (
    <button
      type="button"
      aria-label="Close filter"
      onClick={filter.close}
      className={`pointer-events-auto cursor-pointer ${className}`}
    />
  );
}

/** Items of the picked option first, then the rest (dimmed), each group in
 *  its own order, as the Work wall does. Keeps each item's original index. */
export function matchesFirst<T>(
  items: readonly T[],
  active: string,
  categoriesOf: (item: T) => readonly string[] | undefined,
): { item: T; index: number; dimmed: boolean }[] {
  const all = items.map((item, index) => ({
    item,
    index,
    dimmed: active !== FILTER_ALL && !categoriesOf(item)?.includes(active),
  }));
  return active === FILTER_ALL
    ? all
    : [...all.filter((x) => !x.dimmed), ...all.filter((x) => x.dimmed)];
}

/** "ALL" + one count per option. */
export function filterCounts<T>(
  items: readonly T[],
  options: readonly string[],
  categoriesOf: (item: T) => readonly string[] | undefined,
): Record<string, number> {
  const c: Record<string, number> = { [FILTER_ALL]: items.length };
  for (const o of options) c[o] = items.filter((it) => categoriesOf(it)?.includes(o)).length;
  return c;
}

/** Room between the open panel and the list (phones / desktop). */
const LIST_PANEL_GAP = 20;
const LIST_PANEL_GAP_DESKTOP = 40;
/** The panel's width, as on Work (Figma 1251:6335 / 2869:63796). */
const LIST_PANEL_W = 207;

/**
 * The Work filter around a text list (.blogs, .publications; Fas's Dec 6 QA,
 * N9). The vertical tab sits in the page's left margin and stays at mid
 * screen while the list scrolls; the panel opens at the list's left edge
 * (sticky under the nav) and the list slides right just enough to clear it,
 * like the Work columns sliding apart; the chip sits above the list. With no
 * options (no item has a category in Studio) the list renders as before.
 */
export function ListFilterFrame({
  filter,
  options,
  counts,
  label,
  children,
}: {
  filter: CategoryFilterState;
  options: readonly string[];
  counts: Record<string, number>;
  /** Tab text, e.g. "Filter Blogs". */
  label: string;
  children: ReactNode;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);

  if (!options.length) return <>{children}</>;

  // How far the list must move so its first column clears the panel.
  const openPanel = () => {
    const frame = frameRef.current;
    const list = listRef.current?.firstElementChild as HTMLElement | null;
    if (frame && list) {
      const gap = window.matchMedia("(min-width: 1024px)").matches
        ? LIST_PANEL_GAP_DESKTOP
        : LIST_PANEL_GAP;
      const listLeft = list.getBoundingClientRect().left - frame.getBoundingClientRect().left;
      setShift(Math.max(0, Math.ceil(LIST_PANEL_W + gap - listLeft)));
    }
    filter.openPanel();
  };

  return (
    <div ref={frameRef} className="relative w-full">
      {filter.showChip && (
        <FilterChip filter={filter} counts={counts} className="pt-2" />
      )}
      {/* overflow-x-clip: the slid list never widens the page. */}
      <div className="w-full overflow-x-clip">
        <div
          ref={listRef}
          className="flex w-full flex-col items-center transition-transform duration-500 ease-out motion-reduce:transition-none"
          style={filter.open && shift ? { transform: `translateX(${shift}px)` } : undefined}
        >
          {children}
        </div>
      </div>
      {filter.open && (
        <FilterBackdrop filter={filter} className="absolute inset-0 z-30" />
      )}
      {/* Left margin lane (24 px phones, 48 px desktop): the tab. */}
      {!filter.open && (
        <div className="pointer-events-none absolute inset-y-0 -left-6 z-30 w-6 lg:-left-12 lg:w-12">
          <div className="sticky top-1/2 flex -translate-y-1/2 justify-center">
            <FilterTab label={label} onClick={openPanel} />
          </div>
        </div>
      )}
      {filter.open && (
        <div className="pointer-events-none absolute inset-y-0 left-0 z-40">
          <div className="sticky top-[80px] lg:top-[106px]">
            <FilterPanel
              filter={filter}
              options={options}
              counts={counts}
              width={LIST_PANEL_W}
            />
          </div>
        </div>
      )}
    </div>
  );
}
