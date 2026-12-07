'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { MapCard } from './MapCard'

/**
 * "How an attorney searches" on /for-attorneys: the client's map and four
 * numbered steps, joined up. The step that is lit decides what the map
 * shows (the address, the pins, the chosen provider, the request and its
 * status), and the walkthrough advances on its own until the visitor picks
 * a step, after which it is theirs.
 *
 * The four steps are real buttons with their full text always on the page;
 * the map is the illustration of whichever one is current.
 */

export interface SearchStep {
  title: string
  body: string
}

const STEP_MS = 5200

export function AttorneySearchSteps({ steps }: { steps: SearchStep[] }) {
  const [current, setCurrent] = useState(0)
  /** Autoplay runs only when motion is allowed and nobody has taken over. */
  const [auto, setAuto] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const paused = useRef(false)
  const onScreen = useRef(false)

  useEffect(() => {
    const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!reduced) setAuto(true)
  }, [])

  useEffect(() => {
    if (!auto) return
    const el = rootRef.current
    let observer: IntersectionObserver | undefined
    if (el && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(([entry]) => (onScreen.current = entry.isIntersecting), { threshold: 0.3 })
      observer.observe(el)
    } else {
      onScreen.current = true
    }
    const timer = window.setInterval(() => {
      if (paused.current || !onScreen.current || document.hidden) return
      setCurrent((c) => (c + 1) % steps.length)
    }, STEP_MS)
    return () => {
      window.clearInterval(timer)
      observer?.disconnect()
    }
  }, [auto, steps.length])

  const stage = (current + 1) as 1 | 2 | 3 | 4

  return (
    <div
      ref={rootRef}
      className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16"
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') paused.current = true
      }}
      onPointerLeave={() => {
        paused.current = false
      }}
    >
      <div className="relative">
        <div aria-hidden className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-gradient-to-br from-gold/25 via-transparent to-navy/10 blur-2xl" />
        <MapCard tall homeWork searchPlaceholder="Client address" cta="Send request" stage={stage} />
      </div>

      <ol className="space-y-3">
        {steps.map((s, i) => {
          const on = i === current
          return (
            <li key={s.title}>
              <button
                type="button"
                aria-current={on ? 'step' : undefined}
                onClick={() => {
                  setAuto(false)
                  setCurrent(i)
                }}
                className={cn(
                  'group relative flex w-full gap-5 overflow-hidden rounded-2xl p-5 text-left transition-all duration-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold',
                  on ? 'bg-white shadow-lift ring-1 ring-navy/[0.05]' : 'hover:bg-white/70'
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-heading text-lg font-extrabold transition-all duration-500',
                    on
                      ? 'bg-gradient-to-br from-navy-light to-navy-dark text-gold-light shadow-lg shadow-navy/30 ring-4 ring-gold/25'
                      : 'bg-navy/[0.07] text-navy/60 group-hover:bg-gold/20 group-hover:text-navy'
                  )}
                >
                  {i + 1}
                </span>
                <span className="block">
                  <span className={cn('mb-1.5 block font-heading text-lg font-bold leading-snug transition-colors lg:text-xl', on ? 'text-navy' : 'text-navy/80')}>
                    {s.title}
                  </span>
                  <span className="block leading-relaxed text-gray-600">{s.body}</span>
                </span>
                {/* Time left on this step, while the walkthrough runs itself. */}
                {on && auto && (
                  <span aria-hidden className="absolute inset-x-0 bottom-0 h-[3px] bg-gold/15">
                    <span
                      key={current}
                      className="block h-full origin-left animate-progress bg-gradient-to-r from-gold to-gold-light"
                      style={{ animationDuration: `${STEP_MS}ms` }}
                    />
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
