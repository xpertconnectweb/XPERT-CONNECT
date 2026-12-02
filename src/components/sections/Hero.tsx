import { Fragment, type ReactNode } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Libre_Caslon_Display, Libre_Caslon_Text } from 'next/font/google'
import { Phone, MapPin, ChevronDown, Scale, Stethoscope, Car } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { HeroData } from '@/lib/landing-content'

/**
 * The home page's opening screen, rebuilt on 2026-12-01 after a reference the
 * client sent (an injury-care platform's hero): gold letter-spaced eyebrow, a
 * serif headline with one italic gold word, a plain navy field, two square
 * buttons and a line of specialties — and, from `lg`, a mock of the product
 * on the right, bleeding off the edge and cut by the section's bottom.
 *
 * The headline's three nouns are the three things Xpert finds you: a clinic
 * (care), an attorney (case) and a body shop (car).
 */

// Only this section uses them, so they load with it rather than site-wide.
const display = Libre_Caslon_Display({ subsets: ['latin'], weight: '400', display: 'swap' })
const displayItalic = Libre_Caslon_Text({ subsets: ['latin'], weight: '400', style: 'italic', display: 'swap' })

const defaults: HeroData = {
  // Non-breaking, so the line wraps before the place, not inside it.
  eyebrow: 'The accident-recovery network for Florida & Minnesota',
  headlineLead: 'One trusted network for your',
  headlineAccent: 'care',
  headlineTail: ', your case and your car.',
  subtitle:
    'Xpert Connect links accident victims with personal injury attorneys, injury clinics and collision repair shops across Florida and Minnesota. Find a lawyer, get treated and get your car fixed with one call.',
  disclaimer:
    'We are not attorneys and do not provide legal advice. We connect you with licensed professionals in our network.',
  ctaPrimaryText: 'Call 1-844-XPERT-NOW',
  ctaPrimaryHref: 'tel:+18449737866',
  ctaSecondaryText: 'Explore the directory',
  ctaSecondaryHref: '/directory',
  specialties: ['Personal injury attorneys', 'Injury clinics', 'Body shops'],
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
      <div className="container relative z-10 mx-auto flex w-full px-6 pb-20 pt-[164px] sm:px-8 lg:items-center lg:px-10 lg:pb-16 lg:pt-[176px]">
        <div className="max-w-xl lg:max-w-[28rem] xl:max-w-[36rem]">
          <p className="mb-6 font-heading text-[11px] font-semibold uppercase leading-[1.9] tracking-[0.3em] text-gold-light sm:text-xs">
            {c.eyebrow}
          </p>

          <h1
            className={cn(
              display.className,
              'mb-7 text-[2.15rem] font-normal leading-[1.12] tracking-[-0.01em] text-white sm:text-5xl lg:text-[3.1rem] xl:text-[3.6rem] xl:leading-[1.06]'
            )}
          >
            {c.headlineLead}{' '}
            <em className={cn(displayItalic.className, 'text-gold-light')}>
              {c.headlineAccent}
            </em>
            {c.headlineTail}
          </h1>

          <p className="mb-10 max-w-[34rem] text-[1.0625rem] leading-[1.75] text-white/75 lg:text-lg">
            {c.subtitle}
          </p>

          <div className="mb-10 flex flex-col gap-4 sm:flex-row lg:flex-col xl:flex-row">
            <Link
              href={c.ctaPrimaryHref}
              className="inline-flex h-14 items-center justify-center gap-2.5 whitespace-nowrap rounded-[3px] bg-gold px-8 font-heading text-[15px] font-semibold text-navy-dark shadow-lg shadow-black/20 transition-colors hover:bg-gold-light focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-light focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
            >
              <Phone className="h-4 w-4" aria-hidden />
              {c.ctaPrimaryText}
            </Link>
            <Link
              href={c.ctaSecondaryHref}
              className="inline-flex h-14 items-center justify-center whitespace-nowrap rounded-[3px] border border-white/40 px-8 font-heading text-[15px] font-semibold text-white transition-colors hover:border-white/70 hover:bg-white/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              {c.ctaSecondaryText}
            </Link>
          </div>

          <p className="font-heading text-[11px] font-semibold uppercase leading-[1.9] tracking-[0.25em] text-white/55 sm:text-xs xl:tracking-[0.2em]">
            {/* Each specialty stays whole; lines break only between them. */}
            {c.specialties.map((s, i) => (
              <Fragment key={s}>
                <span className="whitespace-nowrap">
                  {s}
                  {i < c.specialties.length - 1 && <span className="pl-2">·</span>}
                </span>
                {i < c.specialties.length - 1 && ' '}
              </Fragment>
            ))}
          </p>

          <p className="mt-6 max-w-[30rem] border-t border-white/10 pt-5 text-xs leading-relaxed text-white/50">
            {c.disclaimer}
          </p>
        </div>
      </div>

      <ProductMock />
    </section>
  )
}

