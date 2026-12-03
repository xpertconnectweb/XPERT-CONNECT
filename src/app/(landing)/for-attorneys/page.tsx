import type { Metadata } from 'next'
import { COMPANY_NAME } from '@/lib/constants'
import { display } from '@/lib/fonts'
import { cn } from '@/lib/utils'
import { DIRECTORY_DISCLAIMER } from '@/lib/site-nav'
import {
  Accent,
  ButtonLink,
  DarkHero,
  DisplayHeading,
  Eyebrow,
  HeroTag,
} from '@/components/marketing/primitives'
import { MapCard } from '@/components/marketing/MapCard'
import { AttorneyLoginCard } from '@/components/marketing/AttorneyLoginCard'
import { LeadForm } from '@/components/marketing/LeadForm'

/**
 * For Attorneys / Law Firms, from the client's attorney-portal design
 * (2026-12-03). Copy is theirs, verbatim, except the headline, which gets
 * the same "provider" → "professional" change as the home page's identical
 * one. The request-access form at the foot is ours: the design's "Request
 * access" buttons needed somewhere to go.
 */

export const metadata: Metadata = {
  title: `For Attorneys / Law Firms | ${COMPANY_NAME}`,
  description:
    "Log in to search a map around your client's location, choose a provider, send the request, and follow every update in one portal.",
  alternates: { canonical: '/for-attorneys' },
}

const STEPS = [
  {
    title: "Enter your client's address",
    body: "Type the address of your client's home or work, or switch between the two. You can search by ZIP, city, or full address.",
  },
  {
    title: 'See providers on the map',
    body: 'Providers appear as numbered pins around that location. Choose medical providers, experts, or body shops, and set the distance you want.',
  },
  {
    title: 'Compare and choose',
    body: "Review each provider's specialty, credentials, and distance from your client, then pick the one that fits the case.",
  },
  {
    title: 'Send a request and track it',
    body: 'Send the request from the portal, then follow scheduling, MRI, specialist visits, and MMI status in one place.',
  },
]

const BENEFITS = [
  {
    title: 'Search by client location',
    body: 'Start from where your client lives or works, so the closest provider comes first.',
  },
  {
    title: 'Your whole team, one portal',
    body: 'Attorneys and staff work from the same list of requests and updates.',
  },
  {
    title: 'Status without phone tag',
    body: 'See when appointments, imaging, and specialist visits are scheduled without calling around.',
  },
]

export default function ForAttorneysPage() {
  return (
    <>
      <DarkHero>
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_minmax(0,30rem)] lg:gap-16">
          <div className="max-w-xl">
            <HeroTag>For attorneys / law firms</HeroTag>
            <DisplayHeading as="h1" size="hero" tone="dark" className="mb-7">
              Find the <Accent tone="dark">closest professional</Accent> to your client&apos;s home or work.
            </DisplayHeading>
            <p className="text-[1.0625rem] leading-[1.75] text-white/75 lg:text-lg">
              Log in to search a map around your client&apos;s location, choose a provider, send the request, and follow
              every update in one portal.
            </p>
          </div>
          <AttorneyLoginCard />
        </div>
      </DarkHero>

      <section className="section bg-gray-50 pattern-bg" aria-labelledby="search-title">
        <div className="container mx-auto px-6 sm:px-8 lg:px-10">
          <div className="mb-12 max-w-2xl lg:mb-16">
            <Eyebrow>How an attorney searches</Eyebrow>
            <DisplayHeading id="search-title" className="mb-5">
              Search the map around your client.
            </DisplayHeading>
            <p className="text-lg leading-relaxed text-gray-500">
              Start with where your client lives or works. The portal shows the closest providers on a map so you can
              choose in minutes.
            </p>
          </div>

          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <MapCard
              tall
              homeWork
              searchPlaceholder="Client address"
              result={{ name: 'Orthopedic & spine clinic', meta: "Orthopedics · 2.4 mi from client's home", cta: 'Send request' }}
            />
            <ol className="space-y-8">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-5">
                  <span
                    aria-hidden
                    className={cn(
                      display.className,
                      'flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-navy text-xl text-gold-light ring-4 ring-gold/20'
                    )}
                  >
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="mb-2 font-heading text-xl font-bold text-navy">{s.title}</h3>
                    <p className="leading-relaxed text-gray-600">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <ul className="mt-16 grid gap-6 md:grid-cols-3 lg:mt-24 lg:gap-8">
            {BENEFITS.map((b) => (
              <li key={b.title} className="rounded-2xl border border-gray-100 bg-white p-8 shadow-card">
                <span aria-hidden className="mb-6 block h-0.5 w-10 bg-gold" />
                <h3 className="mb-3 font-heading text-lg font-bold text-navy">{b.title}</h3>
                <p className="leading-relaxed text-gray-600">{b.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-white py-20 lg:py-24">
        <div className="container mx-auto px-6 sm:px-8 lg:px-10">
          <div className="relative overflow-hidden rounded-2xl bg-[radial-gradient(120%_120%_at_85%_0%,#26446f_0%,#16284a_55%,#0c1629_100%)] px-8 py-12 shadow-card lg:flex lg:items-center lg:justify-between lg:gap-10 lg:px-14 lg:py-14">
            <div className="mb-8 lg:mb-0">
              <DisplayHeading size="section" tone="dark" className="mb-3">
                Ready to search near your client?
              </DisplayHeading>
              <p className="text-white/75">Log in to the portal, or request access for your firm.</p>
            </div>
            <div className="flex shrink-0 flex-col gap-4 sm:flex-row">
              <ButtonLink href="/professionals/login" variant="gold">
                Log in
              </ButtonLink>
              <ButtonLink href="#request-access" variant="outline-light">
                Request access
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      <section id="request-access" className="section scroll-mt-24 bg-gray-50" aria-labelledby="request-access-title">
        <div className="container mx-auto grid gap-12 px-6 sm:px-8 lg:grid-cols-[minmax(0,26rem)_1fr] lg:gap-16 lg:px-10">
          <div>
            <Eyebrow>New firm</Eyebrow>
            <DisplayHeading id="request-access-title" className="mb-5">
              Request access
            </DisplayHeading>
            <p className="mb-6 text-lg leading-relaxed text-gray-500">
              Tell us about your firm. We set up the portal for your attorneys and staff and send you the login.
            </p>
            <p className="text-sm leading-relaxed text-gray-500">{DIRECTORY_DISCLAIMER}</p>
          </div>
          <LeadForm
            service="Attorney portal access"
            submitLabel="Request access"
            successTitle="Thank you. Your request is in."
            successBody="We will contact you to set up your firm's access to the portal."
            fields={[
              { name: 'firm', label: 'Firm name', required: true, autoComplete: 'organization', wide: true },
              { name: 'name', label: 'Your name', required: true, autoComplete: 'name' },
              { name: 'role', label: 'Role', type: 'select', required: true, options: ['Attorney', 'Paralegal / case manager', 'Office administrator', 'Other'] },
              { name: 'email', label: 'Email', type: 'email', required: true, autoComplete: 'email' },
              { name: 'phone', label: 'Phone', type: 'tel', required: true, autoComplete: 'tel' },
              { name: 'city', label: 'Office city', autoComplete: 'address-level2' },
              { name: 'users', label: 'People who need access', type: 'select', options: ['1', '2-5', '6-15', 'More than 15'] },
              { name: 'notes', label: 'Anything we should know', type: 'textarea' },
            ]}
          />
        </div>
      </section>
    </>
  )
}
