import type { ReactNode } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

/**
 * The building blocks of the public marketing pages (home, For Attorneys,
 * For Providers, the directory hub).
 *
 * Structure and words are the client's attorney-portal design (2026-12-03).
 * The look is the site's own: on 2026-12-07 the client asked for "la letra
 * que tenemos en Xpert" and for pages that read less flat, so every
 * headline is Montserrat (the `font-heading` the rest of the site uses),
 * labels are the gold pills of the older sections, buttons are the rounded
 * ones of `ui/Button`, and cards sit on a real shadow and lift on hover.
 */

type Tone = 'dark' | 'light'

/** Gold pill label above a headline, the site's `.section-label`. */
export function Eyebrow({ children, tone = 'light', className }: { children: ReactNode; tone?: Tone; className?: string }) {
  return (
    <p
      className={cn(
        'mb-5 inline-flex items-center gap-2 rounded-full px-4 py-2 font-heading text-[11px] font-bold uppercase leading-none tracking-[0.2em] sm:text-xs',
        tone === 'dark' ? 'bg-white/10 text-gold-light ring-1 ring-inset ring-white/10' : 'bg-gold/10 text-gold-dark',
        className
      )}
    >
      {children}
    </p>
  )
}

/** The gold word or phrase inside a headline. */
export function Accent({ children, tone = 'light' }: { children: ReactNode; tone?: Tone }) {
  return (
    <span
      className={cn(
        'bg-clip-text text-transparent',
        tone === 'dark' ? 'bg-gradient-to-r from-gold-light via-gold to-gold-light' : 'bg-gradient-to-r from-gold-dark to-gold'
      )}
    >
      {children}
    </span>
  )
}

const HEADING_SIZE = {
  hero: 'text-[2.1rem] font-extrabold leading-[1.12] sm:text-[2.75rem] lg:text-5xl xl:text-[3.4rem] xl:leading-[1.08]',
  section: 'text-3xl font-bold leading-tight md:text-4xl lg:text-[2.75rem] lg:leading-[1.12]',
  card: 'text-2xl font-bold leading-snug lg:text-[1.75rem]',
} as const

export function DisplayHeading({
  as: Tag = 'h2',
  size = 'section',
  tone = 'light',
  className,
  id,
  children,
}: {
  as?: 'h1' | 'h2' | 'h3'
  size?: keyof typeof HEADING_SIZE
  tone?: Tone
  className?: string
  id?: string
  children: ReactNode
}) {
  return (
    <Tag
      id={id}
      className={cn('font-heading tracking-tight', HEADING_SIZE[size], tone === 'dark' ? 'text-white' : 'text-navy', className)}
    >
      {children}
    </Tag>
  )
}

const BUTTON = {
  gold: 'bg-gold text-navy-dark shadow-lg shadow-gold/25 hover:-translate-y-0.5 hover:bg-gold-light hover:shadow-xl hover:shadow-gold/30 focus-visible:ring-gold-light',
  navy: 'bg-navy text-white shadow-lg shadow-navy/25 hover:-translate-y-0.5 hover:bg-navy-light hover:shadow-xl hover:shadow-navy/30 focus-visible:ring-navy-light',
  'outline-light':
    'border-2 border-white/40 text-white hover:-translate-y-0.5 hover:border-white hover:bg-white hover:text-navy focus-visible:ring-white/70',
  'outline-dark':
    'border-2 border-navy/25 text-navy hover:-translate-y-0.5 hover:border-navy hover:bg-navy hover:text-white focus-visible:ring-navy/40',
} as const

export type ButtonVariant = keyof typeof BUTTON

export function buttonClass(variant: ButtonVariant, className?: string) {
  return cn(
    'group/btn inline-flex min-h-[3.25rem] items-center justify-center gap-2.5 whitespace-nowrap rounded-xl px-7 font-heading text-[13px] font-bold uppercase tracking-[0.1em] transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0',
    BUTTON[variant],
    className
  )
}

export function ButtonLink({
  href,
  variant = 'gold',
  className,
  children,
}: {
  href: string
  variant?: ButtonVariant
  className?: string
  children: ReactNode
}) {
  // A hash or tel link is a plain anchor; Link would prefetch nothing useful.
  if (href.startsWith('#') || href.startsWith('tel:') || href.startsWith('mailto:')) {
    return (
      <a href={href} className={buttonClass(variant, className)}>
        {children}
      </a>
    )
  }
  return (
    <Link href={href} className={buttonClass(variant, className)}>
      {children}
    </Link>
  )
}

