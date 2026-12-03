import { Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { display } from '@/lib/fonts'

/**
 * A picture of the attorney portal's map: the client's address, a search
 * radius, numbered professionals around it and the one selected.
 *
 * Drawn, not photographed, so it stays sharp at any size and needs no
 * tiles. The palette is OpenStreetMap's (beige land, white roads, green
 * park, blue water), which the client chose for the real map in August
 * 2026. It is decoration: hidden from assistive technology.
 */

/** Percent positions inside the map area; the client sits at the centre. */
const PINS = [
  { n: 1, x: 32, y: 40 },
  { n: 2, x: 67, y: 36, active: true },
  { n: 3, x: 77, y: 58 },
  { n: 4, x: 27, y: 63 },
  { n: 5, x: 50, y: 74 },
]

export interface MapCardProps {
  searchPlaceholder?: string
  /** The Home / Work switch of the For Attorneys page. */
  homeWork?: boolean
  result: { name: string; meta: string; cta: string }
  className?: string
  /** Taller map for the side-by-side layouts. */
  tall?: boolean
}

export function MapCard({ searchPlaceholder = 'Client address or ZIP', homeWork, result, className, tall }: MapCardProps) {
  return (
    <div
      aria-hidden
      className={cn(
        'pointer-events-none relative select-none overflow-hidden rounded-xl bg-[#f2efe9] shadow-[0_30px_70px_-25px_rgba(10,20,40,0.55)] ring-1 ring-black/5',
        tall ? 'aspect-[4/4.2] sm:aspect-[4/3.6]' : 'aspect-[4/4.4] sm:aspect-[4/3.3]',
        className
      )}
    >
      <MapArt />

      {/* Search radius, the client and the professionals around them. */}
      <div className="absolute left-1/2 top-[55%] aspect-square w-[62%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-gold-dark/80 bg-gold/10" />
      <span className="absolute left-1/2 top-[55%] flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center">
        <span className="absolute h-8 w-8 rounded-full bg-blue-500/20" />
        <span className="h-4 w-4 rounded-full bg-blue-600 ring-[3px] ring-white" />
      </span>
      {PINS.map((p) => (
        <span
          key={p.n}
          className={cn(
            display.className,
            'absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full font-normal shadow-md',
            p.active
              ? 'h-9 w-9 bg-navy text-[17px] text-gold-light ring-[3px] ring-gold'
              : 'h-7 w-7 bg-gold text-[14px] text-navy-dark ring-2 ring-navy/80'
          )}
          style={{ left: `${p.x}%`, top: `${p.y + 8}%` }}
        >
          {p.n}
        </span>
      ))}

      {/* Search and filters, floating over the map like the real portal. */}
      <div className="absolute inset-x-3 top-3 space-y-2.5 sm:inset-x-4 sm:top-4">
        <div className="flex gap-2">
          <div className="flex h-11 flex-1 items-center gap-2.5 rounded-md bg-white px-3.5 text-[13px] text-gray-400 shadow-md">
            <Search className="h-4 w-4 text-navy" />
            {searchPlaceholder}
          </div>
          {homeWork && (
            <div className="flex overflow-hidden rounded-md bg-white font-heading text-[11px] font-bold uppercase tracking-[0.1em] shadow-md">
              <span className="flex items-center bg-navy px-3 text-white">Home</span>
              <span className="flex items-center px-3 text-navy">Work</span>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {['Medical', 'Expert', 'Body shop'].map((chip, i) => (
            <span
              key={chip}
              className={cn(
                'rounded-full px-3.5 py-1.5 font-heading text-[11px] font-bold shadow-sm',
                i === 0 ? 'bg-navy text-white' : 'bg-white text-navy'
              )}
            >
              {chip}
            </span>
          ))}
        </div>
      </div>

      {/* The selected professional. */}
      <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-md bg-white px-4 py-3 shadow-lg sm:inset-x-4 sm:bottom-4">
        <div className="min-w-0">
          <p className="truncate font-heading text-[13px] font-bold text-navy">{result.name}</p>
          <p className="truncate text-[11.5px] text-gray-500">{result.meta}</p>
        </div>
        <span className="shrink-0 rounded-[3px] bg-gold px-3.5 py-2 font-heading text-[11px] font-bold uppercase tracking-[0.1em] text-navy-dark">
          {result.cta}
        </span>
      </div>

    </div>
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
