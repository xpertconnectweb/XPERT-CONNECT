/**
 * Turns the research in `data/pros/web/*.jsonl` into the site's data.
 *
 *   npx tsx scripts/pros/publish.ts
 *
 * Writes `src/data/pros.json` (read only by the server-only module
 * `src/lib/pros.ts`) and `data/pros/report.md`.
 *
 * The rules, the body shops' (scripts/bodyshops/build.ts):
 *   - each research file is append-only; for a key, the LAST line wins;
 *   - only `status: "Confirmed"` rows are published: a phone and Florida
 *     address read on the business's own site, a brand's office locator, a
 *     state license record or a professional association. Directory-only
 *     evidence (Yelp, Birdeye…) never reaches the site;
 *   - a phone must be `(xxx) xxx-xxxx` with a Florida or toll-free area
 *     code; a ZIP must be a Florida one;
 *   - one row per phone and ZIP within a category, and per name within a
 *     ZIP (brands list one main line for several offices, so a shared phone
 *     at a different address is a different office).
 *
 * County and coordinates come from the ZIP (src/lib/places/fl-zips.json),
 * else from the city in the gazetteer. No geocoder is called.
 *
 * `data/pros/` is research, kept on this machine and never committed (like
 * `data/bodyshops/`).
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'fs'
import { join } from 'path'
import zipsRaw from '../../src/lib/places/fl-zips.json'
import placesRaw from '../../src/lib/places/fl-places.json'

const DIR = join(process.cwd(), 'data', 'pros')
const WEB = join(DIR, 'web')
const OUT = join(process.cwd(), 'src', 'data', 'pros.json')
const REPORT = join(DIR, 'report.md')

/** Research file category → site category id. */
const CATEGORY: Record<string, string> = {
  experts: 'experts',
  'nurse-reviewers': 'nurse-reviewers',
  realtors: 'realtors',
  insurance: 'insurance-agents',
  'insurance-agents': 'insurance-agents',
}

const FL_AREA_CODES = new Set([
  '239', '305', '321', '324', '352', '386', '407', '448', '561', '645', '656', '689', '727', '728', '754',
  '772', '786', '813', '850', '863', '904', '941', '954',
])
const TOLL_FREE = new Set(['800', '833', '844', '855', '866', '877', '888'])

interface Row {
  key: string
  category: string
  status: string
  name: string
  specialty: string
  street: string
  city: string
  state: string
  zip: string
  phone: string
  website: string
  sourceUrl: string
  evidence: string
  note: string
}

export interface PublishedPro {
  id: string
  category: string
  name: string
  specialty: string
  street: string
  city: string
  county: string
  state: 'FL'
  zip: string
  phone: string
  website: string
  lat: number
  lng: number
}

const ZIPS = (zipsRaw as unknown as { zips: Record<string, [number, number, string]> }).zips
const fold = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim()
const PLACES = new Map<string, { county: string; lat: number; lng: number; points: number }>()
for (const [name, county, lat, lng, points] of (placesRaw as unknown as { places: [string, string, number, number, number][] }).places) {
  const k = fold(name)
  const prev = PLACES.get(k)
  if (!prev || points > prev.points) PLACES.set(k, { county, lat, lng, points })
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)

/** "Health & Life", "health and life" → one spelling per category. */
function cleanSpecialty(raw: string): string {
  const first = (raw || '').split(';')[0].trim()
  if (!first) return 'General'
  const s = first.replace(/\s+and\s+/gi, ' & ')
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function cleanText(s: unknown): string {
  return typeof s === 'string' ? s.replace(/\s+/g, ' ').replace(/[—–]/g, '-').trim() : ''
}

function readRows(): { rows: Row[]; bad: number } {
  if (!existsSync(WEB)) return { rows: [], bad: 0 }
  const latest = new Map<string, Row>()
  let bad = 0
  for (const file of readdirSync(WEB).filter((f) => f.endsWith('.jsonl')).sort()) {
    for (const line of readFileSync(join(WEB, file), 'utf8').split(/\r?\n/)) {
      if (!line.trim()) continue
      try {
        const r = JSON.parse(line) as Record<string, unknown>
        const row: Row = {
          key: cleanText(r.key),
          category: cleanText(r.category) || file.replace(/\.jsonl$/, ''),
          status: cleanText(r.status),
          name: cleanText(r.name),
          specialty: cleanText(r.specialty),
          street: cleanText(r.street),
          city: cleanText(r.city),
          state: cleanText(r.state).toUpperCase(),
          zip: cleanText(r.zip).slice(0, 5),
          phone: cleanText(r.phone),
          website: cleanText(r.website),
          sourceUrl: cleanText(r.sourceUrl),
          evidence: cleanText(r.evidence),
          note: cleanText(r.note),
        }
        if (!row.key) {
          bad++
          continue
        }
        latest.set(row.key, row)
      } catch {
        bad++
      }
    }
  }
  return { rows: Array.from(latest.values()), bad }
}

function normalisePhone(raw: string): string | null {
  const d = raw.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '')
  if (d.length !== 10) return null
  const area = d.slice(0, 3)
  if (!FL_AREA_CODES.has(area) && !TOLL_FREE.has(area)) return null
  return `(${area}) ${d.slice(3, 6)}-${d.slice(6)}`
}

