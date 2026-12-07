'use client'

import { useState, type ReactNode } from 'react'

import { SliderControls } from '@/components/PagerDots'
import { DRAG_X, useDragSlide } from '@/hooks/useDragSlide'

/**
 * Phones: one item at a time, paged with the shared `SliderControls` under the
 * media at the right edge (the motion-carousel position, Nov 20 rule). Every
 * item stays in the DOM, stacked in one grid cell, so the box keeps the
 * tallest item's height and nothing below jumps while paging.
 *
 * Used by the OC Links "Old vs New" band (Dec 1; Israel's END DESIGN phone
 * frame `42:31047`, Nov 27 audit B #8): one Before / After pair per page
 * instead of all three pairs stacked. Swipe (or mouse drag) pages too — the
 * pair leans after the finger and cross-fades (QA X4, Dec 6, `useDragSlide`).
 */
export function PhonePairSlider({
  items,
  tone = 'dark',
  className = '',
}: {
  items: { key: string; media: ReactNode; caption?: ReactNode }[]
  tone?: 'dark' | 'light'
  className?: string
}) {
  const [active, setActive] = useState(0)
  const n = items.length
  const go = (dir: 1 | -1) => setActive(i => (i + dir + n) % n)
  const { dragging, dragProps, dragClass } = useDragSlide({
    enabled: n > 1,
    onPrev: () => go(-1),
    onNext: () => go(1),
  })
  if (!n) return null
  const layer = (i: number) =>
    `[grid-area:1/1] transition-[opacity,visibility] duration-300 ${
      i === active ? 'visible opacity-100' : 'pointer-events-none invisible opacity-0'
    }`
  const hasCaption = items.some(it => it.caption)
  return (
    <div className={`w-full ${className}`}>
      <div className={`grid w-full ${dragClass}`} {...dragProps}>
        {items.map((it, i) => (
          <div
            key={it.key}
            aria-hidden={i !== active}
            className={layer(i)}
            // While dragging, the showing pair leans after the finger (a third
            // of the drag); on release it eases back as the cross-fade runs
            // (same 300 ms as the fade). At rest: no transform, as before.
            style={
              i === active && dragging
                ? { transform: `translateX(calc(${DRAG_X} * 0.3))`, transitionProperty: 'opacity, visibility' }
                : { transitionProperty: 'opacity, visibility, transform' }
            }
          >
            {it.media}
          </div>
        ))}
      </div>
      <SliderControls
        className="ml-auto mt-4"
        tone={tone}
        count={n}
        active={active}
        onPrev={() => go(-1)}
        onNext={() => go(1)}
        onSelect={setActive}
      />
      {hasCaption ? (
        <div className="grid w-full">
          {items.map((it, i) => (
            <div key={it.key} aria-hidden={i !== active} className={layer(i)}>
              {it.caption}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}
