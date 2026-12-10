import 'server-only'
import { getPublicDirectoryListings } from '@/lib/directory-summary'
import { getBodyShopListings } from '@/lib/body-shops'
import { getProListings } from '@/lib/pros'
import { haversineDistance } from '@/lib/map/geo'
import { lookupPlace } from '@/lib/places/florida'
import { lookupZip } from '@/lib/places/zips'
import { fold } from '@/lib/search/text'
import { isFeaturedFirm } from '@/lib/directory-featured'
import { isFeaturedBodyShop } from '@/lib/body-shop-featured'
import { DIRECTORY_CATEGORIES, type DirectoryCategoryId } from '@/lib/site-nav'

/**
 * The directory hub's view across all six categories: what is near a
 * point, and a sample of each at rest.
 *
 * One shape for every category, carrying only what a public listing may
 * show (name, place, one tag). Contact details stay behind each
 * directory's own "Get information" endpoint.
 *
 * Coordinates: the lawyers carry their geocoded ones; body shops and the
 * four professional directories are placed by ZIP centroid, else by city.
 * Florida only, as the hub says ("Search Florida professionals"); a point
 * outside Florida's box is treated as unknown rather than trusted (some
 * geocodes store lat and lng the wrong way round).
 */

export interface HubItem {
  id: string
  category: DirectoryCategoryId
  name: string
  city: string
  county: string
  /** Practice area, kind of shop or specialty. */
  tag: string
  lat: number
  lng: number
  /** Miles from the searched point, when there is one. */
  miles?: number
  /** The client's featured firm or shop, labelled wherever it is listed. */
  featured?: boolean
}

export interface HubCategoryResult {
  /** Within the radius when searching; the whole category at rest. */
  count: number
  items: HubItem[]
}

export type HubResults = Record<DirectoryCategoryId, HubCategoryResult>

/** Exported for the home map's feed (`hero-map.ts`), which places the same rows. */
export const inFlorida = (lat: number, lng: number) => lat > 24.3 && lat < 31.1 && lng > -87.7 && lng < -79.8

export function placeOf(zip: string | null | undefined, city: string | null | undefined, county?: string | null) {
  const z = lookupZip(zip)
  if (z) return { lat: z.lat, lng: z.lng }
  const p = city ? lookupPlace(fold(city), county) : null
  return p ? { lat: p.lat, lng: p.lng } : null
}

async function allItems(): Promise<HubItem[]> {
  const out: HubItem[] = []

  // Lawyers come from Supabase through the tag-cached feed; a failure
  // leaves the category empty rather than failing the page.
  try {
    for (const f of await getPublicDirectoryListings()) {
      const here = inFlorida(f.lat, f.lng) ? { lat: f.lat, lng: f.lng } : placeOf(f.zipCode, f.city, f.county)
      if (!here) continue
      out.push({
        id: f.id,
        category: 'attorneys',
        name: f.name,
        city: f.city ?? '',
        county: f.county ?? '',
        tag: f.practiceAreas[0] ?? 'Attorney',
        featured: isFeaturedFirm(f.id) || undefined,
        ...here,
      })
    }
  } catch (err) {
    console.error('Hub: lawyers unavailable', err)
  }

  for (const s of getBodyShopListings()) {
    if (s.state !== 'FL') continue
    const here = placeOf(s.zipCode, s.city, s.county)
    if (!here) continue
    out.push({
      id: s.id,
      category: 'body-shops',
      name: s.name,
      city: s.city,
      county: s.county,
      tag: s.kind,
      featured: isFeaturedBodyShop(s.id) || undefined,
      ...here,
    })
  }

  for (const p of getProListings()) {
    const here = p.lat && p.lng ? { lat: p.lat, lng: p.lng } : placeOf(p.zipCode, p.city, p.county)
    if (!here) continue
    out.push({ id: p.id, category: p.category, name: p.name, city: p.city, county: p.county, tag: p.specialty, ...here })
  }
  return out
}

function emptyResults(): HubResults {
  return Object.fromEntries(DIRECTORY_CATEGORIES.map((c) => [c.id, { count: 0, items: [] }])) as unknown as HubResults
}

/** Everything within `miles` of a point, nearest first, `per` per category. */
export async function nearbyResults(lat: number, lng: number, miles: number, per = 6): Promise<HubResults> {
  const results = emptyResults()
  const within = new Map<DirectoryCategoryId, HubItem[]>()
  for (const item of await allItems()) {
    const d = haversineDistance(lat, lng, item.lat, item.lng)
    if (d > miles) continue
    const list = within.get(item.category) ?? []
    list.push({ ...item, miles: Math.round(d * 10) / 10 })
    within.set(item.category, list)
  }
  within.forEach((list, category) => {
    list.sort((a, b) => (a.miles ?? 0) - (b.miles ?? 0) || a.name.localeCompare(b.name))
    results[category] = { count: list.length, items: list.slice(0, per) }
  })
  return results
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

const isFeatured = (item: HubItem) => Boolean(item.featured)

/**
 * The 176 legacy lawyer rows (ids `l-001`..`l-176`, three digits) were never
 * verified, and some carry a doubled name ("The Law Office of The Law
 * Offices of…"). They stay searchable, but the sample a visitor sees at
 * rest is drawn from the verified firms.
 */
const isLegacyLawyer = (item: HubItem) => item.category === 'attorneys' && /^l-\d{3}$/.test(item.id)

/**
 * At rest: a sample of each category, the client's featured firm and
 * featured shop first (the rule every directory list follows), then one
 * listing per county until the sample is full.
 */
export async function hubSample(per = 6): Promise<HubResults> {
  const results = emptyResults()
  const byCat = new Map<DirectoryCategoryId, HubItem[]>()
  for (const item of await allItems()) byCat.set(item.category, [...(byCat.get(item.category) ?? []), item])
  byCat.forEach((list, category) => {
    const ordered = [...list].sort(
      (a, b) =>
        Number(isFeatured(b)) - Number(isFeatured(a)) ||
        Number(isLegacyLawyer(a)) - Number(isLegacyLawyer(b)) ||
        hash(a.id) - hash(b.id)
    )
    const chosen: HubItem[] = []
    const seen = new Set<string>()
    for (const item of ordered) {
      if (chosen.length >= per) break
      if (seen.has(item.county)) continue
      chosen.push(item)
      seen.add(item.county)
    }
    for (const item of ordered) {
      if (chosen.length >= per) break
      if (!chosen.includes(item)) chosen.push(item)
    }
    results[category] = { count: list.length, items: chosen }
  })
  return results
}
