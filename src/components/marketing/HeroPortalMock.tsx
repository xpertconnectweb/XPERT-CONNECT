'use client'

import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { ArrowRight, MapPin, Maximize2, Star } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { ATTORNEY_LOGIN } from '@/lib/site-nav'
import { DEMO_KINDS, useStatusWalk, type AnchorKey, type DemoKind } from './portal-demo'
import { RADIUS_MILES, useFloridaDemo } from './florida-demo'
import { StatusTrack } from './MapCard'

const FloridaPortalMap = dynamic(() => import('./FloridaPortalMap'), { ssr: false, loading: () => null })

const ANCHOR_KEYS: AnchorKey[] = ['Home', 'Work']

/**
 * The attorney portal, drawn beside the home hero's copy from `lg`, where
 * there is room for it: a browser window whose page is a real map of the
 * whole of Florida with the real professionals on it.
 *
 * Since 2026-12-10 (the user: "un mapa entero de la Florida, interactivo")
 * it is no longer a photograph of part of the state. Pick a type, Home or
 * Work, or click anywhere in Florida to move the client; the nearest
 * professionals appear numbered, with a line to the chosen one and its
 * distance. Left alone it tours the state (`useFloridaDemo`).
 *
 * "Request" takes the visitor to the attorney login: these are real
 * practices, so the picture must not pretend to have sent them anything.
 * The window is an illustration, hidden from assistive technology and out
 * of the tab order; the hero's own text and buttons say what it shows.
 */
