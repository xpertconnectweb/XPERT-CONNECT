'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'

/**
 * The small engine behind the portal pictures on the marketing pages.
 *
 * The pictures were still images; on 2026-12-07 the client asked for the
 * pages to feel interactive. They now behave like the portal they depict:
 * pick what you are looking for, switch the client between home and work,
 * and the professionals are re-ranked by distance from that point, nearest
 * first. Left alone, the picture walks through its own results.
 *
 * Everything here is sample data drawn for the illustration (generic
 * practice names, no real businesses), and the pictures stay hidden from
 * assistive technology: the page's own text says what the portal does.
 */

export const DEMO_KINDS = ['Medical', 'Expert', 'Body shop'] as const
export type DemoKind = (typeof DEMO_KINDS)[number]
export type AnchorKey = 'Home' | 'Work'

export interface DemoPlace {
  id: string
  kind: DemoKind
  /** Percent of the map's width and height. */
  x: number
  y: number
  name: string
  specialty: string
}

export interface DemoAnchor {
  key: AnchorKey
  x: number
  y: number
  address: string
}

export interface DemoMap {
  places: DemoPlace[]
  anchors: DemoAnchor[]
  /** Miles covered by one percent of the map's width, and of its height. */
  milesPerX: number
  milesPerY: number
}

export interface RankedPlace extends DemoPlace {
  /** 1 is the nearest to the client. */
  n: number
  miles: number
}

export function rankPlaces(map: DemoMap, kind: DemoKind, anchor: DemoAnchor): RankedPlace[] {
  return map.places
    .filter((p) => p.kind === kind)
    .map((p) => ({ ...p, miles: Math.hypot((p.x - anchor.x) * map.milesPerX, (p.y - anchor.y) * map.milesPerY) }))
    .sort((a, b) => a.miles - b.miles)
    .map((p, i) => ({ ...p, n: i + 1 }))
}

interface DemoState {
  kind: DemoKind
  anchorKey: AnchorKey
  /** Rank of the selected place, 0 being the nearest. */
  index: number
  /** Id of the place a request was sent to, until the selection changes. */
  sentId: string | null
}

const HOLD_AFTER_TOUCH_MS = 9000

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false
}

export function usePortalDemo(map: DemoMap, options: { autoplay?: boolean; intervalMs?: number; cycleKinds?: boolean } = {}) {
  const { autoplay = true, intervalMs = 2600, cycleKinds = true } = options
  const [state, setState] = useState<DemoState>({ kind: 'Medical', anchorKey: 'Home', index: 0, sentId: null })
  const rootRef = useRef<HTMLDivElement | null>(null)
  const hovered = useRef(false)
  const onScreen = useRef(true)
  const holdUntil = useRef(0)

  const anchor = map.anchors.find((a) => a.key === state.anchorKey) ?? map.anchors[0]
  const ranked = useMemo(() => rankPlaces(map, state.kind, anchor), [map, state.kind, anchor])
  const selected = ranked[Math.min(state.index, ranked.length - 1)]

  /** Any deliberate action hands the picture to the visitor for a while. */
  const touch = () => {
    holdUntil.current = Date.now() + HOLD_AFTER_TOUCH_MS
  }

  const pickKind = useCallback((kind: DemoKind) => {
    touch()
    setState((s) => (s.kind === kind ? s : { ...s, kind, index: 0, sentId: null }))
  }, [])

  const pickAnchor = useCallback((anchorKey: AnchorKey) => {
    touch()
    setState((s) => (s.anchorKey === anchorKey ? s : { ...s, anchorKey, index: 0, sentId: null }))
  }, [])

  const pickPlace = useCallback(
    (id: string) => {
      touch()
      const index = ranked.findIndex((p) => p.id === id)
      if (index >= 0) setState((s) => (s.index === index ? s : { ...s, index, sentId: null }))
    },
    [ranked]
  )

  const send = useCallback(() => {
    touch()
    if (selected) setState((s) => ({ ...s, sentId: selected.id }))
  }, [selected])

  useEffect(() => {
    if (!autoplay || prefersReducedMotion()) return
    const el = rootRef.current
    let observer: IntersectionObserver | undefined
    if (el && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(([entry]) => (onScreen.current = entry.isIntersecting), { threshold: 0.25 })
      observer.observe(el)
    }
    const timer = window.setInterval(() => {
      if (hovered.current || !onScreen.current || document.hidden || Date.now() < holdUntil.current) return
      setState((s) => {
        const count = map.places.filter((p) => p.kind === s.kind).length
        if (s.index + 1 < count) return { ...s, index: s.index + 1, sentId: null }
        if (!cycleKinds) return { ...s, index: 0, sentId: null }
        const next = DEMO_KINDS[(DEMO_KINDS.indexOf(s.kind) + 1) % DEMO_KINDS.length]
        return { ...s, kind: next, index: 0, sentId: null }
      })
    }, intervalMs)
    return () => {
      window.clearInterval(timer)
      observer?.disconnect()
    }
  }, [autoplay, intervalMs, cycleKinds, map])

  const rootProps = {
    ref: rootRef,
    onPointerEnter: (e: PointerEvent) => {
      if (e.pointerType === 'mouse') hovered.current = true
    },
    onPointerLeave: () => {
      hovered.current = false
    },
  }

  return {
    rootProps,
    kind: state.kind,
    anchor,
    ranked,
    selected,
    sent: Boolean(selected && state.sentId === selected.id),
    pickKind,
    pickAnchor,
    pickPlace,
    send,
  }
}

