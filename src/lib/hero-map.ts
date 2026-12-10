import 'server-only'
import { unstable_cache } from 'next/cache'
import { getClinicsByState } from '@/lib/data'
import { getProListings } from '@/lib/pros'
import { getBodyShopListings } from '@/lib/body-shops'
import { isFeaturedBodyShop } from '@/lib/body-shop-featured'
import { INDEPENDENT } from '@/lib/body-shop-meta'
import { inFlorida, placeOf } from '@/lib/nearby'
import type { HeroMapData, HeroMapRow } from '@/types/hero-map'

/**
 * The real professionals on the home hero's Florida map.
 *
 * On 2026-12-10 the user chose real providers over the sample ones the
 * picture used to carry, knowing any visitor can see them. So the feed
 * carries only what a pin needs (name, one label, city, a point) and the
 * clinics' points are rounded to 0.01°, about 0.7 mi: the pin says which
 * part of town, not which door. The public directories keep contact
 * details behind their lead form, and this must not become the way round
 * it.
 *
 * - Medical: Florida clinics accepting referrals, at their geocoded point.
 * - Expert: the experts directory, at its ZIP or city centroid.
 * - Body shop: Florida shops, placed by ZIP else city like the hub does.
 *
 * Rows the e2e suite writes into the production database (ids and names
 * start `e2e-`) never reach the public page.
 */

const isE2eRow = (id: string, name: string) => /^e2e-/i.test(id) || /^e2e-/i.test(name)
const round = (value: number, places: number) => Math.round(value * 10 ** places) / 10 ** places

async function loadHeroMap(): Promise<HeroMapData> {
  const clinics = await getClinicsByState('FL')
  // Florida has had several hundred clinics since launch. None means the
  // read failed (getClinicsByState logs and returns []), and throwing keeps
  // that failure out of the cache instead of pinning an empty map for an hour.
  if (clinics.length === 0) throw new Error('hero map: no Florida clinics returned')

  const medical: HeroMapRow[] = []
  for (const c of clinics) {
    if (!c.available || isE2eRow(c.id, c.name)) continue
    if (!inFlorida(c.lat, c.lng)) continue
    medical.push([c.id, c.name, c.specialties[0] ?? 'Medical clinic', c.city ?? '', round(c.lat, 2), round(c.lng, 2)])
  }

  const expert: HeroMapRow[] = []
  for (const p of getProListings('experts')) {
    const here = p.lat && p.lng && inFlorida(p.lat, p.lng) ? { lat: p.lat, lng: p.lng } : placeOf(p.zipCode, p.city, p.county)
    if (!here) continue
    expert.push([p.id, p.name, p.specialty, p.city, round(here.lat, 4), round(here.lng, 4)])
  }

  const bodyShop: HeroMapRow[] = []
  for (const s of getBodyShopListings()) {
    if (s.state !== 'FL') continue
    const here = placeOf(s.zipCode, s.city, s.county)
    if (!here || !inFlorida(here.lat, here.lng)) continue
    // A chain's name already says the chain ("Gerber Collision & Glass -
    // Wildwood"), so the label says what kind of shop it is instead.
    const tag = s.kind === INDEPENDENT ? 'Independent shop' : 'Collision repair'
    const row: HeroMapRow = [s.id, s.name, tag, s.city, round(here.lat, 4), round(here.lng, 4)]
    if (isFeaturedBodyShop(s.id)) row.push(1)
    bodyShop.push(row)
  }

  return { medical, expert, bodyShop }
}

/**
 * Part of the cache key: bump it whenever the row shape changes. Vercel's
 * data cache outlives deploys, so a new shape under an old key would be
 * served the old rows (see `LISTING_SHAPE` in directory-summary.ts).
 */
const HERO_MAP_SHAPE = 'v2-tuple-rounded'

export const getHeroMapData = unstable_cache(loadHeroMap, ['hero-map', HERO_MAP_SHAPE], {
  revalidate: 3600,
  tags: ['hero-map'],
})
