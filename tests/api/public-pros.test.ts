import { describe, expect, it, vi, beforeEach } from 'vitest'
import { buildRequest, buildSupabaseChainMock, flushWaitUntil } from './_helpers'
import stored from '@/data/pros.json'

const sb = buildSupabaseChainMock({ data: null, error: null })

vi.mock('@/lib/supabase', () => ({
  supabaseAdmin: { from: (t: string) => sb.from(t) },
}))
vi.mock('@/lib/email', () => ({
  proInquiryEmail: vi.fn().mockResolvedValue(undefined),
}))

import { GET } from '@/app/api/public/pros/[category]/route'
import { POST } from '@/app/api/public/pros/[category]/[id]/inquiry/route'
import { getProSummary } from '@/lib/pros'
import { PRO_CATEGORIES, PRO_CATEGORY_IDS } from '@/lib/pro-categories'
import * as email from '@/lib/email'

const mockedEmail = vi.mocked(email)

interface Stored {
  id: string
  category: string
  name: string
  street: string
  city: string
  county: string
  zip: string
  phone: string
  website: string
  lat: number
  lng: number
}
const ROWS = stored as Stored[]
/** A real row from the published file, so the test follows the data. */
const PRO = ROWS.find((p) => p.website && p.street)!
const CONTACT_FIELDS = ['phone', 'website', 'street', 'address', 'email']
const VISITOR = { name: 'Ana Pérez', phone: '(305) 555-0199', email: 'ana@example.com' }
const feedParams = (category: string) => ({ params: Promise.resolve({ category }) })
const inquiryParams = (category: string, id: string) => ({ params: Promise.resolve({ category, id }) })

beforeEach(() => {
  vi.clearAllMocks()
  sb.reset({ data: null, error: null })
})

describe('the published data', () => {
  it('has rows, every one in a known category, in Florida, with a phone and a place', () => {
    expect(ROWS.length).toBeGreaterThan(0)
    for (const p of ROWS) {
      expect(PRO_CATEGORY_IDS, p.id).toContain(p.category)
      expect(p.phone, p.id).toMatch(/^\(\d{3}\) \d{3}-\d{4}$/)
      expect(p.lat, p.id).toBeGreaterThan(24.3)
      expect(p.lat, p.id).toBeLessThan(31.1)
      expect(p.lng, p.id).toBeGreaterThan(-87.7)
      expect(p.lng, p.id).toBeLessThan(-79.8)
      expect(p.county, p.id).not.toBe('')
    }
  })

  it('has unique ids', () => {
    expect(new Set(ROWS.map((p) => p.id)).size).toBe(ROWS.length)
  })
})

describe('GET /api/public/pros/[category]', () => {
  it('lists one category with name, specialty and place only', async () => {
    for (const category of PRO_CATEGORY_IDS) {
      const res = await GET(new Request('http://x'), feedParams(category))
      const body = (await res.json()) as Record<string, unknown>[]
      expect(body).toHaveLength(ROWS.filter((p) => p.category === category).length)
      for (const pro of body) {
        expect(pro.category).toBe(category)
        expect(Object.keys(pro).sort()).toEqual(
          ['category', 'city', 'county', 'id', 'lat', 'lng', 'name', 'specialty', 'state', 'zipCode'].sort()
        )
        for (const field of CONTACT_FIELDS) expect(pro).not.toHaveProperty(field)
      }
    }
  })

  it('never carries a phone number anywhere in the payload', async () => {
    for (const category of PRO_CATEGORY_IDS) {
      const text = JSON.stringify(await (await GET(new Request('http://x'), feedParams(category))).json())
      expect(text).not.toMatch(/\(\d{3}\) \d{3}-\d{4}/)
    }
  })

  it('404s an unknown category', async () => {
    const res = await GET(new Request('http://x'), feedParams('lawyers'))
    expect(res.status).toBe(404)
  })
})

describe('getProSummary', () => {
  it('counts the category and shows a stable sample without contact fields', () => {
    const category = PRO.category as (typeof PRO_CATEGORY_IDS)[number]
    const a = getProSummary(category, 9)
    expect(a.total).toBe(ROWS.filter((p) => p.category === category).length)
    expect(a.specialties.reduce((n, [, c]) => n + c, 0)).toBe(a.total)
    expect(getProSummary(category, 9).showcase.map((p) => p.id)).toEqual(a.showcase.map((p) => p.id))
    for (const p of a.showcase) for (const field of CONTACT_FIELDS) expect(p).not.toHaveProperty(field)
  })
})

describe('POST /api/public/pros/[category]/[id]/inquiry', () => {
  it('answers with the contact details', async () => {
    const res = await POST(buildRequest(VISITOR), inquiryParams(PRO.category, PRO.id))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.contact).toEqual({
      id: PRO.id,
      name: PRO.name,
      phone: PRO.phone,
      website: PRO.website,
      address: `${PRO.street}, ${PRO.city}, FL ${PRO.zip}`,
    })
    expect(res.headers.get('Cache-Control')).toBe('no-store')
  })

  it('records the lead under the directory it came from', async () => {
    await POST(buildRequest(VISITOR), inquiryParams(PRO.category, PRO.id))
    const insert = sb.calls.find((c) => c.method === 'insert')
    expect(insert).toBeDefined()
    const row = insert!.args[0] as Record<string, string>
    expect(row).toMatchObject({
      name: 'Ana Pérez',
      phone: '(305) 555-0199',
      email: 'ana@example.com',
      service: PRO_CATEGORIES[PRO.category as keyof typeof PRO_CATEGORIES].service,
    })
    expect(row.message).toContain(PRO.id)
  })

  it('emails the team the visitor and the listing', async () => {
    await POST(buildRequest(VISITOR), inquiryParams(PRO.category, PRO.id))
    await flushWaitUntil()
    expect(mockedEmail.proInquiryEmail).toHaveBeenCalledTimes(1)
    const [visitor, pro] = mockedEmail.proInquiryEmail.mock.calls[0]
    expect(visitor).toEqual(VISITOR)
    expect(pro).toMatchObject({ name: PRO.name, phone: PRO.phone })
  })

  it('404s a listing asked for under another category', async () => {
    const other = PRO_CATEGORY_IDS.find((c) => c !== PRO.category)!
    const res = await POST(buildRequest(VISITOR), inquiryParams(other, PRO.id))
    expect(res.status).toBe(404)
    expect(await res.json()).not.toHaveProperty('contact')
  })

  it('rejects a malformed email without revealing anything', async () => {
    const res = await POST(buildRequest({ ...VISITOR, email: 'ana@' }), inquiryParams(PRO.category, PRO.id))
    expect(res.status).toBe(400)
    expect(await res.json()).not.toHaveProperty('contact')
  })

  it('gives a bot that fills the honeypot nothing, and records nothing', async () => {
    const res = await POST(buildRequest({ ...VISITOR, company: 'Acme' }), inquiryParams(PRO.category, PRO.id))
    expect(await res.json()).toEqual({ ok: true })
    expect(sb.calls.some((c) => c.method === 'insert')).toBe(false)
    expect(mockedEmail.proInquiryEmail).not.toHaveBeenCalled()
  })
})
