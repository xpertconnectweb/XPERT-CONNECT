/**
 * Florida ZIP centroids, from the address index already in this repo.
 *
 *   npx tsx scripts/places/build-fl-zips.ts
 *
 * Writes `src/lib/places/fl-zips.json`: for each ZIP, the median of its
 * street segments' centres (by latitude and longitude separately), and the
 * county that holds most of its addresses. A median, not a mean: the index
 * has stray points (some rows store lat and lng the wrong way round, see
 * the geo-index memory), and one of them pulled Pensacola's 32502 into the
 * Gulf. Points outside Florida's bounding box are dropped first.
 *
 * The directory hub uses it to place a typed ZIP, and
 * `scripts/pros/publish.ts` to place each listing, so no search and no
 * listing needs a geocoder.
 *
 * Reads the per-county files only (`data/geo/index/us-fl-<county>.ndjson`),
 * not `merged.ndjson` or the `city_of_*` extracts, which repeat them.
 */
import { createReadStream, readdirSync, writeFileSync } from 'fs'
import { join } from 'path'
import { createInterface } from 'readline'
import raw from '../../src/lib/places/fl-places.json'

const DIR = join(process.cwd(), 'data', 'geo', 'index')
const OUT = join(process.cwd(), 'src', 'lib', 'places', 'fl-zips.json')

interface Segment {
  z?: string
  y0: number
  y1: number
  x0: number
  x1: number
  k?: number
}

const fold = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '')

/** County names as the gazetteer writes them ("St. Johns", "Miami-Dade"), keyed by folded form. */
const COUNTIES = new Map<string, string>()
for (const p of (raw as unknown as { places: [string, string, number, number, number][] }).places) COUNTIES.set(fold(p[1]), p[1])

interface Acc {
  lats: number[]
  lngs: number[]
  byCounty: Map<string, number>
}

/** Florida's bounding box, a little generous. */
const inFlorida = (lat: number, lng: number) => lat > 24.3 && lat < 31.1 && lng > -87.7 && lng < -79.8

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

async function main() {
  const files = readdirSync(DIR).filter((f) => /^us-fl-(?!city_of_)[a-z_-]+\.ndjson$/.test(f))
  const zips = new Map<string, Acc>()

  for (const file of files) {
    const slug = file.replace(/^us-fl-/, '').replace(/\.ndjson$/, '')
    const county = COUNTIES.get(fold(slug))
    if (!county) {
      console.warn(`No county for ${file}; skipped`)
      continue
    }
    const rl = createInterface({ input: createReadStream(join(DIR, file)), crlfDelay: Infinity })
    for await (const line of rl) {
      if (!line) continue
      const s = JSON.parse(line) as Segment
      if (!s.z || !/^3[234]\d{3}$/.test(s.z)) continue
      const lat = (s.y0 + s.y1) / 2
      const lng = (s.x0 + s.x1) / 2
      if (!inFlorida(lat, lng)) continue
      const w = Math.max(1, s.k ?? 1)
      const acc: Acc = zips.get(s.z) ?? { lats: [], lngs: [], byCounty: new Map() }
      acc.lats.push(lat)
      acc.lngs.push(lng)
      acc.byCounty.set(county, (acc.byCounty.get(county) ?? 0) + w)
      zips.set(s.z, acc)
    }
  }

  const out: Record<string, [number, number, string]> = {}
  for (const zip of Array.from(zips.keys()).sort()) {
    const a = zips.get(zip)!
    const county = Array.from(a.byCounty.entries()).sort((x, y) => y[1] - x[1])[0][0]
    out[zip] = [Number(median(a.lats).toFixed(4)), Number(median(a.lngs).toFixed(4)), county]
  }
  writeFileSync(OUT, JSON.stringify({ source: 'data/geo/index (per-county address segments)', zips: out }) + '\n')
  console.log(`${Object.keys(out).length} Florida ZIPs -> ${OUT}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
