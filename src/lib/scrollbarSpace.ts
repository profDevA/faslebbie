/**
 * Keeps the page from jumping sideways when a popup / drawer locks scrolling
 * (D2 R12, Dec 8). `body { overflow: hidden }` removes a classic (Windows)
 * scrollbar, so the page got ~15 px wider and the header / content shifted
 * right. Call this right BEFORE setting `body.style.overflow = "hidden"`: it
 * pads the body by the scrollbar's width while the lock is on, so the page
 * keeps its width. Full-window overlays (fixed inset-0) are unaffected.
 *
 * No-op where there is no scrollbar to lose: phones / Macs (overlay
 * scrollbars), Home while its intro hides the scrollbar, and case-study pages
 * on desktop (they scroll inside a panel, not the window). Nested locks
 * (a popup over a popup) count, so only the outermost one pads / restores.
 */
let locks = 0;
let prevPaddingRight = "";

export function keepScrollbarSpace(): () => void {
  const { body, documentElement } = document;
  if (locks === 0) {
    const scrollbar = window.innerWidth - documentElement.clientWidth;
    prevPaddingRight = body.style.paddingRight;
    if (scrollbar > 0) {
      const base = parseFloat(getComputedStyle(body).paddingRight) || 0;
      body.style.paddingRight = `${base + scrollbar}px`;
    }
  }
  locks += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    locks -= 1;
    if (locks === 0) body.style.paddingRight = prevPaddingRight;
  };
}