function main() {
  const { rows, bad } = readRows()
  const rejected = new Map<string, number>()
  const reject = (why: string) => rejected.set(why, (rejected.get(why) ?? 0) + 1)
  const out: PublishedPro[] = []
  const seenPhone = new Set<string>()
  const seenName = new Set<string>()
  const ids = new Set<string>()

  for (const r of rows) {
    if (r.status !== 'Confirmed') {
      reject(`status ${r.status || 'missing'}`)
      continue
    }
    const category = CATEGORY[r.category]
    if (!category) {
      reject(`unknown category ${r.category}`)
      continue
    }
    if (!r.name) {
      reject('no name')
      continue
    }
    if (r.state && r.state !== 'FL') {
      reject('not Florida')
      continue
    }
    const phone = normalisePhone(r.phone)
    if (!phone) {
      reject('phone not a Florida or toll-free number')
      continue
    }
    const zipHit = /^3[234]\d{3}$/.test(r.zip) ? ZIPS[r.zip] : undefined
    const cityHit = r.city ? PLACES.get(fold(r.city)) : undefined
    if (!zipHit && !cityHit) {
      reject('no Florida ZIP or known city')
      continue
    }
    if (!r.city) {
      reject('no city')
      continue
    }
    const county = zipHit?.[2] ?? cityHit!.county
    const lat = zipHit?.[0] ?? cityHit!.lat
    const lng = zipHit?.[1] ?? cityHit!.lng

    const phoneKey = `${category}|${phone}|${r.zip || fold(r.city)}`
    const nameKey = `${category}|${fold(r.name)}|${r.zip || fold(r.city)}`
    if (seenPhone.has(phoneKey) || seenName.has(nameKey)) {
      reject('duplicate')
      continue
    }
    seenPhone.add(phoneKey)
    seenName.add(nameKey)

    let id = `${category}-${r.zip || slug(r.city)}-${slug(r.name)}`
    for (let n = 2; ids.has(id); n++) id = `${category}-${r.zip || slug(r.city)}-${slug(r.name)}-${n}`
    ids.add(id)

    let website = r.website
    if (website && !/^https?:\/\//i.test(website)) website = `https://${website}`
    // A directory page is not the business's website.
    if (/yelp|birdeye|facebook|yahoo|mapquest|bbb\.org|yellowpages|manta|linkedin/i.test(website)) website = ''

    out.push({
      id,
      category,
      name: r.name,
      specialty: cleanSpecialty(r.specialty),
      street: r.street,
      city: r.city,
      county,
      state: 'FL',
      zip: r.zip,
      phone,
      website,
      lat,
      lng,
    })
  }

  out.sort((a, b) => a.category.localeCompare(b.category) || a.county.localeCompare(b.county) || a.name.localeCompare(b.name))
  writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n')

  const byCat = new Map<string, PublishedPro[]>()
  for (const p of out) byCat.set(p.category, [...(byCat.get(p.category) ?? []), p])
  const lines = [
    `# Professional directories: publish report`,
    ``,
    `Generated ${new Date().toISOString()} by scripts/pros/publish.ts.`,
    ``,
    `Research rows (last line per key): ${rows.length}. Unreadable lines: ${bad}. Published: ${out.length}.`,
    ``,
    `## Published by category`,
    ...Array.from(byCat.entries()).map(([c, list]) => `- ${c}: ${list.length}`),
    ``,
    `## Rejected`,
    ...Array.from(rejected.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([why, n]) => `- ${why}: ${n}`),
    ``,
    `## Counties per category`,
  ]
  for (const [c, list] of Array.from(byCat.entries())) {
    const counts = new Map<string, number>()
    for (const p of list) counts.set(p.county, (counts.get(p.county) ?? 0) + 1)
    lines.push(``, `### ${c}`, Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(' · '))
  }
  writeFileSync(REPORT, lines.join('\n') + '\n')
  console.log(lines.slice(0, 16).join('\n'))
}

main()
