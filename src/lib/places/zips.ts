/**
 * Florida ZIP centroids and counties, built by
 * `scripts/places/build-fl-zips.ts` from the address index. Pure data: no
 * network, nothing per search to pay for.
 */
import raw from './fl-zips.json'

const ZIPS = (raw as unknown as { zips: Record<string, [number, number, string]> }).zips

export interface ZipPlace {
  zip: string
  lat: number
  lng: number
  /** Bare county name, as the directories store it. */
  county: string
}

export function lookupZip(zip: string | null | undefined): ZipPlace | null {
  const z = (zip ?? '').trim().slice(0, 5)
  const hit = ZIPS[z]
  return hit ? { zip: z, lat: hit[0], lng: hit[1], county: hit[2] } : null
}
