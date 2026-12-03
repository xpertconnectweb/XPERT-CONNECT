import type { Metadata } from 'next'
import { Check } from 'lucide-react'
import { COMPANY_NAME } from '@/lib/constants'
import { display } from '@/lib/fonts'
import { cn } from '@/lib/utils'
import {
  Accent,
  ButtonLink,
  DarkHero,
  DisplayHeading,
  Eyebrow,
  HeroTag,
} from '@/components/marketing/primitives'
import { LeadForm } from '@/components/marketing/LeadForm'

/**
 * For Providers, from the client's attorney-portal design (2026-12-03).
 * Copy is theirs, verbatim. The application form is ours: "Apply to be
 * listed" and "Start your application" needed somewhere to go.
 */

export const metadata: Metadata = {
  title: `For Providers | ${COMPANY_NAME}`,
  description:
    'Xpert Connect lists licensed providers with real personal injury experience, so attorneys and their staff can find the right one close to their client.',
  alternates: { canonical: '/for-providers' },
}

const STANDARDS = [
  {
    title: 'Licensed and in good standing',
    body: 'Every provider holds an active license in their field, and their standing is checked before they are listed.',
  },
  {
    title: 'Personal injury and trial readiness',
    body: 'We look for providers who have treated or supported personal injury clients, understand how these cases work, and can meet the documentation and availability trial attorneys need when a case moves toward litigation.',
  },
  {
    title: 'The right service, with patients in mind',
    body: "Providers give each client the service they actually need, and take the patient's concerns seriously at every step of their care.",
  },
]

const CHECKS = [
  'Active license and good standing',
  'Documented personal injury experience',
  'Clear, timely records and reports for attorneys',
  'Professional conduct and responsiveness',
  'Reviewed again on a regular schedule',
]

const STEPS = [
  { title: 'Apply', body: 'Tell us your specialty, license details, and your experience with personal injury cases.' },
  { title: 'Credential review', body: 'We verify your license and standing and review your personal injury background.' },
  { title: 'Get listed', body: 'Once approved, attorneys and their staff can find you by location and specialty.' },
]

