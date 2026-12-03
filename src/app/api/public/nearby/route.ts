import { NextResponse } from 'next/server'
import { nearbyResults } from '@/lib/nearby'

/**
 * The directory hub's location search: per category, how many listings lie
 * within `miles` of a point and the nearest six, with distances.
 *
 * Public and read-only, like the directory feeds, and it carries what they
 * carry (name, place, one tag): no phone, website or street. The point is
 * resolved in the browser from a ZIP, a city or the visitor's location,
 * so no address reaches this route. Coordinates are rounded to about a
 * kilometre before use, which also makes the CDN cache worth having.
 */
export const dynamic = 'force-dynamic'

const MILES = new Set([5, 10, 25, 50])

export async function GET(request: Request) {
  const url = new URL(request.url)
  const lat = Number(url.searchParams.get('lat'))
  const lng = Number(url.searchParams.get('lng'))
  const miles = Number(url.searchParams.get('miles') ?? 10)

  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return NextResponse.json({ error: 'Invalid point.' }, { status: 400 })
  }
  if (!MILES.has(miles)) {
    return NextResponse.json({ error: 'Invalid distance.' }, { status: 400 })
  }

  const round = (n: number) => Math.round(n * 100) / 100
  const results = await nearbyResults(round(lat), round(lng), miles)
  return NextResponse.json(results, {
    headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600' },
  })
}
