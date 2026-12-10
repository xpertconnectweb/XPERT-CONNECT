'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { haversineDistance } from '@/lib/map/geo'
import { lookupPlace, nearestPlace } from '@/lib/places/florida'
import { fold } from '@/lib/search/text'
import { EMPTY_HERO_MAP, type HeroMapData, type HeroMapRow } from '@/types/hero-map'
import type { AnchorKey, DemoKind } from './portal-demo'

/**
 * The engine behind the Florida map in the home hero.
 *
 * Until 2026-12-10 the hero showed a photograph of part of the state with
 * sample pins bunched in Palm Beach. The user asked for the whole of
 * Florida, interactive, with the real professionals on it: pick a type and
 * the nearest ones to the client appear, numbered, with a line to the
 * chosen one and its distance. Click anywhere in Florida and the client
 * moves there.
 *
 * Left alone it tours the state: the whole of Florida for a few beats,
 * then it flies to one city and walks through the nearest results, then
 * back out and on to the next city and the next type. Any deliberate
 * action hands it to the visitor for a while.
 */

export const RADIUS_MILES = 25
/** Numbered pins on the map, nearest first. */
export const SHOWN = 5
/** How many of those the tour walks through before moving on. */
const TOUR_PICKS = 3
const BEAT_MS = 2800
const STATE_BEATS = 2
const HOLD_AFTER_TOUCH_MS = 9000

/** Pensacola to the Keys, Jacksonville to the Gulf. */
export const FLORIDA_BOUNDS: [[number, number], [number, number]] = [
  [24.5, -87.6],
  [31.0, -80.0],
]

export const DATA_KEY: Record<DemoKind, keyof HeroMapData> = {
  Medical: 'medical',
  Expert: 'expert',
  'Body shop': 'bodyShop',
}

export interface Pro {
  id: string
  name: string
  tag: string
  city: string
  lat: number
  lng: number
  featured: boolean
}

export interface RankedPro extends Pro {
  /** 1 is the nearest to the client. */
  n: number
  miles: number
}

export interface ClientPoint {
  name: string
  lat: number
  lng: number
}

export function toPros(rows: readonly HeroMapRow[]): Pro[] {
  return rows.map(([id, name, tag, city, lat, lng, featured]) => ({ id, name, tag, city, lat, lng, featured: featured === 1 }))
}

/** How many are within the radius, and the nearest `take`, wherever they are. */
export function rankNear(
  pros: readonly Pro[],
  at: { lat: number; lng: number },
  take = SHOWN,
  radius = RADIUS_MILES
): { within: number; nearest: RankedPro[] } {
  let within = 0
  const measured = pros.map((p) => {
    const miles = haversineDistance(at.lat, at.lng, p.lat, p.lng)
    if (miles <= radius) within += 1
    return { ...p, miles }
  })
  measured.sort((a, b) => a.miles - b.miles || a.name.localeCompare(b.name))
  return { within, nearest: measured.slice(0, take).map((p, i) => ({ ...p, n: i + 1 })) }
}

/**
 * Screen positions, in pixels, that keep the numbered pins apart. Experts
 * and body shops sit at their ZIP's centre and clinics are rounded to
 * 0.01°, so in a busy city several share a point or nearly do. Each pin,
 * nearest first, keeps its own spot if it is free and otherwise steps out
 * on a spiral until it is `gap` pixels from every pin already placed.
 * Distances are still measured from the real points. `occupied` are spots
 * the pins must also keep clear of, such as the client's own marker.
 */
export function spreadPins(
  points: readonly [number, number][],
  gap = 28,
  occupied: readonly [number, number][] = []
): [number, number][] {
  const taken: [number, number][] = [...occupied]
  const placed: [number, number][] = []
  for (const [x, y] of points) {
    let px = x
    let py = y
    for (let k = 1; k <= 80 && taken.some(([ax, ay]) => Math.hypot(ax - px, ay - py) < gap); k++) {
      const angle = k * 2.4
      const r = 10 + k * 3
      px = x + Math.cos(angle) * r
      py = y + Math.sin(angle) * r
    }
    taken.push([px, py])
    placed.push([px, py])
  }
  return placed
}

/* ── The tour ─────────────────────────────────────────────────────────── */

interface TourStop {
  home: string
  work: string
  kind: DemoKind
}

/**
 * Around the state, Palm Beach to Pensacola, one type per stop, each with
 * a home and a workplace. Checked against the data on 2026-12-10: every
 * stop has at least five of its type within 25 miles of the home.
 */
export const TOUR: readonly TourStop[] = [
  { home: 'West Palm Beach', work: 'Boynton Beach', kind: 'Medical' },
  { home: 'Miami', work: 'Coral Gables', kind: 'Expert' },
  { home: 'Tampa', work: 'Brandon', kind: 'Body shop' },
  { home: 'Orlando', work: 'Kissimmee', kind: 'Medical' },
  { home: 'Jacksonville', work: 'Orange Park', kind: 'Expert' },
  { home: 'Fort Myers', work: 'Cape Coral', kind: 'Body shop' },
  { home: 'Pensacola', work: 'Gulf Breeze', kind: 'Medical' },
  { home: 'Tallahassee', work: 'Crawfordville', kind: 'Body shop' },
]

function town(name: string): ClientPoint {
  const place = lookupPlace(fold(name))
  // Every stop is a city the gazetteer knows; the fallback is West Palm Beach.
  return place ? { name: place.name, lat: place.lat, lng: place.lng } : { name: 'West Palm Beach', lat: 26.71, lng: -80.11 }
}

