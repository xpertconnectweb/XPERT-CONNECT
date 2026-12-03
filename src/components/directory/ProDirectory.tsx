'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { FilterX } from 'lucide-react'
import { buildSearchIndex, interpretQuery, searchWithFallback, toSearchDocs } from '@/lib/search'
import type { SearchFilters, SortMode } from '@/lib/search'
import { SmartSearchBox } from '@/components/search/SmartSearchBox'
import type { Suggestion } from '@/components/search/types'
import { EmptyState, Segmented } from '@/components/ui'
import { useSmartSearch } from '@/hooks/useSmartSearch'
import { countyLabel } from '@/lib/counties'
import { resolveLocationIntent } from '@/lib/places/intent'
import { nearestCities } from '@/lib/places/florida'
import { lookupZip } from '@/lib/places/zips'
import { PRO_CATEGORIES } from '@/lib/pro-categories'
import { toDirectoryUrlQuery, type DirectoryUrlState } from '@/lib/search/directory-url-state'
import type { ProCategoryId, ProListing } from '@/types/pros'
import { PracticeAreaCards } from './PracticeAreaCards'
import { FirmRow, type FirmRowData } from './FirmRow'
import { InfoRequestModal } from './InfoRequestModal'
import { CATEGORY_ICON, specialtyMeta } from './pro-meta'

/**
 * One of the four professional directories (experts, nurse record
 * reviewers, realtors, insurance agents), at /directory/<category>.
 *
 * The Body Shops Directory's sibling, on the same pieces: search engine,
 * search box, cards, rows and the "Get information" form. It differs where
 * the data does: Florida only, so no state control; and every listing has
 * coordinates (from its ZIP), so a query that names a Florida city, county
 * or ZIP reorders the list by distance, as the lawyers directory does.
 */

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Best', 'aria-label': 'Best match' },
  { value: 'name', label: 'A–Z', 'aria-label': 'Alphabetical' },
] as const

const PAGE_STEP = 60
const FALLBACK_LIMIT = 12

function indexable(pros: readonly ProListing[]) {
  return pros.map((p) => ({ ...p, practiceAreas: [p.specialty], available: true }))
}

function toRow(p: ProListing): FirmRowData {
  return { id: p.id, name: p.name, city: p.city, county: p.county, practiceAreas: [p.specialty] }
}

export interface ProDirectoryProps {
  category: ProCategoryId
  initialPros: ProListing[]
  initialSpecialties: [string, number][]
  initialCounties: string[]
  total: number
  initialState?: DirectoryUrlState
}