/* ------------------------------------------------------------------------ */

/** Pin positions are percentages of /images/hero-map-florida.jpg (637×736,
 *  OSM zoom 8, lon −83.05…−79.55, lat 25.25…28.85), computed from each
 *  city's coordinates with the same Web Mercator maths that cut the image. */
const PINS: { x: number; y: number; kind: 'attorney' | 'clinic' | 'shop' }[] = [
  // Inside the 25-mile search radius around West Palm Beach
  { x: 85.6, y: 59.7, kind: 'attorney' }, // West Palm Beach
  { x: 84.6, y: 53.7, kind: 'shop' }, // Jupiter
  { x: 80.3, y: 61.2, kind: 'clinic' }, // Wellington
  { x: 85.3, y: 64.9, kind: 'shop' }, // Boynton Beach
  { x: 84.3, y: 69.2, kind: 'attorney' }, // Boca Raton
  // The rest of the state
  { x: 77.2, y: 44.3, kind: 'clinic' }, // Port St. Lucie
  { x: 79.4, y: 72.0, kind: 'clinic' }, // Coral Springs
  { x: 83.2, y: 76.1, kind: 'attorney' }, // Fort Lauderdale
  { x: 81.7, y: 85.8, kind: 'attorney' }, // Miami
  { x: 76.9, y: 88.2, kind: 'clinic' }, // Kendall
  { x: 73.4, y: 94.0, kind: 'shop' }, // Homestead
  { x: 69.7, y: 21.7, kind: 'clinic' }, // Melbourne
  { x: 47.7, y: 8.7, kind: 'attorney' }, // Orlando
  { x: 46.9, y: 15.8, kind: 'shop' }, // Kissimmee
  { x: 31.4, y: 22.8, kind: 'clinic' }, // Lakeland
  { x: 16.9, y: 25.3, kind: 'attorney' }, // Tampa
  { x: 11.7, y: 30.3, kind: 'shop' }, // St. Petersburg
  { x: 14.9, y: 42.3, kind: 'clinic' }, // Sarasota
  { x: 33.7, y: 61.8, kind: 'attorney' }, // Fort Myers
  { x: 36.0, y: 75.6, kind: 'shop' }, // Naples
]

const PIN_STYLE = {
  attorney: { icon: Scale, className: 'bg-navy text-gold-light' },
  clinic: { icon: Stethoscope, className: 'bg-sky-500 text-white' },
  shop: { icon: Car, className: 'bg-red-500 text-white' },
} as const

