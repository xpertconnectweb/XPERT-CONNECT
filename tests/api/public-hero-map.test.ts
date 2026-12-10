import { describe, expect, it, vi, beforeEach } from 'vitest'

/**
 * /api/public/hero-map feeds the Florida map in the home hero with real
 * professionals (the user's choice on 2026-12-10). The contract pinned
 * here: Florida only, accepting clinics only, no e2e rows, clinic points
 * rounded, and nothing a pin does not need: no phone, email, website or
 * street, which the directories hand out only through their lead form.
 */

const { cacheRegistrations } = vi.hoisted(() => ({
  cacheRegistrations: [] as { keys: unknown; options: unknown }[],
}))
vi.mock('next/cache', () => ({
  unstable_cache: (fn: unknown, keys: unknown, options: unknown) => {
    cacheRegistrations.push({ keys, options })
    return fn
  },
}))

vi.mock('@/lib/data', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/data')>()),
  getClinicsByState: vi.fn(),
}))

import { GET } from '@/app/api/public/hero-map/route'
import * as data from '@/lib/data'
import type { HeroMapData } from '@/types/hero-map'

const mocked = vi.mocked(data)

/** A decorated clinic with every field the data layer hands over, so a leak has something to leak. */
const clinic = (over: Record<string, unknown>) => ({
  id: 'c-1',
  name: 'Palm Spine & Rehab',
  address: '1 Clematis St, West Palm Beach, FL 33401',
  street: '1 Clematis St',
  lat: 26.712345,
  lng: -80.054321,
  phone: '(561) 555-0100',
  email: 'front@clinic.example',
  website: 'https://clinic.example',
  specialties: ['Chiropractic', 'Orthopedics'],
  available: true,
  city: 'West Palm Beach',
  state: 'FL',
  zipCode: '33401',
  county: 'Palm Beach',
  ...over,
})

const PHONE = /\(?\d{3}\)?[ .-]?\d{3}-\d{4}/
const FORBIDDEN = ['555-0100', 'front@clinic.example', 'clinic.example', 'Clematis']

beforeEach(() => {
  vi.clearAllMocks()
  mocked.getClinicsByState.mockResolvedValue([
    clinic({}),
    clinic({ id: 'c-2', name: 'Closed Clinic', available: false }),
    clinic({ id: 'e2e-123-c-abc', name: 'e2e-123-clinic' }),
    clinic({ id: 'c-3', name: 'Null Island', lat: 0, lng: 0 }),
    clinic({ id: 'c-4', name: 'Transposed', lat: -80.1, lng: 26.7 }),
    clinic({ id: 'c-5', name: 'No Specialty', specialties: [] }),
  ] as never)
})

async function feed(): Promise<{ res: Response; body: HeroMapData }> {
  const res = await GET()
  return { res, body: (await res.json()) as HeroMapData }
}

describe('GET /api/public/hero-map', () => {
  it('answers anyone, and lets the CDN keep it', async () => {
    const { res } = await feed()
    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toContain('s-maxage=3600')
    expect(mocked.getClinicsByState).toHaveBeenCalledWith('FL')
  })

  it('carries accepting Florida clinics only, never e2e rows or broken points', async () => {
    const { body } = await feed()
    expect(body.medical.map((r) => r[0])).toEqual(['c-1', 'c-5'])
  })

  it('labels a clinic by its first specialty, and rounds its point to about 0.7 mi', async () => {
    const { body } = await feed()
    expect(body.medical[0]).toEqual(['c-1', 'Palm Spine & Rehab', 'Chiropractic', 'West Palm Beach', 26.71, -80.05])
    expect(body.medical[1][2]).toBe('Medical clinic')
  })

  it('withholds phone, email, website and street in every list', async () => {
    const { body } = await feed()
    const text = JSON.stringify(body)
    for (const leak of FORBIDDEN) expect(text, leak).not.toContain(leak)
    expect(text).not.toMatch(PHONE)
    expect(text).not.toContain('http')
    for (const list of [body.medical, body.expert, body.bodyShop]) {
      for (const row of list) expect(row.length).toBeLessThanOrEqual(7)
    }
  })

  it('puts the experts and Florida body shops on the map, inside Florida', async () => {
    const { body } = await feed()
    expect(body.expert.length).toBeGreaterThan(50)
    expect(body.bodyShop.length).toBeGreaterThan(500)
    for (const [, , , , lat, lng] of [...body.expert, ...body.bodyShop]) {
      expect(lat).toBeGreaterThan(24.3)
      expect(lat).toBeLessThan(31.1)
      expect(lng).toBeGreaterThan(-87.7)
      expect(lng).toBeLessThan(-79.8)
    }
  })

  it("flags the client's featured shop and labels shops by kind, not by the chain again", async () => {
    const { body } = await feed()
    expect(body.bodyShop.filter((r) => r[6] === 1).map((r) => r[0])).toEqual(['fl-33478-15837-mercantile-court-prestige-creations-b'])
    expect(new Set(body.bodyShop.map((r) => r[2]))).toEqual(new Set(['Independent shop', 'Collision repair']))
  })

  it('serves empty lists uncached when the clinics cannot be read', async () => {
    mocked.getClinicsByState.mockResolvedValue([])
    const { res, body } = await feed()
    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(body).toEqual({ medical: [], expert: [], bodyShop: [] })
  })

  it('is cached under its own key, so a deploy never reads an old shape', () => {
    expect(cacheRegistrations).toContainEqual({
      keys: ['hero-map', expect.any(String)],
      options: { revalidate: 3600, tags: ['hero-map'] },
    })
  })
})
