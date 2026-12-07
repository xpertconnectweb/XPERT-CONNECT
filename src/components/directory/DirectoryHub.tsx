'use client'

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { ArrowRight, Crosshair, Loader2, MapPin, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { countyLabel } from '@/lib/counties'
import { resolveFloridaLocation, type ResolvedPlace } from '@/lib/places/resolve'
import { DIRECTORY_CATEGORIES, type DirectoryCategoryId } from '@/lib/site-nav'
import { PRO_CATEGORIES, isProCategory } from '@/lib/pro-categories'
import type { HubItem, HubResults } from '@/lib/nearby'
import { buttonClass, fieldClass, labelClass } from '@/components/marketing/primitives'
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
      className="relative rounded-3xl bg-white p-5 shadow-float sm:p-7"
    >
      <div className="grid gap-4 md:grid-cols-[1fr_13rem_auto] md:items-end">
        <div>
          <label htmlFor="hub-location" className={labelClass}>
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
              className={cn(fieldClass, 'pl-10')}
            />
          </div>
        </div>
        <div>
          <label htmlFor="hub-distance" className={labelClass}>
            Distance
          </label>
          <select
            id="hub-distance"
            value={miles}
            onChange={(e) => setMiles(Number(e.target.value))}
            className={cn(fieldClass, 'px-3')}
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
          className="inline-flex items-center gap-1.5 rounded-full bg-gold/10 px-3.5 py-1.5 text-sm font-semibold text-gold-dark transition-colors hover:bg-gold/20 hover:text-navy disabled:opacity-60"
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
          <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-navy md:text-4xl lg:text-[2.75rem]">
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
          className="group inline-flex shrink-0 items-center gap-2 font-heading text-[13px] font-bold uppercase tracking-[0.12em] text-gold-dark transition-all duration-300 hover:gap-3 hover:text-navy"
        >
          View all {category.label.toLowerCase()}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>

      {/* Category tabs. Buttons that filter the list below, with counts. */}
      <div className="-mx-6 mb-8 overflow-x-auto px-6 py-2 sm:mx-0 sm:px-1" role="group" aria-label="Category">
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
                  'inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2.5 font-heading text-[12px] font-bold uppercase tracking-[0.1em] transition-all duration-300',
                  on
                    ? 'bg-navy text-white shadow-lg shadow-navy/25'
                    : 'bg-white text-navy shadow-sm ring-1 ring-inset ring-gray-200 hover:-translate-y-0.5 hover:shadow-md hover:ring-gold'
                )}
              >
                {c.tab}
                {typeof n === 'number' && (
                  <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] tracking-normal', on ? 'bg-gold text-navy-dark' : 'bg-gray-100 text-gray-500')}>
                    {n.toLocaleString('en-US')}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {error ? (
        <p className="rounded-3xl border border-red-100 bg-white p-8 text-center text-sm text-red-600">{error}</p>
      ) : searching && (loading || !results) ? (
        <div className="flex items-center justify-center rounded-3xl bg-white py-20 shadow-lift ring-1 ring-navy/[0.04]">
          <Loader2 className="h-7 w-7 animate-spin text-gold" aria-hidden />
        </div>
      ) : !current || current.items.length === 0 ? (
        <div className="rounded-3xl bg-white p-10 text-center shadow-lift ring-1 ring-navy/[0.04]">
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
          {current.items.map((item, index) => (
            <ResultCard
              key={`${tab}-${item.id}`}
              index={index}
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

function ResultCard({ item, placeLabel, onInfo, index }: { item: HubItem; placeLabel?: string; onInfo: () => void; index: number }) {
  const where = [item.city, item.county ? countyLabel(item.county) : ''].filter(Boolean).join(', ')
  const Icon = CATEGORY_ICON[item.category]
  return (
    <li
      className="group relative flex animate-fade-up flex-col overflow-hidden rounded-3xl bg-white p-6 shadow-lift ring-1 ring-navy/[0.04] transition-all duration-500 hover:-translate-y-1.5 hover:shadow-lift-hover lg:p-7"
      style={{ animationDelay: `${index * 60}ms` }}
      data-testid="hub-result"
    >
      <span aria-hidden className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-gold to-gold-light transition-transform duration-500 group-hover:scale-x-100" />
      <div className="mb-4 flex items-start justify-between gap-3">
        <span
          aria-hidden
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold/10 text-gold-dark transition-all duration-300 group-hover:bg-navy group-hover:text-gold-light"
        >
          <Icon className="h-5 w-5" />
        </span>
        <span className="flex flex-wrap justify-end gap-1.5">
          {item.featured && (
            <span className="rounded-full bg-gradient-to-r from-gold to-gold-dark px-2.5 py-1 font-heading text-[10px] font-bold uppercase tracking-[0.12em] text-white shadow-sm">
              Featured
            </span>
          )}
        </span>
      </div>
      <h3 className="mb-1.5 font-heading text-lg font-bold leading-snug text-navy">{item.name}</h3>
      <p className="text-sm text-gray-500">{where}</p>
      {typeof item.miles === 'number' && (
        <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-navy">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-gold-dark" aria-hidden />
          {item.miles.toFixed(1)} mi{placeLabel && placeLabel !== 'your location' ? ` from ${placeLabel}` : ' away'}
        </p>
      )}
      <span className="mb-6 mt-4 self-start rounded-full bg-gold/10 px-3 py-1 font-heading text-[10px] font-bold uppercase tracking-[0.12em] text-gold-dark">
        {item.tag}
      </span>
      <button type="button" onClick={onInfo} className={buttonClass('navy', 'mt-auto min-h-[2.75rem] self-start px-5 text-[12px]')}>
        Get information
        <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" aria-hidden />
      </button>
    </li>
  )
}
