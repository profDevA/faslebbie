'use client'

import {
  useRef,
  useState,
  type CSSProperties,
  type DragEvent as ReactDragEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'

/**
 * Drag / swipe to the next or previous slide (Fas, Dec 6 QA X4: "I should be
 * able to drag it… any of the slider… or you can go here [arrow] to the
 * next", like horizonx.so). One hook for every slider on the site; the feel is
 * the motion-poster carousel's (Design Interventions), which dragged first.
 *
 * - Mouse, pen and touch (pointer events). A press only turns into a drag once
 *   it moves `DRAG_SLOP` px sideways, so a plain click / tap still opens the
 *   lightbox or centres a side card. A drag never fires that click.
 * - While dragging, the element holding the handlers gets `--drag-x` (px): the
 *   slider adds it to its track / slide transform, so the slides follow the
 *   pointer without a React render per move. `dragging` is true meanwhile —
 *   turn the track's transition off with it.
 * - Release past `threshold` px (or a quick flick) → `onNext` (dragged left) /
 *   `onPrev` (dragged right); otherwise it springs back. The slider's own
 *   `go()` keeps its wrap / lock rules.
 * - `touch-action: pan-y` (`dragClass`): phones still scroll the page up and
 *   down; a mostly vertical move is never taken as a drag.
 */
const DRAG_SLOP = 6
const PAGE_THRESHOLD = 40
/** A flick pages from this distance … */
const FLICK_MIN = 12
/** … when it moves faster than this (px per ms) at release. */
const FLICK_SPEED = 0.45
/** Clicks right after a drag are swallowed for this long (ms). */
const CLICK_GUARD_MS = 350

type Press = {
  id: number
  x: number
  y: number
  active: boolean
  lastX: number
  lastT: number
  vx: number
}

export function useDragSlide({
  enabled,
  onPrev,
  onNext,
  canPrev = true,
  canNext = true,
  threshold = PAGE_THRESHOLD,
}: {
  /** False = no drag at all (one slide, or nothing to page). */
  enabled: boolean
  onPrev: () => void
  onNext: () => void
  /** False at a hard edge (no wrap): the drag gives a little, then springs back. */
  canPrev?: boolean
  canNext?: boolean
  threshold?: number
}) {
  const [dragging, setDragging] = useState(false)
  const press = useRef<Press | null>(null)
  const clickGuardUntil = useRef(0)

  const setDragX = (el: HTMLElement, dx: number) => {
    if (dx) el.style.setProperty('--drag-x', `${dx}px`)
    else el.style.removeProperty('--drag-x')
  }

  const finish = (e: ReactPointerEvent<HTMLElement>, cancelled: boolean) => {
    const p = press.current
    if (!p || e.pointerId !== p.id) return
    press.current = null
    if (!p.active) return
    const el = e.currentTarget
    try {
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
    } catch {
      /* already released */
    }
    setDragX(el, 0)
    setDragging(false)
    clickGuardUntil.current = performance.now() + CLICK_GUARD_MS
    if (cancelled) return
    const dx = e.clientX - p.x
    // A pause before letting go is not a flick.
    const vx = e.timeStamp - p.lastT < 80 ? p.vx : 0
    const next = dx <= -threshold || (dx <= -FLICK_MIN && vx < -FLICK_SPEED)
    const prev = dx >= threshold || (dx >= FLICK_MIN && vx > FLICK_SPEED)
    if (next && canNext) onNext()
    else if (prev && canPrev) onPrev()
  }

  const dragProps = {
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      if (!enabled || !e.isPrimary) return
      if (e.pointerType === 'mouse' && e.button !== 0) return
      press.current = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        active: false,
        lastX: e.clientX,
        lastT: e.timeStamp,
        vx: 0,
      }
    },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      const p = press.current
      if (!p || e.pointerId !== p.id) return
      if (!p.active && e.pointerType === 'mouse' && e.buttons === 0) {
        // The button came up outside the slider before it became a drag.
        press.current = null
        return
      }
      const dx = e.clientX - p.x
      const dy = e.clientY - p.y
      if (!p.active) {
        if (Math.abs(dx) < DRAG_SLOP && Math.abs(dy) < DRAG_SLOP) return
        if (Math.abs(dy) >= Math.abs(dx)) {
          // Up / down: the page scrolls (touch) or it was never a drag.
          press.current = null
          return
        }
        p.active = true
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          /* pointer already gone */
        }
        setDragging(true)
      }
      const dt = e.timeStamp - p.lastT
      if (dt > 0) p.vx = 0.8 * ((e.clientX - p.lastX) / dt) + 0.2 * p.vx
      p.lastX = e.clientX
      p.lastT = e.timeStamp
      const blocked = (dx > 0 && !canPrev) || (dx < 0 && !canNext)
      setDragX(e.currentTarget, blocked ? dx / 3 : dx)
    },
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => finish(e, false),
    onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => finish(e, true),
    // Only the slider's own capture: a touch starts implicitly captured by the
    // slide under the finger, and taking it over fires (and bubbles) the
    // slide's lostpointercapture.
    onLostPointerCapture: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.target === e.currentTarget) finish(e, true)
    },
    onClickCapture: (e: ReactMouseEvent<HTMLElement>) => {
      if (performance.now() < clickGuardUntil.current) {
        e.preventDefault()
        e.stopPropagation()
      }
    },
    // No ghost image / link drag on a mouse press over a slide.
    onDragStart: (e: ReactDragEvent<HTMLElement>) => {
      if (enabled) e.preventDefault()
    },
  }

  return {
    dragging,
    dragProps,
    /** touch-action pan-y + no text selection; grab cursor when it can drag. */
    dragClass: enabled ? 'touch-pan-y select-none cursor-grab active:cursor-grabbing' : '',
  }
}

/** The pointer offset inside a slider's transform (`0px` when not dragging). */
export const DRAG_X = 'var(--drag-x, 0px)'

/**
 * Sliders that cross-fade or swap one image in place (no track to move): while
 * dragging, the showing slide leans after the pointer (`factor` of the drag)
 * and eases back on release as the next one comes in. Not dragging = no
 * transform at all, so the resting look is unchanged. `fade` keeps the slider's
 * own opacity cross-fade (inline, so it replaces a transition class).
 */
export function dragLeanStyle({
  active,
  dragging,
  ms,
  fade = false,
  factor = 0.3,
}: {
  active: boolean
  dragging: boolean
  ms: number
  fade?: boolean
  factor?: number
}): CSSProperties {
  const leaning = active && dragging
  const transition = [
    fade ? `opacity ${ms}ms ease-in-out` : '',
    leaning ? '' : `transform ${ms}ms ease-out`,
  ]
    .filter(Boolean)
    .join(', ')
  return {
    transform: leaning ? `translateX(calc(${DRAG_X} * ${factor}))` : undefined,
    transition: transition || 'none',
  }
}