export function ProDirectory({
  category,
  initialPros,
  initialSpecialties,
  initialCounties,
  total,
  initialState,
}: ProDirectoryProps) {
  const meta = PRO_CATEGORIES[category]
  const Icon = CATEGORY_ICON[category]
  const [pros, setPros] = useState<ProListing[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [query, setQuery] = useState(initialState?.q ?? '')
  const [specialty, setSpecialty] = useState(initialState?.area ?? '')
  const [county, setCounty] = useState(initialState?.county ?? '')
  const [sortMode, setSortMode] = useState<SortMode>(initialState?.sort ?? 'relevance')
  const [limit, setLimit] = useState(initialState?.show ?? PAGE_STEP)
  const [infoRow, setInfoRow] = useState<FirmRowData | null>(null)
  const closeInfo = useCallback(() => setInfoRow(null), [])
  const requested = useRef(false)
  const router = useRouter()
  const pathname = usePathname()

  // ── URL state, so a search can be shared and Back returns to it ──
  const urlState: DirectoryUrlState = useMemo(
    () => ({
      q: query || undefined,
      area: specialty || undefined,
      county: county || undefined,
      sort: sortMode === 'name' ? 'name' : undefined,
      show: limit,
    }),
    [query, specialty, county, sortMode, limit]
  )

  useEffect(() => {
    const handle = setTimeout(() => {
      const next = toDirectoryUrlQuery(urlState)
      if (typeof window !== 'undefined' && window.location.search === next) return
      router.replace(`${pathname}${next}`, { scroll: false })
    }, 300)
    return () => clearTimeout(handle)
  }, [pathname, router, urlState])

  // ── The corpus: one static file per category, fetched once ──
  const load = useCallback(() => {
    if (requested.current) return
    requested.current = true
    setLoading(true)
    fetch(`/api/public/pros/${category}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Failed to load the directory'))))
      .then((data: ProListing[]) => setPros(data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load the directory'))
      .finally(() => setLoading(false))
  }, [category])

  useEffect(() => {
    load()
  }, [load])

  const ready = pros !== null

  const countyOptions = useMemo(
    () => (ready ? Array.from(new Set(pros!.map((p) => p.county).filter(Boolean))).sort() : initialCounties),
    [ready, pros, initialCounties]
  )

  // Scoped by county but never by the search box, so typing does not
  // collapse the cards out from under the visitor.
  const scoped = useMemo(() => (pros ?? []).filter((p) => !county || p.county === county), [pros, county])

  const specialtyCounts = useMemo(() => {
    if (!ready) return new Map(initialSpecialties)
    const counts = new Map<string, number>()
    scoped.forEach((p) => counts.set(p.specialty, (counts.get(p.specialty) ?? 0) + 1))
    return counts
  }, [ready, initialSpecialties, scoped])

  const catalog = useMemo(() => initialSpecialties.map(([s]) => s), [initialSpecialties])
  const visibleSpecialties = useMemo(
    () => catalog.filter((s) => (specialtyCounts.get(s) ?? 0) > 0 || s === specialty),
    [catalog, specialtyCounts, specialty]
  )

  const index = useMemo(
    () =>
      buildSearchIndex(
        toSearchDocs([], indexable(pros ?? []), { requireCoordinates: false, includeKindWords: false })
      ),
    [pros]
  )

  /**
   * Where the query points: a Florida ZIP, or a city or county from the
   * offline gazetteer. An anchor only reorders (see PublicDirectory); a
   * ZIP query is all place, so its words are not also matched as text.
   */
  const { intent, meaningfulTokens, zipOnly } = useMemo(() => {
    const text = query.trim()
    if (!text) return { intent: null, meaningfulTokens: 0, zipOnly: false }
    const zip = lookupZip(/^\d{5}$/.test(text) ? text : null)
    if (zip) {
      return {
        intent: { label: `ZIP ${zip.zip}`, place: { lat: zip.lat, lng: zip.lng }, matched: [text] },
        meaningfulTokens: 1,
        zipOnly: true,
      }
    }
    const interpreted = interpretQuery(text)
    const qualifiers = new Set(['county', 'parish', 'borough', 'fl', 'florida'])
    const place = resolveLocationIntent(interpreted)
    return {
      intent: place ? { label: place.label, place: place.place, matched: place.matched } : null,
      meaningfulTokens: interpreted.tokens.filter((t) => !qualifiers.has(t.raw)).length,
      zipOnly: false,
    }
  }, [query])

  const result = useMemo(() => {
    const filters: SearchFilters = {}
    if (specialty) filters.tags = [specialty]
    if (county) filters.counties = [county]
    const anchor = intent ? ([intent.place.lat, intent.place.lng] as const) : null
    return searchWithFallback(
      index,
      zipOnly ? '' : query,
      { filters, sort: sortMode, anchor },
      {
        anchor,
        placeLabel: intent?.label ?? null,
        nearest: anchor ? nearestCities(index.docs, anchor, 3) : [],
        placeOnly: intent ? intent.matched.length === meaningfulTokens : false,
        limit: FALLBACK_LIMIT,
      }
    )
  }, [index, query, zipOnly, specialty, county, sortMode, intent, meaningfulTokens])

  const outcome = result.primary
  const fallback = result.fallback
  const matched = useMemo(() => outcome.hits.map((hit) => hit.doc.source as unknown as ProListing), [outcome])
  const fallbackRows = useMemo(
    () => fallback?.outcome.hits.slice(0, FALLBACK_LIMIT).map((hit) => hit.doc.source as unknown as ProListing) ?? [],
    [fallback]
  )

  const hasActiveFilters = Boolean(specialty || county || query)
  const hasOtherFilters = Boolean(specialty || county)
  const view: 'showcase' | 'loading' | 'results' = !hasActiveFilters && !ready ? 'showcase' : ready ? 'results' : 'loading'
  const rows: ProListing[] = view === 'results' ? matched : initialPros
  const shown = view === 'loading' ? [] : rows.slice(0, limit)

  const entitySublabel = useCallback((source: unknown) => {
    const p = source as ProListing
    return p?.city ? `${p.city}, FL` : undefined
  }, [])

  const { groups: suggestionGroups, remember, forget } = useSmartSearch({
    index,
    facets: outcome.facets,
    query,
    entityHeading: meta.label,
    entitySublabel,
    categoryHeading: 'Specialties',
    places: true,
    indexStatus: ready ? 'ok' : 'loading',
  })

  const handleSelect = useCallback(
    (sug: Suggestion) => {
      if (sug.payload.kind === 'category') setSpecialty(sug.payload.tag)
      else if (sug.payload.kind === 'recent') setQuery(sug.payload.query)
      else setQuery(sug.label)
      remember(sug.label)
    },
    [remember]
  )

  const clearFilters = () => {
    setSpecialty('')
    setCounty('')
    setQuery('')
  }

  const totalLabel = total.toLocaleString('en-US')
  const placeLabel = county ? countyLabel(county) : ''
  const emptyTitle =
    total === 0
      ? `${meta.label}: listings are being verified`
      : placeLabel && !query && !specialty
        ? `No ${meta.noun.many} in ${placeLabel}`
        : `No ${meta.noun.many} match these filters`

  const hasFallback = view === 'results' && Boolean(fallback) && fallbackRows.length > 0
  const fallbackNote = (() => {
    if (!fallback) return null
    if (fallback.kind === 'filters-relaxed') {
      const what = specialty || placeLabel || 'these filters'
      return `Nothing in ${what}. Showing every ${meta.noun.one} matching “${query.trim()}”.`
    }
    if (fallback.kind === 'partial') return 'No exact match. Showing the closest.'
    return null
  })()

  const renderRow = (p: ProListing) => (
    <FirmRow key={p.id} firm={toRow(p)} icon={Icon} testId="pro-row" onRequestInfo={setInfoRow} />
  )

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm lg:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-heading text-xl font-bold text-navy">{meta.findLabel}</h2>
            <p className="mt-1 text-sm text-gray-500">
              Search {totalLabel} verified {meta.noun.many} by name, specialty, city, county or ZIP, then request their
              contact information.
            </p>
          </div>
          <SmartSearchBox
            className="w-full lg:w-80"
            value={query}
            onChange={(v) => setQuery(v)}
            onSubmit={(v) => {
              setQuery(v)
              remember(v)
            }}
            onSelect={handleSelect}
            onRemove={(sug) => forget(sug.label)}
            groups={suggestionGroups}
            resultCount={ready ? matched.length : undefined}
            aria-label={`Search ${meta.label.toLowerCase()} by name, specialty, city, county or ZIP`}
            placeholder={meta.placeholder}
            data-testid="pro-search"
          />
        </div>
      </div>

      <PracticeAreaCards
        areas={visibleSpecialties}
        counts={specialtyCounts}
        selected={specialty}
        noun={meta.noun}
        meta={specialtyMeta(category)}
        onSelect={setSpecialty}
      />

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200/80 bg-white px-5 py-3.5 shadow-sm">
        <select
          value={county}
          onChange={(e) => setCounty(e.target.value)}
          aria-label="Filter by county"
          data-testid="pro-county"
          className="rounded-lg border border-gray-200 bg-gray-50/50 px-3 py-2 text-sm text-gray-900 focus:border-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy/10"
        >
          <option value="">All counties ({countyOptions.length})</option>
          {countyOptions.map((c) => (
            <option key={c} value={c}>
              {countyLabel(c)}
            </option>
          ))}
        </select>

        <span className="text-sm text-gray-500" aria-busy={view === 'loading'}>
          <strong className="text-gray-900" data-testid="pro-count" data-state={view}>
            {view === 'results' ? matched.length.toLocaleString('en-US') : view === 'showcase' ? initialPros.length : '…'}
          </strong>{' '}
          of {totalLabel} {meta.noun.many}
          {specialty && <span className="text-gray-400"> · {specialty}</span>}
          {placeLabel && <span className="text-gray-400"> · {placeLabel}</span>}
          {intent && !county && <span className="text-gray-400"> · nearest to {intent.label} first</span>}
        </span>

        <Segmented
          className="ml-auto"
          variant="track"
          options={SORT_OPTIONS}
          value={sortMode === 'relevance' ? 'relevance' : 'name'}
          onChange={(v) => setSortMode(v)}
          label={`Order ${meta.noun.many} by`}
          data-testid="pro-sort"
        />

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
          >
            <FilterX className="h-3.5 w-3.5" />
            Clear filters
          </button>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm">
        {view === 'showcase' && total > 0 && (
          <p className="border-b border-gray-100 bg-gray-50/60 px-5 py-2.5 text-xs text-gray-500" data-testid="pro-sample-note">
            A sample of {totalLabel} verified {meta.noun.many}. Search to see them all.
          </p>
        )}

        {error && shown.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        ) : view === 'loading' ? (
          <div aria-busy="true" className="flex items-center justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-navy/10 border-t-gold" />
          </div>
        ) : shown.length === 0 ? (
          loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-navy/10 border-t-gold" />
            </div>
          ) : hasFallback ? (
            <div className="px-5 py-4" data-testid="pro-empty">
              <p className="text-sm font-semibold text-gray-900">{emptyTitle}</p>
            </div>
          ) : (
            <EmptyState
              icon={Icon}
              title={emptyTitle}
              hint={hasActiveFilters ? undefined : 'Try a different name, city or county.'}
              data-testid="pro-empty"
              action={
                outcome.didYouMean ? (
                  <button
                    type="button"
                    onClick={() => setQuery(outcome.didYouMean!)}
                    className="rounded-lg bg-navy px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-navy-light"
                  >
                    Did you mean <span className="italic">{outcome.didYouMean}</span>?
                  </button>
                ) : hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-gray-600 transition-colors hover:bg-gray-50"
                  >
                    Clear filters
                  </button>
                ) : undefined
              }
            />
          )
        ) : (
          <ul className="divide-y divide-gray-100">{shown.map(renderRow)}</ul>
        )}

        {hasFallback && fallbackNote && (
          <div data-testid="pro-fallback">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-y border-gray-100 bg-gray-50/60 px-5 py-2.5">
              <p className="text-xs text-gray-600">{fallbackNote}</p>
              {hasOtherFilters && (
                <button type="button" onClick={clearFilters} className="text-xs font-semibold text-navy underline-offset-2 hover:underline">
                  Clear filters
                </button>
              )}
            </div>
            <ul className="divide-y divide-gray-100">{fallbackRows.map(renderRow)}</ul>
          </div>
        )}
      </div>

      {rows.length > shown.length && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setLimit((n) => n + PAGE_STEP)}
            data-testid="pro-show-more"
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-6 py-3 text-sm font-semibold text-navy shadow-sm transition-colors hover:bg-gray-50"
          >
            Show {Math.min(PAGE_STEP, rows.length - shown.length)} more
          </button>
        </div>
      )}

      {infoRow && (
        <InfoRequestModal
          firm={infoRow}
          onClose={closeInfo}
          inquiryUrl={`/api/public/pros/${category}/${encodeURIComponent(infoRow.id)}/inquiry`}
          noun={meta.noun.one}
        />
      )}
    </div>
  )
}
