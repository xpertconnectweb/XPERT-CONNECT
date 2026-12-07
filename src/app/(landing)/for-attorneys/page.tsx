import type { Metadata } from 'next'
import { ArrowRight, MapPinned, PhoneOff, Users } from 'lucide-react'
import { COMPANY_NAME } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { DIRECTORY_DISCLAIMER } from '@/lib/site-nav'
import {
  Accent,
  ButtonLink,
  DarkHero,
  DisplayHeading,
  Eyebrow,
  HeroTag,
  IconTile,
  NAVY_FIELD,
  cardClass,
} from '@/components/marketing/primitives'
import { Reveal } from '@/components/marketing/Reveal'
import { AttorneySearchSteps } from '@/components/marketing/AttorneySearchSteps'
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
    icon: MapPinned,
    title: 'Search by client location',
    body: 'Start from where your client lives or works, so the closest provider comes first.',
  },
  {
    icon: Users,
    title: 'Your whole team, one portal',
    body: 'Attorneys and staff work from the same list of requests and updates.',
  },
  {
    icon: PhoneOff,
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
            <HeroTag className="animate-fade-up">For attorneys / law firms</HeroTag>
            <DisplayHeading as="h1" size="hero" tone="dark" className="mb-7 animate-fade-up [animation-delay:80ms]">
              Find the <Accent tone="dark">closest professional</Accent> to your client&apos;s home or work.
            </DisplayHeading>
            <p className="animate-fade-up text-[1.0625rem] leading-[1.75] text-white/75 [animation-delay:160ms] lg:text-lg">
              Log in to search a map around your client&apos;s location, choose a provider, send the request, and follow
              every update in one portal.
            </p>
          </div>
          <div className="relative animate-fade-up [animation-delay:200ms]">
            <div aria-hidden className="absolute -inset-14 bg-[radial-gradient(closest-side,rgba(212,168,75,0.32)_55%,transparent)]" />
            <AttorneyLoginCard className="relative" />
          </div>
        </div>
      </DarkHero>

      <section className="section relative overflow-hidden bg-gradient-to-b from-gray-50 to-white pattern-bg" aria-labelledby="search-title">
        <div aria-hidden className="pointer-events-none absolute -left-56 top-10 h-[38rem] w-[38rem] rounded-full bg-[radial-gradient(closest-side,rgba(212,168,75,0.14),transparent)]" />
        <div className="container relative mx-auto px-6 sm:px-8 lg:px-10">
          <Reveal className="mb-12 max-w-2xl lg:mb-16">
            <Eyebrow>How an attorney searches</Eyebrow>
            <DisplayHeading id="search-title" className="mb-5">
              Search the map around your client.
            </DisplayHeading>
            <p className="text-lg leading-relaxed text-gray-500">
              Start with where your client lives or works. The portal shows the closest providers on a map so you can
              choose in minutes.
            </p>
          </Reveal>

          <Reveal>
            <AttorneySearchSteps steps={STEPS} />
          </Reveal>

          <ul className="mt-16 grid gap-6 md:grid-cols-3 lg:mt-24 lg:gap-8">
            {BENEFITS.map((b, i) => (
              <Reveal as="li" key={b.title} delay={i * 130} className="h-full">
                <div className={cardClass(true, 'group h-full overflow-hidden')}>
                  <span aria-hidden className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-gold to-gold-light transition-transform duration-500 group-hover:scale-x-100" />
                  <IconTile className="mb-6">
                    <b.icon className="h-7 w-7" />
                  </IconTile>
                  <h3 className="mb-3 font-heading text-lg font-bold text-navy">{b.title}</h3>
                  <p className="leading-relaxed text-gray-600">{b.body}</p>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-white pb-20 lg:pb-24">
        <div className="container mx-auto px-6 sm:px-8 lg:px-10">
          <Reveal>
            <div
              className={cn(
                'relative overflow-hidden rounded-3xl px-8 py-12 shadow-lift-hover lg:flex lg:items-center lg:justify-between lg:gap-10 lg:px-14 lg:py-14',
                NAVY_FIELD
              )}
            >
              <span aria-hidden className="pointer-events-none absolute -right-28 -top-36 h-[28rem] w-[28rem] animate-drift rounded-full bg-[radial-gradient(closest-side,rgba(212,168,75,0.32),transparent)]" />
              <span aria-hidden className="pointer-events-none absolute -bottom-40 left-1/4 h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(closest-side,rgba(59,111,181,0.38),transparent)]" />
              <div className="relative mb-8 lg:mb-0">
                <DisplayHeading size="section" tone="dark" className="mb-3">
                  Ready to search near your client?
                </DisplayHeading>
                <p className="text-white/75">Log in to the portal, or request access for your firm.</p>
              </div>
              <div className="relative flex shrink-0 flex-col gap-4 sm:flex-row">
                <ButtonLink href="/professionals/login" variant="gold">
                  Log in
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" aria-hidden />
                </ButtonLink>
                <ButtonLink href="#request-access" variant="outline-light">
                  Request access
                </ButtonLink>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="request-access" className="section scroll-mt-24 bg-gray-50" aria-labelledby="request-access-title">
        <div className="container mx-auto grid gap-12 px-6 sm:px-8 lg:grid-cols-[minmax(0,26rem)_1fr] lg:gap-16 lg:px-10">
          <Reveal>
            <Eyebrow>New firm</Eyebrow>
            <DisplayHeading id="request-access-title" className="mb-5">
              Request access
            </DisplayHeading>
            <p className="mb-6 text-lg leading-relaxed text-gray-500">
              Tell us about your firm. We set up the portal for your attorneys and staff and send you the login.
            </p>
            <p className="text-sm leading-relaxed text-gray-500">{DIRECTORY_DISCLAIMER}</p>
          </Reveal>
          <Reveal delay={120}>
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
          </Reveal>
        </div>
      </section>
    </>
  )
}
