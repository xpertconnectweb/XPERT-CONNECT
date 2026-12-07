'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Fades its children up when they scroll into view.
 *
 * It is an enhancement, never a gate, for the same reasons as `CountUp`:
 * the server renders the content visible, and it is hidden only after the
 * browser has confirmed three things: it can observe, the visitor has not
 * asked for reduced motion, and the element is still below the fold. A
 * crawler, a failed script or a reduced-motion setting all get the plain
 * page. Whatever is on screen at load is left alone, because snapping
 * visible content away to animate it back is worse than not animating.
 */
export function Reveal({
  as: Tag = 'div',
  delay = 0,
  className,
  children,
}: {
  as?: 'div' | 'li' | 'section' | 'article'
  /** Milliseconds, for staggering siblings. */
  delay?: number
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLElement | null>(null)
  const [state, setState] = useState<'static' | 'hidden' | 'shown'>('static')

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (el.getBoundingClientRect().top < window.innerHeight * 0.95) return

    setState('hidden')
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setState('shown')
        observer.disconnect()
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.08 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <Tag
      // The union of element types shares one ref shape.
      ref={ref as never}
      style={state === 'shown' && delay ? { transitionDelay: `${delay}ms` } : undefined}
      className={cn(
        state !== 'static' && 'transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
        state === 'hidden' && 'translate-y-7 opacity-0',
        className
      )}
    >
      {children}
    </Tag>
  )
}
