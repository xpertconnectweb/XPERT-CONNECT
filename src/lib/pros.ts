import 'server-only'
import pros from '@/data/pros.json'
import type { ProCategoryId, ProContact, ProListing } from '@/types/pros'
import { isProCategory } from '@/lib/pro-categories'

/**
 * The data of the four professional directories (experts, nurse record
 * reviewers, realtors, insurance agents).
 *
 * A static snapshot, `src/data/pros.json`, written by
 * `scripts/pros/publish.ts` from the research in `data/pros/`: only rows
 * confirmed against the business's own website, a brand's office locator,
 * a state license record or a professional association, as the body shops
 * were. No table behind it; the data changes when the script runs again
 * and the site is deployed.
 *
 * `server-only` is load-bearing: the file holds every phone, website and
 * street address, which the public listing withholds.
 */

interface StoredPro {
  id: string
  category: string
  name: string
  specialty: string
  street: string
  city: string
  county: string
  state: string
  zip: string
  phone: string
  website: string
  lat: number
  lng: number
}

const STORED: readonly StoredPro[] = (pros as StoredPro[]).filter(
  (p) => isProCategory(p.category) && p.state === 'FL' && p.phone.trim() !== ''
)

const BY_ID: ReadonlyMap<string, StoredPro> = new Map(STORED.map((p) => [p.id, p]))

/** Built field by field: a field added to the JSON stays private until it is named here. */
function toListing(p: StoredPro): ProListing {
  return {
    id: p.id,
    category: p.category as ProCategoryId,
    name: p.name,
    specialty: p.specialty,
    city: p.city,
    county: p.county,
    state: 'FL',
    zipCode: p.zip,
    lat: p.lat || 0,
    lng: p.lng || 0,
  }
}

function toContact(p: StoredPro): ProContact {
  return {
    id: p.id,
    name: p.name,
    phone: p.phone,
    website: p.website || undefined,
    address: [p.street, p.city, `FL ${p.zip}`.trim()].filter(Boolean).join(', '),
  }
}

const LISTINGS: readonly ProListing[] = STORED.map(toListing)

export function getProListings(category?: ProCategoryId): ProListing[] {
  return category ? LISTINGS.filter((p) => p.category === category) : [...LISTINGS]
}

export function getProById(id: string): { listing: ProListing; contact: ProContact } | undefined {
  const p = BY_ID.get(id)
  if (!p) return undefined
  return { listing: toListing(p), contact: toContact(p) }
}

export function countProsByCategory(): Map<ProCategoryId, number> {
  const counts = new Map<ProCategoryId, number>()
  for (const p of LISTINGS) counts.set(p.category, (counts.get(p.category) ?? 0) + 1)
  return counts
}

/** A stable shuffle key, so the sample is the same on every render. */
function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/**
 * The rows rendered at rest: one per specialty in turn, each preferring a
 * county not yet shown, so the sample describes the whole directory rather
 * than nine offices from the lowest ZIP codes.
 */
export function pickProShowcase(listings: readonly ProListing[], n: number): ProListing[] {
  const ordered = [...listings].sort((a, b) => hash(a.id) - hash(b.id) || a.id.localeCompare(b.id))
  const specialties = Array.from(new Set(ordered.map((p) => p.specialty)))
  const chosen: ProListing[] = []
  const taken = new Set<string>()
  const seenCounty = new Set<string>()
  for (let round = 0; chosen.length < n && round < n; round++) {
    for (const s of specialties) {
      if (chosen.length >= n) break
      const pick =
        ordered.find((p) => !taken.has(p.id) && p.specialty === s && !seenCounty.has(p.county)) ??
        ordered.find((p) => !taken.has(p.id) && p.specialty === s)
      if (!pick) continue
      chosen.push(pick)
      taken.add(pick.id)
      seenCounty.add(pick.county)
    }
  }
  return chosen
}

export interface ProSummary {
  showcase: ProListing[]
  /** [specialty, count], busiest first. */
  specialties: [string, number][]
  counties: string[]
  total: number
}

export function getProSummary(category: ProCategoryId, showcaseSize = 24): ProSummary {
  const rows = getProListings(category)
  const counts = new Map<string, number>()
  const counties = new Set<string>()
  for (const p of rows) {
    counts.set(p.specialty, (counts.get(p.specialty) ?? 0) + 1)
    if (p.county) counties.add(p.county)
  }
  return {
    showcase: pickProShowcase(rows, showcaseSize),
    specialties: Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
    counties: Array.from(counties).sort(),
    total: rows.length,
  }
}
