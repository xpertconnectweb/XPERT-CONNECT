'use client'

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { ArrowRight, Crosshair, Loader2, MapPin, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { display } from '@/lib/fonts'
import { countyLabel } from '@/lib/counties'
import { resolveFloridaLocation, type ResolvedPlace } from '@/lib/places/resolve'
import { DIRECTORY_CATEGORIES, type DirectoryCategoryId } from '@/lib/site-nav'
import { PRO_CATEGORIES, isProCategory } from '@/lib/pro-categories'
import type { HubItem, HubResults } from '@/lib/nearby'
import { buttonClass } from '@/components/marketing/primitives'
import { InfoRequestModal } from './InfoRequestModal'
import type { FirmRowData } from './FirmRow'
import { CATEGORY_ICON } from './pro-meta'

/**
 * The directory hub's two interactive parts, after the client's "Desktop
 * directory page" artboard (2026-12-03): the location + distance search in
 * the hero, and the results below it, one tab per category.
 *
 * They talk through the URL (`?near=…&within=…`), so a search can be
 * shared and Back undoes it. `near` is what the visitor typed, or
 * `@lat,lng` from "Use my current location"; it is resolved in the browser
 * (ZIP table and gazetteer, no geocoder) and only the point is sent to
 * /api/public/nearby.
 */

const DISTANCES = [5, 10, 25, 50] as const
const DEFAULT_MILES = 10

function readMiles(raw: string | null): number {
  const n = Number(raw)
  return (DISTANCES as readonly number[]).includes(n) ? n : DEFAULT_MILES
}

/* ── Search (in the hero) ─────────────────────────────────────────────── */

export function HubSearch() {
  const params = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const near = params.get('near') ?? ''
  const [text, setText] = useState(near.startsWith('@') ? '' : near)
  const [miles, setMiles] = useState(readMiles(params.get('within')))
  const [error, setError] = useState('')
  const [locating, setLocating] = useState(false)

  const go = useCallback(
    (value: string, within: number) => {
      const q = new URLSearchParams({ near: value, within: String(within) })
      router.push(`${pathname}?${q.toString()}#results`, { scroll: false })
      // The results section is below the fold; take the visitor there.
      requestAnimationFrame(() => document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' }))
    },
    [pathname, router]
  )

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!text.trim()) {
      setError('Enter a ZIP, city, or address in Florida.')
      return
    }
    if (!resolveFloridaLocation(text)) {
      setError("We couldn't place that in Florida. Try a ZIP code or a city.")
      return
    }
    setError('')
    go(text.trim(), miles)
  }

  function useMyLocation() {
    if (!('geolocation' in navigator)) {
      setError('Your browser cannot share its location. Enter a ZIP or city instead.')
      return
    }
    setLocating(true)
    setError('')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        setText('')
        go(`@${pos.coords.latitude.toFixed(4)},${pos.coords.longitude.toFixed(4)}`, miles)
      },
      () => {
        setLocating(false)
        setError('Location was not shared. Enter a ZIP or city instead.')
      },
      { timeout: 10000, maximumAge: 600000 }
    )
  }

  return (
    <form
      onSubmit={onSubmit}
      role="search"
      aria-label="Search the directory by location"
      className="rounded-2xl bg-white p-5 shadow-[0_30px_80px_-25px_rgba(0,0,0,0.6)] sm:p-6"
    >
      <div className="grid gap-4 md:grid-cols-[1fr_13rem_auto] md:items-end">
        <div>
          <label htmlFor="hub-location" className="mb-2 block font-heading text-[11px] font-bold uppercase tracking-[0.16em] text-navy/80">
            Location
          </label>
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-dark" aria-hidden />
            <input
              id="hub-location"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={near.startsWith('@') ? 'Your current location' : 'ZIP, city, or address'}
              autoComplete="postal-code"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'hub-location-error' : undefined}
              className="block h-12 w-full rounded-[3px] border border-gray-300 bg-white pl-10 pr-4 text-[15px] text-navy placeholder:text-gray-400 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30"
            />
          </div>
        </div>
        <div>
          <label htmlFor="hub-distance" className="mb-2 block font-heading text-[11px] font-bold uppercase tracking-[0.16em] text-navy/80">
            Distance
          </label>
          <select
            id="hub-distance"
            value={miles}
            onChange={(e) => setMiles(Number(e.target.value))}
            className="block h-12 w-full rounded-[3px] border border-gray-300 bg-white px-3 text-[15px] text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30"
          >
            {DISTANCES.map((d) => (
              <option key={d} value={d}>
                Within {d} miles
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className={buttonClass('gold', 'h-12 min-h-0')}>
          <Search className="h-4 w-4" aria-hidden />
          Search
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={useMyLocation}
          disabled={locating}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gold-dark underline underline-offset-4 hover:text-navy disabled:opacity-60"
        >
          {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Crosshair className="h-3.5 w-3.5" aria-hidden />}
          Use my current location
        </button>
        {error && (
          <p id="hub-location-error" role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
      </div>
    </form>
  )
}

/* ── Results (below the categories) ───────────────────────────────────── */

function inquiryFor(category: DirectoryCategoryId, id: string): { url: string; noun: string } {
  const safe = encodeURIComponent(id)
  if (category === 'attorneys') return { url: `/api/public/lawyers/${safe}/inquiry`, noun: 'firm' }
  if (category === 'body-shops') return { url: `/api/public/body-shops/${safe}/inquiry`, noun: 'shop' }
  if (isProCategory(category)) return { url: `/api/public/pros/${category}/${safe}/inquiry`, noun: PRO_CATEGORIES[category].noun.one }
  return { url: '', noun: 'listing' }
}

const NOUN: Record<DirectoryCategoryId, { one: string; many: string }> = {
  attorneys: { one: 'firm', many: 'firms' },
  'body-shops': { one: 'shop', many: 'shops' },
  experts: PRO_CATEGORIES.experts.noun,
  'nurse-reviewers': PRO_CATEGORIES['nurse-reviewers'].noun,
  realtors: PRO_CATEGORIES.realtors.noun,
  'insurance-agents': PRO_CATEGORIES['insurance-agents'].noun,
}

export function HubResults({ sample }: { sample: HubResults }) {
  const params = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const near = params.get('near') ?? ''
  const miles = readMiles(params.get('within'))
  const tabParam = params.get('tab')
  const tab: DirectoryCategoryId = DIRECTORY_CATEGORIES.some((c) => c.id === tabParam)
    ? (tabParam as DirectoryCategoryId)
    : 'attorneys'

  const place: ResolvedPlace | null = useMemo(() => (near ? resolveFloridaLocation(near) : null), [near])
  const [results, setResults] = useState<HubResults | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState<{ row: FirmRowData; category: DirectoryCategoryId } | null>(null)

  useEffect(() => {
    if (!place) {
      setResults(null)
      return
    }
    const ctrl = new AbortController()
    setLoading(true)
    setError('')
    fetch(`/api/public/nearby?lat=${place.lat}&lng=${place.lng}&miles=${miles}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Search failed'))))
      .then((data: HubResults) => setResults(data))
      .catch((err) => {
        if (err?.name !== 'AbortError') setError('The search did not complete. Please try again.')
      })
      .finally(() => setLoading(false))
    return () => ctrl.abort()
  }, [place, miles])

  const searching = Boolean(place)
  const data = searching ? results : sample
  const current = data?.[tab]
  const category = DIRECTORY_CATEGORIES.find((c) => c.id === tab)!
  const noun = NOUN[tab]
  const Icon = CATEGORY_ICON[tab]

  const setTab = (next: DirectoryCategoryId) => {
    const q = new URLSearchParams(params.toString())
    q.set('tab', next)
    router.replace(`${pathname}?${q.toString()}`, { scroll: false })
  }

  const widen = () => {
    const next = DISTANCES.find((d) => d > miles)
    if (!next) return
    const q = new URLSearchParams(params.toString())
    q.set('within', String(next))
    router.replace(`${pathname}?${q.toString()}`, { scroll: false })
  }

  const viewAllHref =
    place && near && !near.startsWith('@') ? `${category.href}?q=${encodeURIComponent(near)}` : category.href

  return (
    <div>
      <div className="mb-8 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className={cn(display.className, 'text-[2rem] font-normal leading-tight text-navy sm:text-[2.4rem] lg:text-[2.7rem]')}>
            {category.label} {searching && place ? `near ${place.label}` : 'in Florida'}
          </h2>
          <p className="mt-2 text-gray-500" aria-live="polite">
            {searching
              ? loading
                ? 'Searching…'
                : current
                  ? `${current.count.toLocaleString('en-US')} ${current.count === 1 ? noun.one : noun.many} within ${miles} miles${current.count > current.items.length ? `. Showing the nearest ${current.items.length}.` : '.'}`
                  : ''
              : 'A sample from each category. Search a location above to see the closest first.'}
          </p>
        </div>
        <Link
          href={viewAllHref}
          className="inline-flex shrink-0 items-center gap-2 font-heading text-[13px] font-bold uppercase tracking-[0.14em] text-gold-dark hover:text-navy"
        >
          View all {category.label.toLowerCase()}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>

      {/* Category tabs. Buttons that filter the list below, with counts. */}
      <div className="-mx-6 mb-8 overflow-x-auto px-6 sm:mx-0 sm:px-0" role="group" aria-label="Category">
        <div className="flex min-w-max gap-2">
          {DIRECTORY_CATEGORIES.map((c) => {
            const on = c.id === tab
            const n = data?.[c.id]?.count
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                onClick={() => setTab(c.id)}
                className={cn(
                  'inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] border px-4 py-2.5 font-heading text-[12px] font-bold uppercase tracking-[0.12em] transition-colors',
                  on ? 'border-navy bg-navy text-white' : 'border-gray-300 bg-white text-navy hover:border-navy'
                )}
              >
                {c.tab}
                {typeof n === 'number' && (
                  <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] tracking-normal', on ? 'bg-white/15' : 'bg-gray-100 text-gray-500')}>
                    {n.toLocaleString('en-US')}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {error ? (
        <p className="rounded-2xl border border-red-100 bg-white p-8 text-center text-sm text-red-600">{error}</p>
      ) : searching && (loading || !results) ? (
        <div className="flex items-center justify-center rounded-2xl border border-gray-100 bg-white py-20">
          <Loader2 className="h-7 w-7 animate-spin text-gold" aria-hidden />
        </div>
      ) : !current || current.items.length === 0 ? (
        <div className="rounded-2xl border border-gray-100 bg-white p-10 text-center shadow-card">
          <Icon className="mx-auto mb-4 h-8 w-8 text-gold-dark" aria-hidden />
          <p className="mb-2 font-heading text-lg font-bold text-navy">
            {searching && place
              ? `No ${category.label.toLowerCase()} within ${miles} miles of ${place.label}`
              : `${category.label}: listings are being verified`}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {searching && miles < 50 && (
              <button type="button" onClick={widen} className={buttonClass('navy')}>
                Search a wider area
              </button>
            )}
            <Link href={category.href} className={buttonClass('outline-dark')}>
              Browse all {category.label.toLowerCase()}
            </Link>
          </div>
        </div>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {current.items.map((item) => (
            <ResultCard
              key={item.id}
              item={item}
              placeLabel={place?.label}
              onInfo={() =>
                setInfo({
                  category: item.category,
                  row: { id: item.id, name: item.name, city: item.city, county: item.county, practiceAreas: [item.tag] },
                })
              }
            />
          ))}
        </ul>
      )}

      {info && (
        <InfoRequestModal
          firm={info.row}
          onClose={() => setInfo(null)}
          inquiryUrl={inquiryFor(info.category, info.row.id).url}
          noun={inquiryFor(info.category, info.row.id).noun}
        />
      )}
    </div>
  )
}

function ResultCard({ item, placeLabel, onInfo }: { item: HubItem; placeLabel?: string; onInfo: () => void }) {
  const where = [item.city, item.county ? countyLabel(item.county) : ''].filter(Boolean).join(', ')
  return (
    <li className="flex flex-col rounded-2xl border border-gray-100 bg-white p-6 shadow-card" data-testid="hub-result">
      {item.featured && (
        <span className="mb-3 self-start rounded-full bg-gold/15 px-2.5 py-0.5 font-heading text-[10px] font-bold uppercase tracking-[0.16em] text-gold-dark">
          Featured
        </span>
      )}
      <h3 className={cn(display.className, 'mb-2 text-[1.45rem] font-normal leading-tight text-navy')}>{item.name}</h3>
      <p className="text-sm text-gray-500">{where}</p>
      {typeof item.miles === 'number' && (
        <p className="mt-1 text-sm font-semibold text-navy">
          {item.miles.toFixed(1)} mi{placeLabel && placeLabel !== 'your location' ? ` from ${placeLabel}` : ' away'}
        </p>
      )}
      <span className="mb-6 mt-4 self-start border border-gold/50 px-2.5 py-1 font-heading text-[10px] font-bold uppercase tracking-[0.16em] text-gold-dark">
        {item.tag}
      </span>
      <button type="button" onClick={onInfo} className={buttonClass('navy', 'mt-auto self-start')}>
        Get information
      </button>
    </li>
  )
}
