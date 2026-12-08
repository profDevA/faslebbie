"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { keepScrollbarSpace } from "@/lib/scrollbarSpace";
import PagerDots from "@/components/PagerDots";
/**
 * The one popup shell for the whole site (Fas 07/30: "every popup should use
 * the same shell and spacing — consistent breadcrumbs, close button, padding
 * and overlay treatment"). Adopted from the approved Student Works / Build
 * popup: a centred card over a light scrim, a white breadcrumb header with the
 * ✕, an internally scrolling body, and an optional white footer pager.
 *
 * Mobile: near-full viewport card (`max-sm:inset-0`, cream overlay) — Sep 28 QA W4.
 * sm+: inset card (`inset-4` / `md:inset-5`) with scrim in the gap (Aug Figma 1:37279).
 */

export type PopupCrumb = {
  label: string;
  /** Drop the crumb on phones, where the header only fits the last one or two. */
  hideOnMobile?: boolean;
  /** Navigate when clicked; the popup closes first. Omit to close only. */
  href?: string;
};

function Breadcrumbs({
  crumbs,
  onClose,
}: {
  crumbs: PopupCrumb[];
  onClose: () => void;
}) {
  const router = useRouter();
  return (
    <span className="flex min-w-0 items-center gap-2 reckless-prose text-[17px] font-normal leading-tight text-black sm:text-[18px]">
      {crumbs.map((crumb, i) => {
        const last = i === crumbs.length - 1;
        const crumbClass = last
          ? "truncate underline underline-offset-4"
          : "truncate text-black/55 transition-colors hover:text-black";
        return (
          // The separator belongs to the crumb it follows, so hiding a crumb on
          // mobile hides its slash too.
          // Phones: the current crumb keeps its name and parents give way first;
          // a long one (talk titles) is capped at 70% so a short parent like
          // "Panels" still shows (mobile QA M7, Nov 23).
          <span
            key={`${crumb.label}-${i}`}
            className={`min-w-0 items-center gap-1.5 ${
              crumb.hideOnMobile ? "hidden sm:flex" : "flex"
            }${
              last
                ? ` max-lg:shrink-0 ${crumb.label.length > 24 ? "max-lg:max-w-[70%]" : "max-lg:max-w-full"}`
                : ""
            }`}
          >
            {last ? (
              <span className={crumbClass}>{crumb.label}</span>
            ) : crumb.href ? (
              <Link
                href={crumb.href}
                onClick={(e) => {
                  e.preventDefault();
                  onClose();
                  router.push(crumb.href!);
                }}
                data-cursor="hover"
                className={crumbClass}
              >
                {crumb.label}
              </Link>
            ) : (
              <button
                type="button"
                onClick={onClose}
                data-cursor="hover"
                className={`${crumbClass} text-left`}
              >
                {crumb.label}
              </button>
            )}
            {!last && <span className="text-black/40">/</span>}
          </span>
        );
      })}
    </span>
  );
}

export default function PopupShell({
  open = true,
  onClose,
  crumbs,
  children,
  footer,
  footerClassName = "",
  label,
  bodyClassName = "min-h-0 flex-1 overflow-y-auto",
  bodyRef,
  overlayProps,
  cardClassName,
}: {
  /** Render nothing while false (the caller can stay mounted). */
  open?: boolean;
  onClose: () => void;
  crumbs: PopupCrumb[];
  children: ReactNode;
  /** Pager row; rendered inside the standard white footer bar. */
  footer?: ReactNode;
  /** Extra classes on the footer bar (e.g. `lg:hidden` for mobile-only pagers). */
  footerClassName?: string;
  /** Accessible name for the dialog; defaults to the last breadcrumb. */
  label?: string;
  /** Override when the body is a full-bleed split rather than a scroll area. */
  bodyClassName?: string;
  /** Access to the scrolling body (e.g. to reset scroll when paging). */
  bodyRef?: React.Ref<HTMLDivElement>;
  /** Hooks some pages use to detect their own popup (e.g. data-research-modal). */
  overlayProps?: Record<string, string>;
  /** Card fill. Defaults to `bg-close`. */
  cardClassName?: string;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const releaseScrollbar = keepScrollbarSpace();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Only the topmost dialog closes, so Escape inside a nested popup (e.g.
      // the case-study artifact lightbox) doesn't also dismiss its parent.
      const dialogs = document.querySelectorAll('[role="dialog"]');
      if (dialogs[dialogs.length - 1] !== overlayRef.current) return;
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      releaseScrollbar();
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!mounted || !open) return null;

  return createPortal(
    <div
      {...overlayProps}
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label={label ?? crumbs[crumbs.length - 1]?.label}
      className="fixed inset-0 z-100 animate-[panel-in_0.2s_ease-out]"
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 cursor-pointer bg-[rgba(226,226,218,0.82)] max-sm:bg-close"
      />
      <div
        className={`absolute inset-4 flex min-h-0 flex-col overflow-hidden max-sm:inset-0 sm:inset-5 ${cardClassName ?? "bg-close"}`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-black/15 bg-white px-5 sm:h-16 sm:px-8">
          <Breadcrumbs crumbs={crumbs} onClose={onClose} />
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            data-cursor="hover"
            // Phones / tablets: 46 × 44 tap area around the 18 × 22 glyph, like
            // the case-study lightbox ✕ (mobile QA R6); the equal negative margin
            // keeps the glyph where it was (responsive pass, Nov 26).
            className="shrink-0 text-[22px] leading-none text-black transition-opacity hover:opacity-60 max-lg:-mx-3.5 max-lg:-my-2.75 max-lg:px-3.5 max-lg:py-2.75"
          >
            ✕
          </button>
        </div>

        <div ref={bodyRef} className={bodyClassName}>
          {children}
        </div>

        {footer && (
          <div
            className={`flex h-16 shrink-0 items-center justify-center border-t border-black/15 bg-white px-6 sm:px-10 ${footerClassName}`}
          >
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** Standard red pager link used inside a PopupShell footer. */
export function PopupPagerButton({
  children,
  onClick,
  disabled,
  ariaLabel,
  // One size for every popup (Nov 20; Build / Media / View All were 15 / 18).
  className = "shrink-0 whitespace-nowrap font-grotesk text-[16px] lg:text-[21px]",
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      data-cursor="hover"
      className={`font-bold text-accent transition-opacity enabled:hover:opacity-70 disabled:opacity-30 ${className}`}
    >
      {children}
    </button>
  );
}

/**
 * Standard dots between the two pager buttons — the shared PagerDots (one
 * pager for every popup, the case-study / blog bars and the sliders; Fas, Nov 19
 * QA: "all next and previous pop-ups… use this modern style"; Xian, Nov 20: the
 * stick joins two dots and glides).
 */
export function PopupDots({
  count,
  active,
  onSelect,
  labelFor,
  className = "hidden sm:flex",
}: {
  count: number;
  active: number;
  onSelect: (index: number) => void;
  labelFor?: (index: number) => string;
  className?: string;
}) {
  return (
    <PagerDots
      className={className}
      count={count}
      active={active}
      onSelect={onSelect}
      labels={labelFor ? Array.from({ length: count }, (_, i) => labelFor(i)) : undefined}
    />
  );
}