/**
 * The portal's real lifecycle (src/lib/referral-status.ts). The pictures
 * walk it one step at a time and start over, so "track every update"
 * is something the visitor sees happen.
 */
export const DEMO_STATUSES = ['Received', 'Scheduled', 'MRI', 'Specialist', 'Final MMI'] as const

export function useStatusWalk(restartKey: unknown, options: { start?: number; stepMs?: number; active?: boolean } = {}) {
  const { start = 2, stepMs = 1900, active = true } = options
  const [done, setDone] = useState(start)

  useEffect(() => {
    setDone(start)
    if (!active || prefersReducedMotion()) return
    const total = DEMO_STATUSES.length
    const timer = window.setInterval(() => {
      if (document.hidden) return
      // Two extra beats on the finished list before it starts over.
      setDone((d) => (d >= total + 2 ? 1 : d + 1))
    }, stepMs)
    return () => window.clearInterval(timer)
  }, [restartKey, start, stepMs, active])

  return Math.min(done, DEMO_STATUSES.length)
}

/* ── The two maps ─────────────────────────────────────────────────────── */

/**
 * The drawn street map of `MapCard`. The search ring is 62% of the card's
 * width and stands for five miles around the client.
 */
export const STREET_MAP: DemoMap = {
  milesPerX: 0.16,
  milesPerY: 0.14,
  anchors: [
    { key: 'Home', x: 50, y: 58, address: 'West Palm Beach, FL 33401' },
    { key: 'Work', x: 37, y: 52, address: 'Boynton Beach, FL 33435' },
  ],
  places: [
    { id: 'm1', kind: 'Medical', x: 66, y: 46, name: 'Orthopedic & spine clinic', specialty: 'Orthopedics' },
    { id: 'm2', kind: 'Medical', x: 30, y: 44, name: 'Spine & rehab center', specialty: 'Chiropractic' },
    { id: 'm3', kind: 'Medical', x: 79, y: 63, name: 'Imaging & MRI center', specialty: 'Diagnostic imaging' },
    { id: 'm4', kind: 'Medical', x: 24, y: 65, name: 'Pain management clinic', specialty: 'Pain management' },
    { id: 'm5', kind: 'Medical', x: 57, y: 66, name: 'Physical therapy center', specialty: 'Physical therapy' },
    { id: 'e1', kind: 'Expert', x: 42, y: 42, name: 'Accident reconstruction', specialty: 'Engineering expert' },
    { id: 'e2', kind: 'Expert', x: 73, y: 54, name: 'Life care planning', specialty: 'Life care planner' },
    { id: 'e3', kind: 'Expert', x: 20, y: 56, name: 'Biomechanics consulting', specialty: 'Biomechanical engineer' },
    { id: 'e4', kind: 'Expert', x: 62, y: 65, name: 'Vocational evaluation', specialty: 'Vocational expert' },
    { id: 'b1', kind: 'Body shop', x: 60, y: 42, name: 'Collision repair center', specialty: 'Collision repair' },
    { id: 'b2', kind: 'Body shop', x: 28, y: 60, name: 'Auto body & paint', specialty: 'Paint and body' },
    { id: 'b3', kind: 'Body shop', x: 82, y: 50, name: 'Certified collision shop', specialty: 'OEM certified' },
    { id: 'b4', kind: 'Body shop', x: 44, y: 66, name: 'Frame & dent repair', specialty: 'Frame repair' },
    { id: 'b5', kind: 'Body shop', x: 72, y: 65, name: 'Glass & body works', specialty: 'Auto glass' },
  ],
}

