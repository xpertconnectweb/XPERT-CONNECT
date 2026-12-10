import { describe, expect, it } from 'vitest'
import { FLORIDA_BOUNDS, RADIUS_MILES, TOUR, rankNear, spreadPins, toPros, type Pro } from '@/components/marketing/florida-demo'
import { lookupPlace, nearestPlace } from '@/lib/places/florida'
import { fold } from '@/lib/search/text'
import type { HeroMapRow } from '@/types/hero-map'

/** The home hero's Florida map: ranking, pin spreading, the tour, the click-to-move lookup. */

const WPB = { lat: 26.71026, lng: -80.10951 }
const pro = (id: string, lat: number, lng: number, name = id): Pro => ({ id, name, tag: 'Orthopedics', city: 'X', lat, lng, featured: false })

describe('toPros', () => {
  it('reads the feed tuples, featured only where flagged', () => {
    const rows: HeroMapRow[] = [
      ['a', 'Alpha', 'Orthopedics', 'Miami', 25.76, -80.19],
      ['b', 'Beta', 'Independent shop', 'Jupiter', 26.93, -80.09, 1],
    ]
    expect(toPros(rows)).toEqual([
      { id: 'a', name: 'Alpha', tag: 'Orthopedics', city: 'Miami', lat: 25.76, lng: -80.19, featured: false },
      { id: 'b', name: 'Beta', tag: 'Independent shop', city: 'Jupiter', lat: 26.93, lng: -80.09, featured: true },
    ])
  })
})

describe('rankNear', () => {
  const pros = [
    pro('far', 30.44, -84.28), // Tallahassee, ~350 mi
    pro('boynton', 26.526, -80.114), // ~12.7 mi
    pro('lake-worth', 26.617, -80.072), // ~6.9 mi
    pro('next-door', 26.715, -80.105), // well under a mile
    pro('boca', 26.36, -80.09), // ~24 mi
    pro('lauderdale', 26.12, -80.14), // ~41 mi
  ]

  it('numbers the nearest first and counts only those inside the radius', () => {
    const { within, nearest } = rankNear(pros, WPB, 3)
    expect(nearest.map((p) => p.id)).toEqual(['next-door', 'lake-worth', 'boynton'])
    expect(nearest.map((p) => p.n)).toEqual([1, 2, 3])
    expect(within).toBe(4)
    expect(nearest[1].miles).toBeGreaterThan(6)
    expect(nearest[1].miles).toBeLessThan(8)
  })

  it('still shows the nearest when nothing is inside the radius', () => {
    const { within, nearest } = rankNear([pros[0]], WPB)
    expect(within).toBe(0)
    expect(nearest).toHaveLength(1)
    expect(nearest[0].miles).toBeGreaterThan(RADIUS_MILES)
  })

  it('breaks distance ties by name, so the order never flickers', () => {
    const { nearest } = rankNear([pro('2', 26.8, -80.1, 'Zeta'), pro('1', 26.8, -80.1, 'Alpha')], WPB)
    expect(nearest.map((p) => p.name)).toEqual(['Alpha', 'Zeta'])
  })
})

describe('spreadPins', () => {
  const apart = (pts: [number, number][], gap: number) =>
    pts.every((a, i) => pts.every((b, j) => i === j || Math.hypot(a[0] - b[0], a[1] - b[1]) >= gap - 1e-9))

  it('leaves pins that are already apart where they are', () => {
    const pts: [number, number][] = [
      [0, 0],
      [100, 0],
      [0, 100],
    ]
    expect(spreadPins(pts)).toEqual(pts)
  })

  it('steps pins on the same point apart, the nearest keeping its spot', () => {
    const same: [number, number][] = Array.from({ length: 5 }, () => [200, 200] as [number, number])
    const out = spreadPins(same, 28)
    expect(out[0]).toEqual([200, 200])
    expect(apart(out, 28)).toBe(true)
  })

  it('keeps clear of occupied spots such as the client', () => {
    const out = spreadPins([[50, 50]], 28, [[50, 50]])
    expect(Math.hypot(out[0][0] - 50, out[0][1] - 50)).toBeGreaterThanOrEqual(28)
  })
})

describe('the tour', () => {
  it('stops only in towns the gazetteer knows, all inside the map', () => {
    const [[south, west], [north, east]] = FLORIDA_BOUNDS
    for (const stop of TOUR) {
      for (const name of [stop.home, stop.work]) {
        const place = lookupPlace(fold(name))
        expect(place, name).not.toBeNull()
        expect(place!.lat).toBeGreaterThan(south)
        expect(place!.lat).toBeLessThan(north)
        expect(place!.lng).toBeGreaterThan(west)
        expect(place!.lng).toBeLessThan(east)
      }
    }
  })

  it('shows every type', () => {
    expect(new Set(TOUR.map((s) => s.kind))).toEqual(new Set(['Medical', 'Expert', 'Body shop']))
  })
})

describe('nearestPlace', () => {
  it('names the town under a click', () => {
    expect(nearestPlace(26.711, -80.11)?.place.name).toBe('West Palm Beach')
    expect(nearestPlace(30.45, -84.27)?.place.name).toBe('Tallahassee')
  })

  it('prefers a real town within reach over a nearer hamlet', () => {
    const hit = nearestPlace(26.71, -80.11)
    expect(hit?.place.points).toBeGreaterThanOrEqual(2000)
  })

  it('answers nothing far out at sea or outside Florida', () => {
    expect(nearestPlace(27.0, -84.6)).toBeNull() // middle of the Gulf
    expect(nearestPlace(33.75, -84.39)).toBeNull() // Atlanta
  })
})
