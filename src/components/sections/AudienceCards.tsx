import Link from 'next/link'
import { Scale, Stethoscope } from 'lucide-react'
import { ATTORNEY_LOGIN } from '@/lib/site-nav'
import { ButtonLink, DisplayHeading } from '@/components/marketing/primitives'

/**
 * The two doors at the foot of the home page: attorneys and providers.
 * Copy is the client's (attorney-portal design, 2026-12-03).
 */
export function AudienceCards() {
  return (
    <section className="section bg-white" aria-label="Who Xpert Connect is for">
      <div className="container mx-auto grid gap-6 px-6 sm:px-8 lg:grid-cols-2 lg:gap-8 lg:px-10">
        <article className="relative flex flex-col overflow-hidden rounded-2xl bg-navy p-8 text-white shadow-card lg:p-12">
          <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gold" />
          <span className="mb-8 flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-gold-light">
            <Scale className="h-6 w-6" aria-hidden />
          </span>
          <DisplayHeading as="h2" size="card" tone="dark" className="mb-4">
            For Attorneys / Law Firms
          </DisplayHeading>
          <p className="mb-9 max-w-lg leading-relaxed text-white/75">
            Find providers statewide by distance from your client, send requests in seconds, and keep your whole team
            on the same status page.
          </p>
          <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3">
            <ButtonLink href={ATTORNEY_LOGIN.href} variant="gold">
              {ATTORNEY_LOGIN.label}
            </ButtonLink>
            <Link href="/for-attorneys" className="font-heading text-[13px] font-semibold text-white/80 underline-offset-4 hover:text-white hover:underline">
              Learn more
            </Link>
          </div>
        </article>

        <article className="relative flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white p-8 shadow-card lg:p-12">
          <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gold" />
          <span className="mb-8 flex h-12 w-12 items-center justify-center rounded-xl bg-navy text-gold-light">
            <Stethoscope className="h-6 w-6" aria-hidden />
          </span>
          <DisplayHeading as="h2" size="card" className="mb-4">
            For Providers
          </DisplayHeading>
          <p className="mb-9 max-w-lg leading-relaxed text-gray-600">
            List your practice for a flat monthly fee. Pricing is not tied to referral volume, and there is no paid
            boost in search results.
          </p>
          <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3">
            <ButtonLink href="/for-providers#apply" variant="navy">
              List Your Practice
            </ButtonLink>
            <Link href="/for-providers" className="font-heading text-[13px] font-semibold text-navy/70 underline-offset-4 hover:text-navy hover:underline">
              Learn more
            </Link>
          </div>
        </article>
      </div>
    </section>
  )
}
