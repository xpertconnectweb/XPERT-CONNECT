'use client'

import { Check, MapPin, Search, ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/utils'
import { DEMO_KINDS, DEMO_STATUSES, STREET_MAP, usePortalDemo, useStatusWalk } from './portal-demo'

/**
 * A picture of the attorney portal's map that behaves like it: the
 * client's address, a search radius, numbered professionals around it and
 * the one selected. Tap a type, a pin, Home or Work, or the request button.
 *
 * Drawn, not photographed, so it stays sharp at any size and needs no
 * tiles. The palette is OpenStreetMap's (beige land, white roads, green
 * park, blue water), which the client chose for the real map in August
 * 2026. It is an illustration with sample data: hidden from assistive
 * technology and out of the tab order.
 */

export interface MapCardProps {
  searchPlaceholder?: string
  /** The Home / Work switch of the For Attorneys page. */
  homeWork?: boolean
  /** Label of the request button. */
  cta?: string
  className?: string
  /** Taller map for the side-by-side layouts. */
  tall?: boolean
  /**
   * Freezes the picture on one moment of the search, for the For Attorneys
   * walkthrough: 1 the address, 2 the pins, 3 the chosen provider, 4 the
   * request and its status. Without it the picture plays on its own.
   */
  stage?: 1 | 2 | 3 | 4
}

export function MapCard({ searchPlaceholder = 'Client address or ZIP', homeWork, cta = 'Request', className, tall, stage }: MapCardProps) {
  const demo = usePortalDemo(STREET_MAP, { autoplay: stage === undefined || stage === 3, cycleKinds: stage === undefined })
  const { anchor, ranked, selected } = demo
  const showPins = stage === undefined || stage >= 2
  const showSelection = stage === undefined || stage >= 3
  const sent = stage === 4 || (stage === undefined && demo.sent)
  const statusDone = useStatusWalk(`${stage}-${selected?.id}-${sent}`, { start: 1, active: sent })
  const where = anchor.key === 'Home' ? "client's home" : "client's work"

  return (
    <div
      aria-hidden
      {...demo.rootProps}
      className={cn(
        'relative select-none overflow-hidden rounded-3xl bg-[#f2efe9] shadow-float ring-1 ring-black/5',
        tall ? 'aspect-[4/4.4] sm:aspect-[4/3.7]' : 'aspect-[4/4.5] sm:aspect-[4/3.4]',
        className
      )}
    >
      <MapArt />

      {/* The line from the client to the chosen professional. */}
      {showSelection && selected && (
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <line
            x1={anchor.x}
            y1={anchor.y}
            x2={selected.x}
            y2={selected.y}
            stroke="#1a2a4a"
            strokeWidth="2"
            strokeDasharray="5 3"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className="animate-dash"
          />
        </svg>
      )}

      {/* Search radius and the client. Both glide when Home / Work changes. */}
      <div
        className="absolute aspect-square w-[62%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-gold-dark/80 bg-gold/10 transition-[left,top] duration-700 ease-out"
        style={{ left: `${anchor.x}%`, top: `${anchor.y}%` }}
      />
      <span
        className="absolute flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center transition-[left,top] duration-700 ease-out"
        style={{ left: `${anchor.x}%`, top: `${anchor.y}%` }}
      >
        <span className="absolute h-5 w-5 animate-radar rounded-full bg-blue-500/50" />
        <span className="absolute h-8 w-8 rounded-full bg-blue-500/20" />
        <span className="relative h-4 w-4 rounded-full bg-blue-600 shadow-md ring-[3px] ring-white" />
      </span>

      {showPins &&
        ranked.map((p) => {
          const active = showSelection && p.id === selected?.id
          return (
            <span
              key={p.id}
              onClick={() => demo.pickPlace(p.id)}
              onPointerEnter={(e) => e.pointerType === 'mouse' && demo.pickPlace(p.id)}
              className={cn(
                'absolute flex -translate-x-1/2 -translate-y-1/2 animate-pin-pop cursor-pointer items-center justify-center rounded-full font-heading font-extrabold shadow-md transition-[width,height,background-color,color,box-shadow] duration-300',
                active
                  ? 'z-10 h-10 w-10 bg-navy text-[16px] text-gold-light shadow-xl shadow-navy/40 ring-[3px] ring-gold'
                  : 'h-7 w-7 bg-gold text-[13px] text-navy-dark ring-2 ring-navy/80 hover:bg-gold-light'
              )}
              style={{ left: `${p.x}%`, top: `${p.y}%`, animationDelay: `${p.n * 70}ms` }}
            >
              {p.n}
            </span>
          )
        })}

      {/* Search and filters, floating over the map like the real portal. */}
      <div className="absolute inset-x-3 top-3 space-y-2.5 sm:inset-x-4 sm:top-4">
        <div className="flex gap-2">
          <div
            className={cn(
              'flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-xl bg-white px-3.5 text-[13px] shadow-md transition-shadow',
              stage === 1 && 'ring-2 ring-gold'
            )}
          >
            <Search className="h-4 w-4 shrink-0 text-navy" />
            {stage === undefined ? (
              <span className="truncate text-gray-400">{searchPlaceholder}</span>
            ) : (
              <span
                key={`${stage === 1}-${anchor.key}`}
                className={cn('inline-block overflow-hidden whitespace-nowrap font-medium text-navy', stage === 1 && 'animate-typing')}
              >
                {anchor.address}
              </span>
            )}
            {stage === 1 && <span className="-ml-1.5 h-4 w-px shrink-0 animate-caret bg-navy" />}
          </div>
          {homeWork && (
            <div className="flex shrink-0 overflow-hidden rounded-xl bg-white p-1 font-heading text-[11px] font-bold uppercase tracking-[0.08em] shadow-md">
              {STREET_MAP.anchors.map((a) => (
                <span
                  key={a.key}
                  onClick={() => demo.pickAnchor(a.key)}
                  className={cn(
                    'flex cursor-pointer items-center rounded-lg px-2.5 transition-colors duration-300',
                    a.key === anchor.key ? 'bg-navy text-white' : 'text-navy hover:bg-navy/10'
                  )}
                >
                  {a.key}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {DEMO_KINDS.map((k) => (
            <span
              key={k}
              onClick={() => demo.pickKind(k)}
              className={cn(
                'cursor-pointer rounded-full px-3.5 py-1.5 font-heading text-[11px] font-bold shadow-sm transition-all duration-300 hover:-translate-y-px',
                k === demo.kind ? 'bg-navy text-white shadow-md' : 'bg-white text-navy hover:bg-gold/20',
                stage === 2 && k === demo.kind && 'ring-2 ring-gold ring-offset-1 ring-offset-transparent'
              )}
            >
              {k}
            </span>
          ))}
        </div>
      </div>

      {/* What the portal is telling the attorney at this point. */}
      <div className="absolute inset-x-3 bottom-3 rounded-2xl bg-white/95 px-4 py-3 shadow-xl backdrop-blur sm:inset-x-4 sm:bottom-4">
        {stage === 1 ? (
          <div key="s1" className="flex animate-fade-in items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600/10 text-blue-600">
              <MapPin className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate font-heading text-[13px] font-bold text-navy">Searching around your {where}</p>
              <p className="truncate text-[11.5px] text-gray-500">ZIP, city, or full address</p>
            </div>
          </div>
        ) : stage === 2 ? (
          <div key={`s2-${demo.kind}`} className="flex animate-fade-in items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-heading text-[13px] font-bold text-navy">
                {ranked.length} {demo.kind === 'Body shop' ? 'body shops' : demo.kind === 'Expert' ? 'experts' : 'medical providers'} nearby
              </p>
              <p className="truncate text-[11.5px] text-gray-500">Within 5 miles of your {where}</p>
            </div>
            <span className="flex shrink-0 -space-x-1.5">
              {ranked.slice(0, 4).map((p) => (
                <span key={p.id} className="flex h-6 w-6 items-center justify-center rounded-full bg-gold font-heading text-[10px] font-extrabold text-navy-dark ring-2 ring-white">
                  {p.n}
                </span>
              ))}
            </span>
          </div>
        ) : sent ? (
          <div key={`sent-${selected?.id}`} className="animate-fade-in">
            <div className="mb-2.5 flex items-center gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                <Check className="h-3 w-3" strokeWidth={3.5} />
              </span>
              <p className="truncate font-heading text-[13px] font-bold text-navy">Request sent to {selected?.name}</p>
            </div>
            <StatusTrack done={statusDone} />
          </div>
        ) : (
          selected && (
            <div className="flex items-center justify-between gap-3">
              <div key={selected.id} className="min-w-0 animate-fade-in">
                <p className="truncate font-heading text-[13px] font-bold text-navy">{selected.name}</p>
                <p className="truncate text-[11.5px] text-gray-500">
                  {selected.specialty} · {selected.miles.toFixed(1)} mi from {where}
                </p>
                {stage === 3 && (
                  <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-gold/15 px-2 py-0.5 font-heading text-[9.5px] font-bold uppercase tracking-[0.1em] text-gold-dark">
                    <ShieldCheck className="h-3 w-3" />
                    Credentials reviewed
                  </p>
                )}
              </div>
              <span
                onClick={demo.send}
                className="shrink-0 cursor-pointer rounded-lg bg-gold px-3.5 py-2 font-heading text-[11px] font-bold uppercase tracking-[0.08em] text-navy-dark shadow-md shadow-gold/30 transition-all duration-300 hover:-translate-y-0.5 hover:bg-gold-light"
              >
                {cta}
              </span>
            </div>
          )
        )}
      </div>
    </div>
  )
}

/** The request's lifecycle as a row of dots that fill one by one. */
export function StatusTrack({ done, className }: { done: number; className?: string }) {
  return (
    <ol className={cn('flex items-start', className)}>
      {DEMO_STATUSES.map((s, i) => (
        <li key={s} className="relative flex min-w-0 flex-1 flex-col items-center gap-1">
          {i > 0 && (
            <span className="absolute right-1/2 top-[5px] h-0.5 w-full bg-gray-200">
              <span
                className={cn('block h-full origin-left bg-gold transition-transform duration-500', i < done ? 'scale-x-100' : 'scale-x-0')}
              />
            </span>
          )}
          <span
            className={cn(
              'relative z-10 h-3 w-3 rounded-full border-2 transition-colors duration-500',
              i < done ? 'border-gold bg-gold' : 'border-gray-300 bg-white'
            )}
          />
          <span className={cn('truncate text-[9.5px] font-semibold transition-colors duration-500', i < done ? 'text-navy' : 'text-gray-400')}>
            {s}
          </span>
        </li>
      ))}
    </ol>
  )
}

/** Streets, a park and a shoreline, in OpenStreetMap's colours. */
function MapArt() {
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice">
      <rect width="400" height="400" fill="#f2efe9" />
      {/* City blocks */}
      <g fill="#e9e4da">
        <rect x="18" y="96" width="96" height="70" rx="3" />
        <rect x="138" y="96" width="108" height="70" rx="3" />
        <rect x="270" y="96" width="112" height="70" rx="3" />
        <rect x="18" y="190" width="96" height="84" rx="3" />
        <rect x="138" y="190" width="108" height="84" rx="3" />
        <rect x="18" y="298" width="96" height="84" rx="3" />
        <rect x="138" y="298" width="108" height="84" rx="3" />
        <rect x="270" y="298" width="112" height="84" rx="3" />
      </g>
      {/* Park */}
      <rect x="270" y="190" width="112" height="84" rx="4" fill="#cdebb0" />
      <circle cx="300" cy="222" r="9" fill="#b9dd98" />
      <circle cx="342" cy="246" r="12" fill="#b9dd98" />
      {/* Water */}
      <path d="M0 330 C 60 310, 90 360, 150 372 S 230 400, 260 400 L 0 400 Z" fill="#aad3df" />
      {/* Roads */}
      <g stroke="#ffffff" strokeLinecap="round">
        <line x1="0" y1="180" x2="400" y2="176" strokeWidth="14" />
        <line x1="0" y1="286" x2="400" y2="290" strokeWidth="10" />
        <line x1="0" y1="84" x2="400" y2="86" strokeWidth="10" />
        <line x1="126" y1="0" x2="128" y2="400" strokeWidth="12" />
        <line x1="258" y1="0" x2="256" y2="400" strokeWidth="10" />
        <line x1="8" y1="0" x2="10" y2="400" strokeWidth="6" />
        <line x1="392" y1="0" x2="390" y2="400" strokeWidth="6" />
      </g>
      {/* A main road in OSM's yellow */}
      <line x1="0" y1="180" x2="400" y2="176" stroke="#f7e3a3" strokeWidth="6" strokeLinecap="round" />
    </svg>
  )
}