/** The navy field's radial gradient, shared by every dark surface. */
export const NAVY_FIELD = 'bg-[radial-gradient(125%_90%_at_80%_8%,#26446f_0%,#16284a_48%,#0c1629_100%)]'

/**
 * What keeps the navy field from reading as a flat fill: a fine grid that
 * fades toward the edges, and two slow glows. Decoration only.
 *
 * The glows are radial gradients, not blurred discs. `filter: blur()` at
 * this size painted an opaque box over the hero in the Safari engine
 * (found 2026-12-07) and is the most expensive effect a phone can be asked
 * for; a gradient looks the same and costs nothing. Keep large blur and
 * backdrop filters off the public pages.
 */
export function HeroBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="absolute inset-0 opacity-[0.07] [mask-image:radial-gradient(90%_75%_at_60%_30%,black,transparent)]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />
      <div className="absolute -right-64 -top-64 h-[52rem] w-[52rem] animate-drift rounded-full bg-[radial-gradient(closest-side,rgba(212,168,75,0.2),transparent)]" />
      <div className="absolute -bottom-80 -left-64 h-[48rem] w-[48rem] animate-drift rounded-full bg-[radial-gradient(closest-side,rgba(59,111,181,0.3),transparent)] [animation-delay:-8s]" />
    </div>
  )
}

/**
 * The navy field every page opens on. The header (80px, 96px from lg) is
 * fixed on top of it and transparent until the visitor scrolls.
 */
export function DarkHero({ id, className, children }: { id?: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} className={cn('relative overflow-hidden', NAVY_FIELD, className)}>
      <HeroBackdrop />
      <div className="container relative z-10 mx-auto px-6 pb-20 pt-[128px] sm:px-8 lg:px-10 lg:pb-24 lg:pt-[160px]">
        {children}
      </div>
    </section>
  )
}

/**
 * A white card on the light sections: the rounded, shadowed card of the
 * site's older sections. `interactive` adds the lift on hover.
 */
export function cardClass(interactive = true, className?: string) {
  return cn(
    'relative rounded-3xl bg-white p-8 shadow-lift ring-1 ring-navy/[0.04] lg:p-9',
    interactive && 'transition-all duration-500 hover:-translate-y-2 hover:shadow-lift-hover',
    className
  )
}

/** The icon tile that opens a card. It fills with navy when the card (`group`) is hovered. */
export function IconTile({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gold/10 text-gold-dark transition-all duration-300 group-hover:scale-105 group-hover:bg-navy group-hover:text-gold-light group-hover:shadow-lg group-hover:shadow-navy/25',
        className
      )}
    >
      {children}
    </span>
  )
}

/** Round navy badge with a numeral, for numbered steps. */
export function StepNumber({ n, className }: { n: number | string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-navy-light to-navy-dark font-heading text-lg font-extrabold text-gold-light shadow-lg shadow-navy/30 ring-4 ring-gold/20',
        className
      )}
    >
      {n}
    </span>
  )
}

/** The pill that opens each navy hero, with a live dot. */
export function HeroTag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        'mb-6 inline-flex max-w-full items-center gap-2.5 rounded-full bg-white/10 px-4 py-2 font-heading text-[10.5px] font-bold uppercase leading-[1.5] tracking-[0.18em] text-gold-light ring-1 ring-inset ring-white/15 sm:text-[11px]',
        className
      )}
    >
      <span aria-hidden className="relative flex h-2 w-2 shrink-0">
        <span className="absolute inset-0 animate-ping rounded-full bg-gold opacity-70" />
        <span className="relative h-2 w-2 rounded-full bg-gold" />
      </span>
      {children}
    </p>
  )
}

/** The shared look of a text field on the marketing pages. */
export const fieldClass =
  'block h-12 w-full rounded-xl border border-gray-200 bg-gray-50/60 px-4 text-[15px] text-navy placeholder:text-gray-400 transition-all duration-200 hover:border-gray-300 focus:border-gold focus:bg-white focus:outline-none focus:ring-4 focus:ring-gold/15'

/** The shared look of a field label. */
export const labelClass = 'mb-2 block font-heading text-[11px] font-bold uppercase tracking-[0.14em] text-navy/80'
