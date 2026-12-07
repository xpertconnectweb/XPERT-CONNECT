'use client'

import type { ReactNode } from 'react'
import Image from 'next/image'
import { Check, MapPin, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { DEMO_KINDS, DEMO_STATUSES, FLORIDA_MAP, usePortalDemo, useStatusWalk, type DemoKind } from './portal-demo'

/** The rest of the state's network, as quiet dots (percent of the map image). */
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

/**
 * The attorney portal, drawn in HTML beside the home hero's copy from
 * `lg`, where there is room for it. It runs: the selection walks through
 * the nearest professionals, the request status advances, and a visitor
 * with a mouse can pick the type, the pin, Home or Work, and send the
 * request. It is an illustration with sample data, so it is hidden from
 * assistive technology and out of the tab order.
 */
export function HeroPortalMock() {
  const demo = usePortalDemo(FLORIDA_MAP, { intervalMs: 2800 })
  const { anchor, ranked, selected, sent } = demo
  const statusDone = useStatusWalk(`${selected?.id}-${sent}`, { start: sent ? 1 : 2 })

  return (
    <div
      aria-hidden
      {...demo.rootProps}
      className="absolute bottom-[-1px] left-[calc(50%+1.5rem)] right-[-3rem] top-[176px] hidden animate-fade-up select-none [animation-delay:150ms] lg:block xl:left-[calc(50%+2.5rem)]"
    >
      <div className="flex h-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-float ring-1 ring-white/10">
        {/* Browser chrome */}
        <div className="flex h-12 shrink-0 items-center gap-5 border-b-2 border-gold/60 bg-[#f7f3ea] px-5">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ec6a5e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#f4bf4f]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#61c554]" />
          </div>
          <span className="text-[13px] text-gray-600">844xpert.com · Attorney portal</span>
          {/* mr-12: the window bleeds 3rem off-screen. */}
          <span className="ml-auto mr-12 flex items-center gap-2 text-[12px] text-gray-600">
            Client
            <span className="flex rounded-full border border-gray-200 bg-white p-0.5 font-medium">
              {FLORIDA_MAP.anchors.map((a) => (
                <span
                  key={a.key}
                  onClick={() => demo.pickAnchor(a.key)}
                  className={cn(
                    'cursor-pointer rounded-full px-3 py-0.5 transition-colors duration-300',
                    a.key === anchor.key ? 'bg-navy text-white' : 'text-gray-600 hover:text-navy'
                  )}
                >
                  {a.key}
                </span>
              ))}
            </span>
          </span>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 xl:grid-cols-[272px_1fr]">
          {/* Search panel: only from xl, where the window is wide enough for both. */}
          <div className="hidden space-y-6 border-r border-gray-100 px-5 py-6 xl:block">
            <MockField label="Client address">
              <div className="flex h-10 items-center gap-2 rounded-lg border border-gray-200 px-3 text-[13px] text-gray-800">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-gold-dark" />
                <span key={anchor.key} className="animate-fade-in truncate">
                  {anchor.address}
                </span>
              </div>
            </MockField>
            <MockField label="Looking for">
              <div className="flex flex-wrap gap-2">
                {DEMO_KINDS.map((k) => (
                  <MockChip key={k} on={k === demo.kind} onPick={() => demo.pickKind(k)}>
                    {k}
                  </MockChip>
                ))}
              </div>
            </MockField>
            <MockField label="Within">
              <div className="relative mb-2 mt-3 h-1 rounded-full bg-gray-200">
                <div className="absolute inset-y-0 left-0 w-[42%] rounded-full bg-gold" />
                <div className="absolute left-[42%] top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-gold-dark bg-white shadow" />
              </div>
              <span className="text-[13px] text-gray-700">25 miles</span>
            </MockField>
            <MockField label="Request status">
              <ol className="space-y-2">
                {DEMO_STATUSES.map((s, i) => {
                  const done = i < statusDone
                  return (
                    <li key={s} className="flex items-center gap-2.5 text-[12.5px]">
                      <span
                        className={cn(
                          'flex h-4 w-4 items-center justify-center rounded-full transition-all duration-500',
                          done ? 'bg-gold text-navy-dark' : 'border border-gray-300 bg-white',
                          i === statusDone - 1 && 'ring-4 ring-gold/25'
                        )}
                      >
                        <Check
                          className={cn('h-2.5 w-2.5 transition-transform duration-300', done ? 'scale-100' : 'scale-0')}
                          strokeWidth={3}
                        />
                      </span>
                      <span className={cn('transition-colors duration-500', done ? 'font-medium text-navy' : 'text-gray-500')}>{s}</span>
                    </li>
                  )
                })}
              </ol>
            </MockField>
          </div>

          {/* Results map */}
          <div className="flex min-h-0 flex-col px-5 pt-5">
            <p className="mb-4 shrink-0 whitespace-nowrap text-[14px] text-gray-700">
              <span key={demo.kind} className="inline-block animate-fade-in font-semibold text-navy">
                {ranked.length} {kindNoun(demo.kind)}
              </span>{' '}
              near <span className="font-semibold text-navy">your client&apos;s {anchor.key.toLowerCase()}</span>
            </p>
            {/* The map is as tall as the panel and pinned to its right, 3rem in
                (the window bleeds 3rem off-screen), so the client and the
                radius stay in view; any spare width is the ocean colour. */}
            <div className="relative min-h-0 flex-1 overflow-hidden rounded-t-xl bg-[#aad3df]">
              <div className="absolute inset-y-0 right-12 aspect-[637/736]">
                <Image src="/images/hero-map-florida.jpg" alt="" fill sizes="560px" className="object-cover" priority />
                {/* 25-mile radius around the client, to scale. */}
                <div
                  className="absolute aspect-square w-[23%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-gold-dark bg-gold/20 transition-[left,top] duration-700 ease-out"
                  style={{ left: `${anchor.x}%`, top: `${anchor.y}%` }}
                />
                {NETWORK.map((p) => (
                  <span
                    key={`${p.x}-${p.y}`}
                    className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-navy/70 ring-2 ring-white/80"
                    style={{ left: `${p.x}%`, top: `${p.y}%` }}
                  />
                ))}
                {selected && (
                  <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                    <line
                      x1={anchor.x}
                      y1={anchor.y}
                      x2={selected.x}
                      y2={selected.y}
                      stroke="#1a2a4a"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                      className="animate-dash"
                    />
                  </svg>
                )}
                <span
                  className="absolute flex h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 items-center justify-center transition-[left,top] duration-700 ease-out"
                  style={{ left: `${anchor.x}%`, top: `${anchor.y}%` }}
                >
                  <span className="absolute h-3.5 w-3.5 animate-radar rounded-full bg-blue-500/60" />
                  <span className="relative h-3.5 w-3.5 rounded-full bg-blue-600 ring-[3px] ring-white" />
                </span>
                {ranked.map((p) => {
                  const active = p.id === selected?.id
                  return (
                    <span
                      key={p.id}
                      onClick={() => demo.pickPlace(p.id)}
                      onPointerEnter={(e) => e.pointerType === 'mouse' && demo.pickPlace(p.id)}
                      className={cn(
                        'absolute flex -translate-x-1/2 -translate-y-1/2 animate-pin-pop cursor-pointer items-center justify-center rounded-full font-heading font-extrabold shadow-md transition-[width,height,background-color,color] duration-300',
                        active
                          ? 'z-10 h-7 w-7 bg-navy text-[12px] text-gold-light ring-2 ring-gold'
                          : 'h-5 w-5 bg-gold text-[10px] text-navy-dark ring-[1.5px] ring-navy/80 hover:bg-gold-light'
                      )}
                      style={{ left: `${p.x}%`, top: `${p.y}%`, animationDelay: `${p.n * 70}ms` }}
                    >
                      {p.n}
                    </span>
                  )
                })}
              </div>

              {/* Search and filters float over the map, as in the portal. */}
              <div className="absolute left-3 top-3 space-y-2">
                <div className="flex h-10 w-[250px] items-center gap-2 rounded-lg bg-white px-3 text-[12.5px] text-gray-400 shadow-md">
                  <Search className="h-3.5 w-3.5 text-navy" />
                  Client address or ZIP
                </div>
                <div className="flex gap-1.5 xl:hidden">
                  {DEMO_KINDS.map((k) => (
                    <MockChip key={k} on={k === demo.kind} onPick={() => demo.pickKind(k)}>
                      {k}
                    </MockChip>
                  ))}
                </div>
              </div>

              {/* The selected result. */}
              <div className="absolute bottom-4 left-3 flex w-[310px] items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 shadow-xl">
                {selected && (
                  <div key={selected.id} className="min-w-0 animate-fade-in">
                    <p className="truncate font-heading text-[13px] font-bold text-navy">{selected.name}</p>
                    <p className="truncate text-[11.5px] text-gray-500">
                      {selected.specialty} · {selected.miles.toFixed(1)} mi
                    </p>
                  </div>
                )}
                <span
                  onClick={demo.send}
                  className={cn(
                    'flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 font-heading text-[10.5px] font-bold uppercase tracking-[0.08em] transition-all duration-300',
                    sent ? 'bg-emerald-500 text-white' : 'bg-gold text-navy-dark shadow-md shadow-gold/30 hover:-translate-y-0.5 hover:bg-gold-light'
                  )}
                >
                  {sent && <Check className="h-3 w-3" strokeWidth={3.5} />}
                  {sent ? 'Sent' : 'Request'}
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

function kindNoun(kind: DemoKind): string {
  return kind === 'Medical' ? 'medical providers' : kind === 'Expert' ? 'experts' : 'body shops'
}

function MockField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-2 font-heading text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-500">{label}</p>
      {children}
    </div>
  )
}

function MockChip({ on, onPick, children }: { on?: boolean; onPick: () => void; children: ReactNode }) {
  return (
    <span
      onClick={onPick}
      className={cn(
        'cursor-pointer rounded-lg border px-3 py-1.5 text-[12px] shadow-sm transition-all duration-300 hover:-translate-y-px',
        on ? 'border-navy bg-navy font-medium text-white' : 'border-gray-200 bg-white text-gray-700 hover:border-gold hover:bg-gold/10'
      )}
    >
      {children}
    </span>
  )
}