export function HeroPortalMock() {
  const wide = useMediaQuery('(min-width: 1024px)')
  const touch = useMediaQuery('(pointer: coarse)')
  const demo = useFloridaDemo(wide)
  const router = useRouter()
  const { anchor, selected, within, loaded } = demo
  const statusDone = useStatusWalk(`${anchor.name}-${selected?.id}`, { start: 1 })
  const where = demo.active === 'Home' ? "client's home" : "client's work"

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
          <span className="whitespace-nowrap text-[13px] text-gray-600">844xpert.com · Attorney portal</span>
          {/* mr-12: the window bleeds 3rem off-screen. */}
          <span className="ml-auto mr-12 flex items-center gap-2 text-[12px] text-gray-600">
            Client
            <span className="flex rounded-full border border-gray-200 bg-white p-0.5 font-medium">
              {ANCHOR_KEYS.map((key) => (
                <span
                  key={key}
                  onClick={() => demo.pickAnchor(key)}
                  className={cn(
                    'cursor-pointer rounded-full px-3 py-0.5 transition-colors duration-300',
                    key === demo.active ? 'bg-navy text-white' : 'text-gray-600 hover:text-navy'
                  )}
                >
                  {key}
                </span>
              ))}
            </span>
          </span>
        </div>

        {/* The portal's page: the map, with search and results floating over it. */}
        <div className="relative min-h-0 flex-1 overflow-hidden bg-[#aad3df]">
          {wide && (
            <div className="absolute inset-0">
              <FloridaPortalMap
                pros={demo.pros}
                anchor={anchor}
                nearest={demo.nearest}
                selectedId={selected?.id}
                view={demo.view}
                viewSeq={demo.viewSeq}
                reducedMotion={demo.reducedMotion}
                onPick={demo.pickPlace}
                onMapClick={demo.moveClient}
              />
            </div>
          )}

          {/* Search and filters float over the map, as in the portal. */}
          <div className="pointer-events-none absolute left-4 top-4 z-[1000] space-y-2">
            <div className="pointer-events-auto flex h-11 w-[330px] items-center gap-2.5 rounded-xl bg-white px-3.5 text-[13px] shadow-md">
              <MapPin className="h-4 w-4 shrink-0 text-gold-dark" />
              <span key={`${demo.active}-${anchor.name}`} className="animate-fade-in truncate font-medium text-navy">
                {anchor.name}, FL
              </span>
              {/* How to move the client, where the address is. */}
              <span className="ml-auto shrink-0 text-[11px] text-gray-400">{touch ? 'Tap' : 'Click'} the map to move</span>
            </div>
            <div className="pointer-events-auto flex gap-1.5">
              {DEMO_KINDS.map((k) => (
                <span
                  key={k}
                  onClick={() => demo.pickKind(k)}
                  className={cn(
                    'cursor-pointer rounded-full px-3.5 py-1.5 font-heading text-[11px] font-bold shadow-sm transition-all duration-300 hover:-translate-y-px',
                    k === demo.kind ? 'bg-navy text-white shadow-md' : 'bg-white text-navy hover:bg-gold/20'
                  )}
                >
                  {k}
                </span>
              ))}
            </div>
            {loaded && (
              <p
                key={`${demo.kind}-${anchor.name}-${demo.active}`}
                className="w-fit animate-fade-in rounded-lg bg-white/90 px-3 py-1.5 text-[12px] text-gray-700 shadow-sm"
              >
                <span className="font-semibold text-navy">{countLine(within, demo.kind)}</span> of your {where}
              </p>
            )}
          </div>

          {/* Back to the whole state, once the map has flown in. */}
          {demo.view === 'area' && (
            <span
              onClick={demo.showAll}
              className="absolute right-16 top-4 z-[1000] flex animate-fade-in cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 py-2 font-heading text-[11px] font-bold text-navy shadow-md transition-all duration-300 hover:-translate-y-px hover:bg-gold/20"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              All Florida
            </span>
          )}

          {/* The selected result. */}
          <div className="absolute bottom-4 left-4 z-[1000] w-[360px] rounded-2xl bg-white px-4 py-3.5 shadow-xl">
            {selected ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <div key={selected.id} className="min-w-0 animate-fade-in">
                    <p className="flex items-center gap-1.5 truncate font-heading text-[13px] font-bold text-navy">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy text-[10px] font-extrabold text-gold-light">
                        {selected.n}
                      </span>
                      <span className="truncate">{selected.name}</span>
                      {selected.featured && <Star className="h-3.5 w-3.5 shrink-0 fill-gold text-gold" />}
                    </p>
                    {/* The distance never truncates: it is the point of the picture. */}
                    <p className="mt-0.5 flex min-w-0 gap-1 text-[11.5px] text-gray-500">
                      <span className="truncate">
                        {selected.tag}
                        {selected.city && ` · ${selected.city}`}
                      </span>
                      <span className="shrink-0">
                        · <span className="font-semibold text-navy">{selected.miles.toFixed(1)} mi</span>
                      </span>
                    </p>
                  </div>
                  <span
                    onClick={() => router.push(ATTORNEY_LOGIN.href)}
                    className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-gold px-3 py-1.5 font-heading text-[10.5px] font-bold uppercase tracking-[0.08em] text-navy-dark shadow-md shadow-gold/30 transition-all duration-300 hover:-translate-y-0.5 hover:bg-gold-light"
                  >
                    Request
                    <ArrowRight className="h-3 w-3" strokeWidth={3} />
                  </span>
                </div>
                <StatusTrack done={statusDone} className="mt-3 border-t border-gray-100 pt-3" />
              </>
            ) : (
              <p className="text-[12.5px] text-gray-500">{loaded ? 'Click anywhere in Florida to place your client.' : 'Loading Florida professionals…'}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

const NOUNS: Record<DemoKind, [string, string]> = {
  Medical: ['medical provider', 'medical providers'],
  Expert: ['expert', 'experts'],
  'Body shop': ['body shop', 'body shops'],
}

function countLine(within: number, kind: DemoKind): string {
  const [one, many] = NOUNS[kind]
  if (within === 0) return `No ${many} within ${RADIUS_MILES} mi`
  return `${within} ${within === 1 ? one : many} within ${RADIUS_MILES} mi`
}