function stopAnchors(stop: TourStop): Record<AnchorKey, ClientPoint> {
  return { Home: town(stop.home), Work: town(stop.work) }
}

/* ── The hook ─────────────────────────────────────────────────────────── */

export type MapView = 'state' | 'area'

interface DemoState {
  kind: DemoKind
  active: AnchorKey
  anchors: Record<AnchorKey, ClientPoint>
  /** Rank of the selected professional, 0 being the nearest. */
  index: number
  view: MapView
  /** Bumped whenever the map should fit itself to `view` again. */
  viewSeq: number
  stop: number
  beats: number
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false
}

export function useFloridaDemo(enabled: boolean) {
  const [data, setData] = useState<HeroMapData | null>(null)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [state, setState] = useState<DemoState>(() => ({
    kind: TOUR[0].kind,
    active: 'Home',
    anchors: stopAnchors(TOUR[0]),
    index: 0,
    view: 'state',
    viewSeq: 0,
    stop: 0,
    beats: 0,
  }))
  const rootRef = useRef<HTMLDivElement | null>(null)
  const hovered = useRef(false)
  const onScreen = useRef(true)
  const holdUntil = useRef(0)
  const nearestCount = useRef(0)

  useEffect(() => setReducedMotion(prefersReducedMotion()), [])

  // The feed, once, and only where the map is shown.
  useEffect(() => {
    if (!enabled || data) return
    let cancelled = false
    fetch('/api/public/hero-map')
      .then((res) => (res.ok ? res.json() : EMPTY_HERO_MAP))
      .then((json: HeroMapData) => !cancelled && setData(json))
      .catch(() => !cancelled && setData(EMPTY_HERO_MAP))
    return () => {
      cancelled = true
    }
  }, [enabled, data])

  const pros = useMemo(() => (data ? toPros(data[DATA_KEY[state.kind]]) : []), [data, state.kind])
  const anchor = state.anchors[state.active]
  const { within, nearest } = useMemo(() => rankNear(pros, anchor), [pros, anchor])
  nearestCount.current = nearest.length
  const selected = nearest[Math.min(state.index, nearest.length - 1)]

  const touch = () => {
    holdUntil.current = Date.now() + HOLD_AFTER_TOUCH_MS
  }

  const pickKind = useCallback((kind: DemoKind) => {
    touch()
    setState((s) => (s.kind === kind ? s : { ...s, kind, index: 0, viewSeq: s.view === 'area' ? s.viewSeq + 1 : s.viewSeq }))
  }, [])

  const pickAnchor = useCallback((active: AnchorKey) => {
    touch()
    setState((s) => ({ ...s, active, index: 0, view: 'area', viewSeq: s.viewSeq + 1 }))
  }, [])

  const pickPlace = useCallback(
    (id: string) => {
      touch()
      const index = nearest.findIndex((p) => p.id === id)
      if (index >= 0) setState((s) => (s.index === index ? s : { ...s, index }))
    },
    [nearest]
  )

  /** A click on the map: the client moves to the nearest Florida town. */
  const moveClient = useCallback((lat: number, lng: number) => {
    const hit = nearestPlace(lat, lng)
    if (!hit) return
    touch()
    const point = { name: hit.place.name, lat: hit.place.lat, lng: hit.place.lng }
    setState((s) => ({ ...s, anchors: { ...s.anchors, [s.active]: point }, index: 0, view: 'area', viewSeq: s.viewSeq + 1 }))
  }, [])

  const showAll = useCallback(() => {
    touch()
    setState((s) => ({ ...s, view: 'state', viewSeq: s.viewSeq + 1, beats: 0 }))
  }, [])

  // The tour.
  useEffect(() => {
    if (!enabled || reducedMotion) return
    const el = rootRef.current
    let observer: IntersectionObserver | undefined
    if (el && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(([entry]) => (onScreen.current = entry.isIntersecting), { threshold: 0.25 })
      observer.observe(el)
    }
    const timer = window.setInterval(() => {
      if (hovered.current || !onScreen.current || document.hidden || Date.now() < holdUntil.current) return
      setState((s) => {
        if (s.view === 'state') {
          return s.beats + 1 >= STATE_BEATS
            ? { ...s, view: 'area', viewSeq: s.viewSeq + 1, index: 0, beats: 0 }
            : { ...s, beats: s.beats + 1 }
        }
        if (s.index + 1 < Math.min(TOUR_PICKS, nearestCount.current)) return { ...s, index: s.index + 1 }
        const stop = (s.stop + 1) % TOUR.length
        return {
          kind: TOUR[stop].kind,
          active: 'Home',
          anchors: stopAnchors(TOUR[stop]),
          index: 0,
          view: 'state',
          viewSeq: s.viewSeq + 1,
          stop,
          beats: 0,
        }
      })
    }, BEAT_MS)
    return () => {
      window.clearInterval(timer)
      observer?.disconnect()
    }
  }, [enabled, reducedMotion])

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
    loaded: data !== null,
    reducedMotion,
    kind: state.kind,
    active: state.active,
    anchor,
    pros,
    within,
    nearest,
    selected,
    view: state.view,
    viewSeq: state.viewSeq,
    pickKind,
    pickAnchor,
    pickPlace,
    moveClient,
    showAll,
  }
}
