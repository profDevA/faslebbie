'use client'

import { useState, type ReactNode } from 'react'

import { SliderControls } from '@/components/PagerDots'

/**
 * Phones: one item at a time, paged with the shared `SliderControls` under the
 * media at the right edge (the motion-carousel position, Nov 20 rule). Every
 * item stays in the DOM, stacked in one grid cell, so the box keeps the
 * tallest item's height and nothing below jumps while paging.
 *
 * Used by the OC Links "Old vs New" band (Dec 1; Israel's END DESIGN phone
 * frame `42:31047`, Nov 27 audit B #8): one Before / After pair per page
 * instead of all three pairs stacked.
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
  if (!n) return null
  const go = (dir: 1 | -1) => setActive(i => (i + dir + n) % n)
  const layer = (i: number) =>
    `[grid-area:1/1] transition-[opacity,visibility] duration-300 ${
      i === active ? 'visible opacity-100' : 'pointer-events-none invisible opacity-0'
    }`
  const hasCaption = items.some(it => it.caption)
  return (
    <div className={`w-full ${className}`}>
      <div className="grid w-full">
        {items.map((it, i) => (
          <div key={it.key} aria-hidden={i !== active} className={layer(i)}>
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
