import Link from 'next/link'
import { ArrowRight, Scale, Stethoscope } from 'lucide-react'
import { ATTORNEY_LOGIN } from '@/lib/site-nav'
import { cn } from '@/lib/utils'
import { ButtonLink, DisplayHeading, NAVY_FIELD } from '@/components/marketing/primitives'
import { Reveal } from '@/components/marketing/Reveal'

/**
 * The two doors at the foot of the home page: attorneys and providers.
 * Copy is the client's (attorney-portal design, 2026-12-03).
 */
export function AudienceCards() {
  return (
    <section className="bg-white pb-24 pt-4 lg:pb-32" aria-label="Who Xpert Connect is for">
      <div className="container mx-auto grid gap-6 px-6 sm:px-8 lg:grid-cols-2 lg:gap-8 lg:px-10">
        <Reveal className="h-full">
          <article
            className={cn(
              'group relative flex h-full flex-col overflow-hidden rounded-3xl p-8 text-white shadow-lift transition-all duration-500 hover:-translate-y-2 hover:shadow-lift-hover lg:p-12',
              NAVY_FIELD
            )}
          >
            <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold via-gold-light to-gold" />
            <span aria-hidden className="pointer-events-none absolute -right-32 -top-32 h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(closest-side,rgba(212,168,75,0.28),transparent)] transition-opacity duration-500 group-hover:opacity-100 lg:opacity-60" />
            <Scale aria-hidden className="pointer-events-none absolute -bottom-8 -right-6 h-48 w-48 text-white/[0.04] transition-transform duration-700 group-hover:-translate-y-2 group-hover:scale-105" />
            <span className="relative mb-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-gold-light ring-1 ring-inset ring-white/15 transition-all duration-300 group-hover:bg-gold group-hover:text-navy-dark">
              <Scale className="h-7 w-7" aria-hidden />
            </span>
            <DisplayHeading as="h2" size="card" tone="dark" className="relative mb-4">
              For Attorneys / Law Firms
            </DisplayHeading>
            <p className="relative mb-9 max-w-lg leading-relaxed text-white/75">
              Find providers statewide by distance from your client, send requests in seconds, and keep your whole team
              on the same status page.
            </p>
            <div className="relative mt-auto flex flex-wrap items-center gap-x-6 gap-y-3">
              <ButtonLink href={ATTORNEY_LOGIN.href} variant="gold">
                {ATTORNEY_LOGIN.label}
              </ButtonLink>
              <Link
                href="/for-attorneys"
                className="group/more inline-flex items-center gap-2 font-heading text-[13px] font-bold text-white/85 transition-colors hover:text-gold-light"
              >
                Learn more
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/more:translate-x-1" aria-hidden />
              </Link>
            </div>
          </article>
        </Reveal>

        <Reveal delay={130} className="h-full">
          <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl bg-white p-8 shadow-lift ring-1 ring-navy/[0.06] transition-all duration-500 hover:-translate-y-2 hover:shadow-lift-hover lg:p-12">
            <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold via-gold-light to-gold" />
            <span aria-hidden className="pointer-events-none absolute -right-32 -top-32 h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(closest-side,rgba(212,168,75,0.2),transparent)]" />
            <Stethoscope aria-hidden className="pointer-events-none absolute -bottom-8 -right-6 h-48 w-48 text-navy/[0.04] transition-transform duration-700 group-hover:-translate-y-2 group-hover:scale-105" />
            <span className="relative mb-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-navy text-gold-light shadow-lg shadow-navy/25 transition-all duration-300 group-hover:bg-gold group-hover:text-navy-dark">
              <Stethoscope className="h-7 w-7" aria-hidden />
            </span>
            <DisplayHeading as="h2" size="card" className="relative mb-4">
              For Providers
            </DisplayHeading>
            <p className="relative mb-9 max-w-lg leading-relaxed text-gray-600">
              List your practice for a flat monthly fee. Pricing is not tied to referral volume, and there is no paid
              boost in search results.
            </p>
            <div className="relative mt-auto flex flex-wrap items-center gap-x-6 gap-y-3">
              <ButtonLink href="/for-providers#apply" variant="navy">
                List Your Practice
              </ButtonLink>
              <Link
                href="/for-providers"
                className="group/more inline-flex items-center gap-2 font-heading text-[13px] font-bold text-navy/75 transition-colors hover:text-gold-dark"
              >
                Learn more
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/more:translate-x-1" aria-hidden />
              </Link>
            </div>
          </article>
        </Reveal>
      </div>
    </section>
  )
}
