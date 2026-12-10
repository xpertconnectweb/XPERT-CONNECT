import { NextResponse } from 'next/server'
import { getHeroMapData } from '@/lib/hero-map'
import { EMPTY_HERO_MAP } from '@/types/hero-map'

/**
 * The professionals on the home hero's Florida map. Public, like the other
 * /api/public reads, and identical for every visitor, so it lives on the
 * CDN. What it carries, and what it deliberately leaves out, is explained
 * in `src/lib/hero-map.ts`.
 *
 * The handler stays dynamic and the data is cached underneath, for the
 * reason given in /api/public/lawyers: a route-level `revalidate` would
 * also cache the empty fallback below.
 */
export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const data = await getHeroMapData()
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=3600' },
    })
  } catch (err) {
    // The map still works without pins; the next request tries again.
    console.error('Public hero map API error:', err)
    return NextResponse.json(EMPTY_HERO_MAP, { headers: { 'Cache-Control': 'no-store' } })
  }
}
