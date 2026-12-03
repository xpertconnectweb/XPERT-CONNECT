import type { ReactNode } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { display, displayItalic } from '@/lib/fonts'

/**
 * The building blocks of the public marketing pages (home, For Attorneys,
 * For Providers, the directory hub).
 *
 * They translate the client's attorney-portal design (2026-12-03) into the
 * site's own identity: the hero's display serif and gold accent, Montserrat
 * letter-spaced labels, square gold buttons and the navy radial field.
 */

type Tone = 'dark' | 'light'

/** Gold letter-spaced label above a headline. */
export function Eyebrow({ children, tone = 'light', className }: { children: ReactNode; tone?: Tone; className?: string }) {
  return (
    <p
      className={cn(
        'mb-5 font-heading text-[11px] font-bold uppercase leading-[1.9] tracking-[0.28em] sm:text-xs',
        tone === 'dark' ? 'text-gold-light' : 'text-gold-dark',
        className
      )}
    >
      {children}
    </p>
  )
}

/** The gold word or phrase inside a display headline. */
export function Accent({ children, tone = 'light' }: { children: ReactNode; tone?: Tone }) {
  return <em className={cn(displayItalic.className, tone === 'dark' ? 'text-gold-light' : 'text-gold-dark')}>{children}</em>
}

const HEADING_SIZE = {
  hero: 'text-[2.15rem] leading-[1.12] sm:text-5xl lg:text-[3.1rem] xl:text-[3.6rem] xl:leading-[1.06]',
  section: 'text-[2rem] leading-[1.15] sm:text-[2.4rem] lg:text-[2.9rem] lg:leading-[1.1]',
  card: 'text-[1.6rem] leading-[1.2] lg:text-[1.85rem]',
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
      className={cn(
        display.className,
        'font-normal tracking-[-0.01em]',
        HEADING_SIZE[size],
        tone === 'dark' ? 'text-white' : 'text-navy',
        className
      )}
    >
      {children}
    </Tag>
  )
}

const BUTTON = {
  gold: 'bg-gold text-navy-dark shadow-lg shadow-black/15 hover:bg-gold-light focus-visible:ring-gold-light',
  navy: 'bg-navy text-white shadow-lg shadow-navy/20 hover:bg-navy-light focus-visible:ring-navy-light',
  'outline-light': 'border border-white/45 text-white hover:border-white/80 hover:bg-white/5 focus-visible:ring-white/70',
  'outline-dark': 'border border-navy/30 text-navy hover:border-navy hover:bg-navy/5 focus-visible:ring-navy/40',
} as const

export type ButtonVariant = keyof typeof BUTTON

export function buttonClass(variant: ButtonVariant, className?: string) {
  return cn(
    'inline-flex min-h-[3.25rem] items-center justify-center gap-2.5 whitespace-nowrap rounded-[3px] px-7 font-heading text-[13px] font-bold uppercase tracking-[0.14em] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60',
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

/**
 * The navy field every page opens on. The header (80px, 96px from lg) is
 * fixed on top of it and transparent until the visitor scrolls.
 */
export function DarkHero({ id, className, children }: { id?: string; className?: string; children: ReactNode }) {
  return (
    <section
      id={id}
      className={cn(
        'relative overflow-hidden bg-[radial-gradient(125%_90%_at_80%_8%,#26446f_0%,#16284a_48%,#0c1629_100%)]',
        className
      )}
    >
      <div className="container relative z-10 mx-auto px-6 pb-20 pt-[128px] sm:px-8 lg:px-10 lg:pb-24 lg:pt-[160px]">
        {children}
      </div>
    </section>
  )
}

/** A white card on the light sections, in the site's card language. */
export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('rounded-2xl border border-gray-100 bg-white p-8 shadow-card lg:p-10', className)}>{children}</div>
  )
}

/** Round navy badge with a serif numeral, for numbered steps. */
export function StepNumber({ n, className }: { n: number | string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        display.className,
        'flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-navy text-xl text-gold-light ring-4 ring-gold/20',
        className
      )}
    >
      {n}
    </span>
  )
}

/** The thin gold-ruled tag that opens each navy hero, after the client's design. */
export function HeroTag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        'mb-6 inline-block border border-gold/50 px-3.5 py-2 font-heading text-[10.5px] font-bold uppercase leading-[1.6] tracking-[0.24em] text-gold-light sm:text-[11px]',
        className
      )}
    >
      {children}
    </p>
  )
}