/**
 * The home hero's map, /images/hero-map-florida.jpg (637×736, OSM zoom 8,
 * lon −83.05…−79.55, lat 25.25…28.85). Positions are percentages of that
 * image, computed from each town's coordinates with the same Web Mercator
 * maths that cut it; one percent is about 2.16 miles across and 2.49 down.
 * The client lives in West Palm Beach and works in Boynton Beach; every
 * pin is a town in Palm Beach County, west of the coast so none lands in
 * the sea.
 */
export const FLORIDA_MAP: DemoMap = {
  milesPerX: 2.16,
  milesPerY: 2.49,
  anchors: [
    { key: 'Home', x: 85.6, y: 59.7, address: 'West Palm Beach, FL 33401' },
    { key: 'Work', x: 84.6, y: 64.8, address: 'Boynton Beach, FL 33435' },
  ],
  places: [
    { id: 'm1', kind: 'Medical', x: 83.6, y: 62.2, name: 'Orthopedic & spine clinic', specialty: 'Orthopedics' }, // Greenacres
    { id: 'm2', kind: 'Medical', x: 83.2, y: 56.7, name: 'Imaging & MRI center', specialty: 'Diagnostic imaging' }, // Palm Beach Gardens
    { id: 'm3', kind: 'Medical', x: 80.6, y: 59.9, name: 'Spine & rehab center', specialty: 'Chiropractic' }, // Royal Palm Beach
    { id: 'm4', kind: 'Medical', x: 84.5, y: 53.6, name: 'Pain management clinic', specialty: 'Pain management' }, // Jupiter
    { id: 'm5', kind: 'Medical', x: 83.5, y: 69.3, name: 'Physical therapy center', specialty: 'Physical therapy' }, // Boca Raton
    { id: 'e1', kind: 'Expert', x: 79.5, y: 61.6, name: 'Accident reconstruction', specialty: 'Engineering expert' }, // Wellington
    { id: 'e2', kind: 'Expert', x: 84.3, y: 70.7, name: 'Life care planning', specialty: 'Life care planner' }, // Deerfield Beach
    { id: 'e3', kind: 'Expert', x: 82.0, y: 55.0, name: 'Biomechanics consulting', specialty: 'Biomechanical engineer' }, // Jupiter Farms
    { id: 'e4', kind: 'Expert', x: 82.2, y: 63.8, name: 'Vocational evaluation', specialty: 'Vocational expert' }, // west of Lantana
    { id: 'b1', kind: 'Body shop', x: 85.4, y: 62.6, name: 'Collision repair center', specialty: 'Collision repair' }, // Lake Worth
    { id: 'b2', kind: 'Body shop', x: 78.6, y: 58.2, name: 'Auto body & paint', specialty: 'Paint and body' }, // Loxahatchee
    { id: 'b3', kind: 'Body shop', x: 82.1, y: 57.9, name: 'Certified collision shop', specialty: 'OEM certified' }, // The Acreage
    { id: 'b4', kind: 'Body shop', x: 82.4, y: 66.8, name: 'Frame & dent repair', specialty: 'Frame repair' }, // west of Delray Beach
  ],
}
