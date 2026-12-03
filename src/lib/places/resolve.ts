/**
 * "ZIP, city, or address" → a point in Florida, for the directory hub's
 * location search.
 *
 * Offline: the ZIP table (fl-zips.json) and the gazetteer (fl-places.json),
 * no geocoder. The geocoding endpoint requires a session and must keep
 * requiring one, and a street address only needs to land the search in the
 * right neighbourhood to sort professionals by distance: its ZIP, or failing
 * that its city, does that.
 */
import { fold } from '@/lib/search/text'
import { lookupPlace, matchFloridaPlaces } from './florida'
import { lookupZip } from './zips'

export interface ResolvedPlace {
  /** For the results heading: "Tampa, FL", "Manatee County", "ZIP 33602". */
  label: string
  lat: number
  lng: number
}

const STATE_WORDS = new Set(['fl', 'florida', 'usa', 'us', 'united states'])

/** `@26.7153,-80.0534`: a point from the browser's geolocation. */
export function parsePoint(text: string): ResolvedPlace | null {
  const m = /^@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(text.trim())
  if (!m) return null
  const lat = Number(m[1])
  const lng = Number(m[2])
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null
  return { label: 'your location', lat, lng }
}

export function resolveFloridaLocation(raw: string): ResolvedPlace | null {
  const text = raw.trim()
  if (!text) return null

  const point = parsePoint(text)
  if (point) return point

  // A ZIP anywhere in the text wins: "123 Main St, Tampa, FL 33602".
  const zipMatch = /\b(3[234]\d{3})(?:-\d{4})?\b/.exec(text)
  if (zipMatch) {
    const zip = lookupZip(zipMatch[1])
    if (zip) return { label: `ZIP ${zip.zip}`, lat: zip.lat, lng: zip.lng }
  }

  // An address: the city is one of the comma-separated parts, usually the
  // last that is not the state.
  const parts = text
    .split(',')
    .map((p) => fold(p.replace(/\b\d{5}(?:-\d{4})?\b/g, '')).trim())
    .filter((p) => p && !STATE_WORDS.has(p))
  for (let i = parts.length - 1; i >= 0; i--) {
    const place = lookupPlace(parts[i])
    if (place) return { label: `${place.name}, FL`, lat: place.lat, lng: place.lng }
  }

  // A city or county typed on its own, allowing a typo.
  const best = matchFloridaPlaces(text, 1)[0]
  if (best && best.score >= 0.85) {
    return {
      label: best.isCounty ? `${best.name} County` : `${best.name}, FL`,
      lat: best.lat,
      lng: best.lng,
    }
  }
  return null
}