export default function ForProvidersPage() {
  return (
    <>
      <DarkHero>
        <div className="max-w-3xl">
          <HeroTag>For providers</HeroTag>
          <DisplayHeading as="h1" size="hero" tone="dark" className="mb-7">
            A network of providers <Accent tone="dark">trial attorneys</Accent> can rely on.
          </DisplayHeading>
          <p className="mb-10 max-w-2xl text-[1.0625rem] leading-[1.75] text-white/75 lg:text-lg">
            Xpert Connect lists licensed providers with real personal injury experience, so attorneys and their staff can
            find the right one close to their client.
          </p>
          <div className="flex flex-col gap-4 sm:flex-row">
            <ButtonLink href="#apply" variant="gold">
              Apply to be listed
            </ButtonLink>
            <ButtonLink href="#standards" variant="outline-light">
              See our standards
            </ButtonLink>
          </div>
        </div>
      </DarkHero>

      <section id="standards" className="section scroll-mt-24 bg-white" aria-labelledby="standards-title">
        <div className="container mx-auto px-6 sm:px-8 lg:px-10">
          <div className="mb-14 max-w-3xl lg:mb-16">
            <Eyebrow>Who we list</Eyebrow>
            <DisplayHeading id="standards-title" className="mb-5">
              Admitted on standards, <Accent>not on payment.</Accent>
            </DisplayHeading>
            <p className="text-lg leading-relaxed text-gray-500">
              Listing is by application and review. Every provider is held to the same three standards.
            </p>
          </div>

          <ol className="grid gap-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-gray-200">
            {STANDARDS.map((s, i) => (
              <li key={s.title} className="md:px-8 md:first:pl-0 md:last:pr-0 lg:px-10">
                <span aria-hidden className={cn(display.className, 'mb-4 block text-5xl leading-none text-gold-dark')}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span aria-hidden className="mb-5 block h-0.5 w-10 bg-gold" />
                <h3 className="mb-3 font-heading text-xl font-bold leading-snug text-navy">{s.title}</h3>
                <p className="leading-relaxed text-gray-600">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-gray-50 py-20 pattern-bg lg:py-24">
        <div className="container mx-auto grid gap-6 px-6 sm:px-8 lg:grid-cols-2 lg:gap-8 lg:px-10">
          <div className="relative overflow-hidden rounded-2xl bg-navy p-8 text-white shadow-card lg:p-12">
            <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gold" />
            <DisplayHeading size="card" tone="dark" className="mb-8">
              What we check before you are listed
            </DisplayHeading>
            <ul className="space-y-4">
              {CHECKS.map((c) => (
                <li key={c} className="flex items-start gap-3.5">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold-light">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
                  </span>
                  <span className="text-white/90">{c}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-8 shadow-card lg:p-12">
            <Eyebrow>What attorneys see</Eyebrow>
            {/* A sample listing: decoration, so the generic name is not read as a real practice. */}
            <div aria-hidden className="mb-7 rounded-xl bg-[radial-gradient(120%_120%_at_85%_0%,#26446f_0%,#16284a_55%,#0c1629_100%)] p-7">
              <p className={cn(display.className, 'mb-2 text-[1.7rem] leading-tight text-white')}>Orthopedic &amp; spine clinic</p>
              <p className="mb-5 text-sm text-white/70">Orthopedics · Tampa, Hillsborough County</p>
              <div className="mb-6 flex flex-wrap gap-2">
                <span className="border border-gold/60 px-2.5 py-1 font-heading text-[10px] font-bold uppercase tracking-[0.16em] text-gold-light">
                  Credentials reviewed
                </span>
                <span className="border border-gold/60 px-2.5 py-1 font-heading text-[10px] font-bold uppercase tracking-[0.16em] text-gold-light">
                  12 years PI experience
                </span>
              </div>
              <span className="inline-flex rounded-[3px] bg-gold px-5 py-3 font-heading text-[11px] font-bold uppercase tracking-[0.14em] text-navy-dark">
                Send request
              </span>
            </div>
            <p className="leading-relaxed text-gray-600">
              Attorneys find you by distance from their client, see your credentials and experience, and send a request
              through the portal.
            </p>
          </div>
        </div>
      </section>

      <section id="apply" className="section scroll-mt-24 bg-white" aria-labelledby="apply-title">
        <div className="container mx-auto px-6 sm:px-8 lg:px-10">
          <div className="mb-14 max-w-2xl">
            <Eyebrow>How to get listed</Eyebrow>
            <DisplayHeading id="apply-title">
              Three steps to <Accent>your listing.</Accent>
            </DisplayHeading>
          </div>

          <ol className="mb-16 grid gap-10 md:grid-cols-3 md:gap-8">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative">
                <div className="mb-6 flex items-center gap-4">
                  <span
                    aria-hidden
                    className={cn(
                      display.className,
                      'flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-navy text-2xl text-gold-light ring-4 ring-gold/20'
                    )}
                  >
                    {i + 1}
                  </span>
                  {i < STEPS.length - 1 && <span aria-hidden className="hidden h-px flex-1 bg-gold/50 md:block" />}
                </div>
                <h3 className={cn(display.className, 'mb-3 text-[1.7rem] font-normal leading-tight text-navy')}>{s.title}</h3>
                <p className="leading-relaxed text-gray-600">{s.body}</p>
              </li>
            ))}
          </ol>

          <div className="grid gap-10 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-16">
            <div>
              <h3 className="mb-3 font-heading text-2xl font-bold text-navy">Start your application</h3>
              <p className="leading-relaxed text-gray-600">Takes a few minutes. We review every application.</p>
            </div>
            <LeadForm
              service="Provider application"
              submitLabel="Start your application"
              successTitle="Thank you. Your application is in."
              successBody="We review every application and will contact you about the next step, the credential review."
              fields={[
                { name: 'practice', label: 'Practice or business name', required: true, autoComplete: 'organization', wide: true },
                { name: 'name', label: 'Your name', required: true, autoComplete: 'name' },
                {
                  name: 'category',
                  label: 'Category',
                  type: 'select',
                  required: true,
                  options: [
                    'Medical provider / clinic',
                    'Expert',
                    'Nurse record reviewer',
                    'Body shop',
                    'Realtor',
                    'Health & life insurance agent',
                    'Other',
                  ],
                },
                { name: 'specialty', label: 'Specialty', required: true, placeholder: 'e.g. Orthopedics, accident reconstruction' },
                { name: 'license', label: 'License number', placeholder: 'State license, if your field has one' },
                { name: 'email', label: 'Email', type: 'email', required: true, autoComplete: 'email' },
                { name: 'phone', label: 'Phone', type: 'tel', required: true, autoComplete: 'tel' },
                { name: 'city', label: 'City', required: true, autoComplete: 'address-level2' },
                {
                  name: 'experience',
                  label: 'Personal injury experience',
                  type: 'select',
                  required: true,
                  options: ['Less than 2 years', '2 to 5 years', '5 to 10 years', 'More than 10 years'],
                },
                { name: 'notes', label: 'Anything we should know', type: 'textarea' },
              ]}
            />
          </div>
        </div>
      </section>
    </>
  )
}