/**
 * A picture of the directory search, drawn in HTML so it stays sharp. It is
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
          <span className="text-[13px] text-gray-600">844xpert.com/directory</span>
          <span className="ml-auto rounded-full border border-gray-200 bg-white px-3.5 py-1 text-[12px] text-gray-700">
            Case · <span className="font-medium text-navy">Auto accident</span>
          </span>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 xl:grid-cols-[268px_1fr]">
          {/* Search panel: only from xl, where the window is wide enough for both. */}
          <div className="hidden space-y-6 border-r border-gray-100 px-5 py-6 xl:block">
            <MockField label="I need">
              <div className="flex flex-wrap gap-2">
                <MockChip on>Attorney</MockChip>
                <MockChip>Clinic</MockChip>
                <MockChip>Body shop</MockChip>
              </div>
            </MockField>
            <MockField label="Near">
              <div className="flex h-10 items-center gap-2 rounded-md border border-gray-200 px-3 text-[13px] text-gray-800">
                <MapPin className="h-3.5 w-3.5 text-gold-dark" />
                West Palm Beach, FL 33401
              </div>
            </MockField>
            <MockField label="Within">
              <div className="relative mb-2 mt-3 h-1 rounded-full bg-gray-200">
                <div className="absolute inset-y-0 left-0 w-[42%] rounded-full bg-gold" />
                <div className="absolute left-[42%] top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-gold-dark bg-white" />
              </div>
              <span className="text-[13px] text-gray-700">25 miles</span>
            </MockField>
            <MockField label="Accident type">
              <div className="flex flex-wrap gap-2">
                <MockChip on>Auto</MockChip>
                <MockChip>Slip &amp; fall</MockChip>
                <MockChip>Work injury</MockChip>
                <MockChip>Other</MockChip>
              </div>
            </MockField>
            <MockField label="Language">
              <div className="flex h-10 items-center justify-between rounded-md border border-gray-200 px-3 text-[13px] text-gray-800">
                English · Español
                <ChevronDown className="h-3.5 w-3.5 text-gray-500" />
              </div>
            </MockField>
          </div>

          {/* Results map */}
          <div className="flex min-h-0 flex-col px-5 pt-5">
            <p className="mb-4 shrink-0 whitespace-nowrap text-[14px] text-gray-700">
              Professionals near <span className="font-semibold text-navy">West Palm Beach, FL</span>
            </p>
            {/* The map is as tall as the panel and pinned to its right, 3rem in
                (the window bleeds 3rem off-screen), so the search address and
                its radius stay in view; any spare width is the ocean colour. */}
            <div className="relative min-h-0 flex-1 overflow-hidden rounded-t-lg bg-[#aad3df]">
              <div className="absolute inset-y-0 right-12 aspect-[637/736]">
                <Image
                  src="/images/hero-map-florida.jpg"
                  alt=""
                  fill
                  sizes="560px"
                  className="object-cover"
                  priority
                />
                {/* 25-mile radius around the search address, to scale. */}
                <div className="absolute left-[85.6%] top-[59.7%] aspect-square w-[23%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-gold-dark bg-gold/25" />
                {PINS.map((p) => {
                  const s = PIN_STYLE[p.kind]
                  return (
                    <span
                      key={`${p.x}-${p.y}`}
                      className={cn(
                        'absolute flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full shadow-md ring-2 ring-white',
                        s.className
                      )}
                      style={{ left: `${p.x}%`, top: `${p.y}%` }}
                    >
                      <s.icon className="h-2.5 w-2.5" />
                    </span>
                  )
                })}
              </div>
              {/* Legend, on the map's visible left edge. */}
              <div className="absolute left-3 top-3 flex flex-col gap-1.5 rounded-md bg-white/95 px-3 py-2.5 text-[11px] text-gray-700 shadow-md">
                <Legend kind="attorney">Attorneys</Legend>
                <Legend kind="clinic">Clinics</Legend>
                <Legend kind="shop">Body shops</Legend>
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
        'rounded-md border px-3 py-1.5 text-[12px]',
        on ? 'border-navy bg-navy font-medium text-white' : 'border-gray-200 text-gray-700'
      )}
    >
      {children}
    </span>
  )
}

function Legend({ kind, children }: { kind: keyof typeof PIN_STYLE; children: ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn('h-2.5 w-2.5 rounded-full', PIN_STYLE[kind].className)} />
      {children}
    </span>
  )
}
