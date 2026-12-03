import type { ReactNode } from 'react'
import Image from 'next/image'
import { MapPin, Search, Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { display, displayItalic } from '@/lib/fonts'
import type { HeroData } from '@/lib/landing-content'
import { ATTORNEY_LOGIN, DIRECTORY_DISCLAIMER } from '@/lib/site-nav'
import { ButtonLink, HeroTag } from '@/components/marketing/primitives'
import { MapCard } from '@/components/marketing/MapCard'

/**
 * The home page's opening screen.
 *
 * Words: the client's attorney-portal design of 2026-12-03, verbatim, with
 * the one change they asked for ("solo cambia provider a professional").
 * Look: the site's own, as rebuilt on 2026-12-01 (navy radial field, Libre
 * Caslon headline with a gold italic accent, square buttons) and, from
 * `lg`, a mock of the portal's map bleeding off the right edge.
 */

const defaults: HeroData = {
  eyebrow: 'For personal injury attorneys and law firm staff',
  headlineLead: 'Find the',
  headlineAccent: 'closest professional',
  headlineTail: " to your client's home or work.",
  subtitle:
    'Search Florida professionals by location and specialty, send a request, and track scheduling and MMI status in one portal.',
  disclaimer: DIRECTORY_DISCLAIMER,
  ctaPrimaryText: ATTORNEY_LOGIN.label,
  ctaPrimaryHref: ATTORNEY_LOGIN.href,
  ctaSecondaryText: 'See How It Works',
  ctaSecondaryHref: '#how-it-works',
  note: 'Free attorney portal',
}

interface HeroProps {
  data?: HeroData | null
}

export function Hero({ data }: HeroProps) {
  const c = data ?? defaults

  return (
    <section
      id="hero"
      className="relative overflow-hidden bg-[radial-gradient(125%_90%_at_80%_8%,#26446f_0%,#16284a_48%,#0c1629_100%)] lg:flex lg:min-h-[100svh]"
    >
      {/* The header (announcement bar + nav row) sits on top of this
          section: 36 + 80px on phones, 36 + 96px from lg. */}
      <div className="container relative z-10 mx-auto flex w-full px-6 pb-16 pt-[152px] sm:px-8 lg:items-center lg:px-10 lg:pb-16 lg:pt-[176px]">
        <div className="w-full max-w-xl lg:max-w-[28rem] xl:max-w-[36rem]">
          <HeroTag>{c.eyebrow}</HeroTag>

          <h1
            className={cn(
              display.className,
              'mb-7 text-[2.3rem] font-normal leading-[1.1] tracking-[-0.01em] text-white sm:text-5xl lg:text-[3.1rem] xl:text-[3.7rem] xl:leading-[1.05]'
            )}
          >
            {c.headlineLead}{' '}
            <em className={cn(displayItalic.className, 'text-gold-light')}>{c.headlineAccent}</em>
            {c.headlineTail}
          </h1>

          <p className="mb-9 max-w-[34rem] text-[1.0625rem] leading-[1.75] text-white/75 lg:text-lg">{c.subtitle}</p>

          {/* On phones the portal picture sits between the copy and the
              buttons, as in the client's mobile artboard. */}
          <MapCard
            className="mb-8 lg:hidden"
            result={{ name: 'Orthopedic & spine clinic', meta: 'Orthopedics · 2.4 mi from client', cta: 'Request' }}
          />

          <div className="flex flex-col gap-4 sm:flex-row lg:flex-col xl:flex-row">
            <ButtonLink href={c.ctaPrimaryHref} variant="gold">
              {c.ctaPrimaryText}
            </ButtonLink>
            <ButtonLink href={c.ctaSecondaryHref} variant="outline-light">
              {c.ctaSecondaryText}
            </ButtonLink>
          </div>
          <p className="mt-4 font-heading text-[13px] font-semibold text-white/70">{c.note}</p>

          <p className="mt-8 max-w-[30rem] border-t border-white/10 pt-5 text-xs leading-relaxed text-white/50">
            {c.disclaimer}
          </p>
        </div>
      </div>

      <ProductMock />
    </section>
  )
}

/* ------------------------------------------------------------------------ */

/**
 * Pin positions are percentages of /images/hero-map-florida.jpg (637×736,
 * OSM zoom 8, lon −83.05…−79.55, lat 25.25…28.85), computed from each
 * place's coordinates with the same Web Mercator maths that cut the image.
 * The client sits in West Palm Beach; the numbered results are towns
 * inside the 25-mile radius, west of the coast so none lands in the sea.
 */
const CLIENT = { x: 85.6, y: 59.7 } // West Palm Beach
const RESULTS = [
  { n: 1, x: 84.6, y: 53.7 }, // Jupiter
  { n: 2, x: 80.5, y: 59.9, active: true }, // Royal Palm Beach
  { n: 3, x: 85.7, y: 63.4 }, // Lantana
  { n: 4, x: 84.3, y: 69.2 }, // Boca Raton
  { n: 5, x: 78.5, y: 58.4 }, // Loxahatchee
]
/** The rest of the state's network, as quiet dots. */
const NETWORK = [
  { x: 77.2, y: 44.3 }, // Port St. Lucie
  { x: 83.2, y: 76.1 }, // Fort Lauderdale
  { x: 81.7, y: 85.8 }, // Miami
  { x: 76.9, y: 88.2 }, // Kendall
  { x: 69.7, y: 21.7 }, // Melbourne
  { x: 47.7, y: 8.7 }, // Orlando
  { x: 31.4, y: 22.8 }, // Lakeland
  { x: 16.9, y: 25.3 }, // Tampa
  { x: 11.7, y: 30.3 }, // St. Petersburg
  { x: 14.9, y: 42.3 }, // Sarasota
  { x: 33.7, y: 61.8 }, // Fort Myers
  { x: 36.0, y: 75.6 }, // Naples
]

/** The portal's real lifecycle (src/lib/referral-status.ts), first two done. */
const STATUSES = ['Received', 'Scheduled', 'MRI', 'Specialist', 'Final MMI']

/**
 * A picture of the attorney portal, drawn in HTML so it stays sharp. It is
 * decoration: hidden from assistive technology and from pointer events, and
 * only shown where there is room for it beside the copy.
 */
function ProductMock() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute bottom-[-1px] left-[calc(50%+1.5rem)] right-[-3rem] top-[176px] hidden select-none lg:block xl:left-[calc(50%+2.5rem)]"
    >
      <div className="flex h-full flex-col overflow-hidden rounded-t-xl bg-white shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)] ring-1 ring-white/10">
        {/* Browser chrome */}
        <div className="flex h-12 shrink-0 items-center gap-5 border-b-2 border-gold/60 bg-[#f7f3ea] px-5">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-gray-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-gray-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-gray-300" />
          </div>
          <span className="text-[13px] text-gray-600">844xpert.com · Attorney portal</span>
          {/* mr-12: the window bleeds 3rem off-screen. */}
          <span className="ml-auto mr-12 rounded-full border border-gray-200 bg-white px-3.5 py-1 text-[12px] text-gray-700">
            Client · <span className="font-medium text-navy">Home</span>
          </span>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 xl:grid-cols-[272px_1fr]">
          {/* Search panel: only from xl, where the window is wide enough for both. */}
          <div className="hidden space-y-6 border-r border-gray-100 px-5 py-6 xl:block">
            <MockField label="Client address">
              <div className="flex h-10 items-center gap-2 rounded-md border border-gray-200 px-3 text-[13px] text-gray-800">
                <MapPin className="h-3.5 w-3.5 text-gold-dark" />
                West Palm Beach, FL 33401
              </div>
            </MockField>
            <MockField label="Looking for">
              <div className="flex flex-wrap gap-2">
                <MockChip on>Medical</MockChip>
                <MockChip>Expert</MockChip>
                <MockChip>Body shop</MockChip>
              </div>
            </MockField>
            <MockField label="Within">
              <div className="relative mb-2 mt-3 h-1 rounded-full bg-gray-200">
                <div className="absolute inset-y-0 left-0 w-[42%] rounded-full bg-gold" />
                <div className="absolute left-[42%] top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-gold-dark bg-white" />
              </div>
              <span className="text-[13px] text-gray-700">25 miles</span>
            </MockField>
            <MockField label="Request status">
              <ol className="space-y-2">
                {STATUSES.map((s, i) => (
                  <li key={s} className="flex items-center gap-2.5 text-[12.5px]">
                    <span
                      className={cn(
                        'flex h-4 w-4 items-center justify-center rounded-full',
                        i < 2 ? 'bg-gold text-navy-dark' : 'border border-gray-300 bg-white'
                      )}
                    >
                      {i < 2 && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                    </span>
                    <span className={i < 2 ? 'font-medium text-navy' : 'text-gray-500'}>{s}</span>
                  </li>
                ))}
              </ol>
            </MockField>
          </div>

          {/* Results map */}
          <div className="flex min-h-0 flex-col px-5 pt-5">
            <p className="mb-4 shrink-0 whitespace-nowrap text-[14px] text-gray-700">
              Professionals near <span className="font-semibold text-navy">your client</span>
            </p>
            {/* The map is as tall as the panel and pinned to its right, 3rem in
                (the window bleeds 3rem off-screen), so the client and the
                radius stay in view; any spare width is the ocean colour. */}
            <div className="relative min-h-0 flex-1 overflow-hidden rounded-t-lg bg-[#aad3df]">
              <div className="absolute inset-y-0 right-12 aspect-[637/736]">
                <Image src="/images/hero-map-florida.jpg" alt="" fill sizes="560px" className="object-cover" priority />
                {/* 25-mile radius around the client, to scale. */}
                <div
                  className="absolute aspect-square w-[23%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-gold-dark bg-gold/20"
                  style={{ left: `${CLIENT.x}%`, top: `${CLIENT.y}%` }}
                />
                {NETWORK.map((p) => (
                  <span
                    key={`${p.x}-${p.y}`}
                    className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-navy/70 ring-2 ring-white/80"
                    style={{ left: `${p.x}%`, top: `${p.y}%` }}
                  />
                ))}
                <span
                  className="absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600 ring-[3px] ring-white"
                  style={{ left: `${CLIENT.x}%`, top: `${CLIENT.y}%` }}
                />
                {RESULTS.map((p) => (
                  <span
                    key={p.n}
                    className={cn(
                      display.className,
                      'absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full shadow-md',
                      p.active
                        ? 'z-10 h-6 w-6 bg-navy text-[12px] text-gold-light ring-2 ring-gold'
                        : 'h-[18px] w-[18px] bg-gold text-[10px] text-navy-dark ring-[1.5px] ring-navy/80'
                    )}
                    style={{ left: `${p.x}%`, top: `${p.y}%` }}
                  >
                    {p.n}
                  </span>
                ))}
              </div>

              {/* Search and filters float over the map, as in the portal. */}
              <div className="absolute left-3 top-3 space-y-2">
                <div className="flex h-10 w-[250px] items-center gap-2 rounded-md bg-white px-3 text-[12.5px] text-gray-400 shadow-md">
                  <Search className="h-3.5 w-3.5 text-navy" />
                  Client address or ZIP
                </div>
                <div className="flex gap-1.5 xl:hidden">
                  <MockChip on>Medical</MockChip>
                  <MockChip>Expert</MockChip>
                  <MockChip>Body shop</MockChip>
                </div>
              </div>

              {/* The selected result. */}
              <div className="absolute bottom-4 left-3 flex w-[300px] items-center justify-between gap-3 rounded-md bg-white px-4 py-3 shadow-lg">
                <div className="min-w-0">
                  <p className="truncate font-heading text-[13px] font-bold text-navy">Spine &amp; rehab center</p>
                  <p className="truncate text-[11.5px] text-gray-500">Chiropractic · 11.8 mi</p>
                </div>
                <span className="shrink-0 rounded-[3px] bg-gold px-3 py-1.5 font-heading text-[10.5px] font-bold uppercase tracking-[0.1em] text-navy-dark">
                  Request
                </span>
              </div>

              <span className="absolute bottom-1 right-14 rounded-sm bg-white/75 px-1.5 py-0.5 text-[9px] text-gray-600">
                © OpenStreetMap contributors
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function MockField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-2 font-heading text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-500">{label}</p>
      {children}
    </div>
  )
}

function MockChip({ on, children }: { on?: boolean; children: ReactNode }) {
  return (
    <span
      className={cn(
        'rounded-md border px-3 py-1.5 text-[12px] shadow-sm',
        on ? 'border-navy bg-navy font-medium text-white' : 'border-gray-200 bg-white text-gray-700'
      )}
    >
      {children}
    </span>
  )
}
