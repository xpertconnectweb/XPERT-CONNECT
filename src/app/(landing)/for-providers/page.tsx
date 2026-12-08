import type { Metadata } from 'next'
import { ArrowRight, BadgeCheck, Bus, Check, ClipboardList, FileSearch, HeartHandshake, Languages, MapPin, Scale, ShieldCheck } from 'lucide-react'
import { COMPANY_NAME } from '@/lib/constants'
import { cn } from '@/lib/utils'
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
    icon: BadgeCheck,
    title: 'Licensed and in good standing',
    body: 'Every provider holds an active license in their field, and their standing is checked before they are listed.',
  },
  {
    icon: Scale,
    title: 'Personal injury and trial readiness',
    body: 'We look for providers who have treated or supported personal injury clients, understand how these cases work, and can meet the documentation and availability trial attorneys need when a case moves toward litigation.',
  },
  {
    icon: HeartHandshake,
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
  { icon: ClipboardList, title: 'Apply', body: 'Tell us your specialty, license details, and your experience with personal injury cases.' },
  { icon: FileSearch, title: 'Credential review', body: 'We verify your license and standing and review your personal injury background.' },
  { icon: MapPin, title: 'Get listed', body: 'Once approved, attorneys and their staff can find you by location and specialty.' },
]

/**
 * The listing shown as the example, at the client's request (2026-12-08):
 * "pon a la clínica White Sands y todos los servicios que prestan".
 *
 * White Sands is a real clinic on the platform, so nothing here is
 * invented: every line is the clinic's own wording from its site
 * (whitesandsinjury.com, checked 2026-12-08) and its approved copy deck.
 * The two badges of the original sample ("Credentials reviewed", "12 years
 * PI experience") are gone on purpose: on a named business they would be
 * claims nobody has confirmed. If the clinic changes its services, change
 * them here.
 */
const EXAMPLE_LISTING = {
  name: 'White Sands Physical and Aquatic Therapies',
  kind: 'Personal injury clinic',
  place: 'Sarasota, Sarasota County',
  highlights: [
    { icon: Languages, label: 'Bilingual: English and Spanish' },
    { icon: Bus, label: 'Transportation provided' },
    { icon: ShieldCheck, label: 'PIP and LOP accepted' },
  ],
  groups: [
    {
      label: 'Services',
      items: [
        'Medical evaluations',
        'Orthopedic and neurological specialists',
        'Chiropractic',
        'Physical therapy',
        'Aquatic therapy (hydrotherapy)',
        'Pain management',
        'IV infusion therapy',
        'EMG testing',
        'Spinal decompression',
      ],
    },
    {
      label: 'Therapy modalities',
      items: [
        'Cold laser',
        'Ultrasound',
        'Shock wave (ESWT)',
        'Electrical stimulation',
        'Iontophoresis',
        'Vasopneumatic therapy',
        'Traction',
        'Paraffin bath',
      ],
    },
    {
      label: 'Also available',
      items: ['Wellness programs', 'Home visits for therapy', 'Telehealth'],
    },
  ],
}

export default function ForProvidersPage() {
  return (
    <>
      <DarkHero>
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_minmax(0,25rem)] lg:gap-16">
          <div className="max-w-3xl">
            <HeroTag className="animate-fade-up">For providers</HeroTag>
            <DisplayHeading as="h1" size="hero" tone="dark" className="mb-7 animate-fade-up [animation-delay:80ms]">
              A network of providers <Accent tone="dark">trial attorneys</Accent> can rely on.
            </DisplayHeading>
            <p className="mb-10 max-w-2xl animate-fade-up text-[1.0625rem] leading-[1.75] text-white/75 [animation-delay:160ms] lg:text-lg">
              Xpert Connect lists licensed providers with real personal injury experience, so attorneys and their staff
              can find the right one close to their client.
            </p>
            <div className="flex animate-fade-up flex-col gap-4 [animation-delay:240ms] sm:flex-row">
              <ButtonLink href="#apply" variant="gold">
                Apply to be listed
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" aria-hidden />
              </ButtonLink>
              <ButtonLink href="#standards" variant="outline-light">
                See our standards
              </ButtonLink>
            </div>
          </div>

          {/* The listing an attorney sees, floating beside the headline: a short
              form of the example under "What attorneys see". A repeat, so it
              is hidden from assistive technology. */}
          <div aria-hidden className="relative hidden animate-fade-up [animation-delay:300ms] lg:block">
            <div className="absolute -inset-14 bg-[radial-gradient(closest-side,rgba(212,168,75,0.32)_55%,transparent)]" />
            <div className="relative animate-float rounded-3xl bg-white p-7 shadow-float">
              <ListingSummary />
            </div>
            <div className="absolute -bottom-7 -right-5 flex animate-float items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-float [animation-delay:-3s]">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy text-gold-light">
                <Languages className="h-4 w-4" />
              </span>
              <span className="font-heading text-[12px] font-bold leading-tight text-navy">
                Se habla
                <br />
                español
              </span>
            </div>
          </div>
        </div>
      </DarkHero>

      <section id="standards" className="section scroll-mt-24 bg-white" aria-labelledby="standards-title">
        <div className="container mx-auto px-6 sm:px-8 lg:px-10">
          <Reveal className="mb-14 max-w-3xl lg:mb-16">
            <Eyebrow>Who we list</Eyebrow>
            <DisplayHeading id="standards-title" className="mb-5">
              Admitted on standards, <Accent>not on payment.</Accent>
            </DisplayHeading>
            <p className="text-lg leading-relaxed text-gray-500">
              Listing is by application and review. Every provider is held to the same three standards.
            </p>
          </Reveal>

          <ol className="grid gap-6 md:grid-cols-3 lg:gap-8">
            {STANDARDS.map((s, i) => (
              <Reveal as="li" key={s.title} delay={i * 130} className="h-full">
                <div className={cardClass(true, 'group h-full overflow-hidden')}>
                  <span aria-hidden className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-gold to-gold-light transition-transform duration-500 group-hover:scale-x-100" />
                  <div className="mb-6 flex items-center justify-between">
                    <IconTile>
                      <s.icon className="h-7 w-7" />
                    </IconTile>
                    <span
                      aria-hidden
                      className="bg-gradient-to-b from-gold to-gold-dark/60 bg-clip-text font-heading text-5xl font-extrabold leading-none text-transparent opacity-50 transition-opacity duration-500 group-hover:opacity-100"
                    >
                      {String(i + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3 className="mb-3 font-heading text-xl font-bold leading-snug text-navy">{s.title}</h3>
                  <p className="leading-relaxed text-gray-600">{s.body}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="relative overflow-hidden bg-gray-50 py-20 pattern-bg lg:py-24">
        <div className="container mx-auto grid gap-6 px-6 sm:px-8 lg:grid-cols-[5fr_7fr] lg:gap-8 lg:px-10">
          <Reveal className="h-full">
            <div className={cn('group relative flex h-full flex-col justify-center overflow-hidden rounded-3xl p-8 text-white shadow-lift transition-all duration-500 hover:-translate-y-2 hover:shadow-lift-hover lg:p-12', NAVY_FIELD)}>
              <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold via-gold-light to-gold" />
              <span aria-hidden className="pointer-events-none absolute -right-32 -top-32 h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(closest-side,rgba(212,168,75,0.28),transparent)]" />
              <ShieldCheck aria-hidden className="pointer-events-none absolute -bottom-10 -right-8 h-52 w-52 text-white/[0.04]" />
              <DisplayHeading size="card" tone="dark" className="relative mb-8">
                What we check before you are listed
              </DisplayHeading>
              <ul className="relative space-y-3">
                {CHECKS.map((c) => (
                  <li
                    key={c}
                    className="flex items-center gap-3.5 rounded-xl bg-white/[0.04] px-4 py-3 ring-1 ring-inset ring-white/10 transition-all duration-300 hover:translate-x-1 hover:bg-white/10"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold text-navy-dark">
                      <Check className="h-3.5 w-3.5" strokeWidth={3.5} aria-hidden />
                    </span>
                    <span className="text-white/90">{c}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={130} className="h-full">
            <div className="group relative h-full rounded-3xl bg-white p-6 shadow-lift ring-1 ring-navy/[0.05] transition-all duration-500 hover:-translate-y-2 hover:shadow-lift-hover sm:p-8 lg:p-10">
              <Eyebrow>What attorneys see</Eyebrow>
              <ExampleListing />
              <p className="leading-relaxed text-gray-600">
                Attorneys find you by distance from their client, see your credentials and experience, and send a
                request through the portal.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="apply" className="section scroll-mt-24 bg-white" aria-labelledby="apply-title">
        <div className="container mx-auto px-6 sm:px-8 lg:px-10">
          <Reveal className="mb-14 max-w-2xl">
            <Eyebrow>How to get listed</Eyebrow>
            <DisplayHeading id="apply-title">
              Three steps to <Accent>your listing.</Accent>
            </DisplayHeading>
          </Reveal>

          <ol className="mb-16 grid gap-6 md:grid-cols-3 lg:gap-8">
            {STEPS.map((s, i) => (
              <Reveal as="li" key={s.title} delay={i * 130} className="relative h-full">
                {i < STEPS.length - 1 && (
                  <span
                    aria-hidden
                    className="absolute left-[calc(100%-1rem)] top-[3.9rem] z-10 hidden h-0.5 w-[calc(2rem+1.5rem)] bg-gradient-to-r from-gold to-gold/30 md:block lg:w-[calc(2rem+2rem)]"
                  />
                )}
                <div className={cardClass(true, 'group h-full overflow-hidden')}>
                  <span
                    aria-hidden
                    className="pointer-events-none absolute right-5 top-3 font-heading text-[6.5rem] font-extrabold leading-none text-navy/[0.05] transition-colors duration-500 group-hover:text-gold/20"
                  >
                    {i + 1}
                  </span>
                  <div className="relative mb-6 flex items-center gap-4">
                    <span
                      aria-hidden
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-navy-light to-navy-dark font-heading text-xl font-extrabold text-gold-light shadow-lg shadow-navy/30 ring-4 ring-gold/20"
                    >
                      {i + 1}
                    </span>
                    <IconTile className="h-12 w-12 rounded-xl">
                      <s.icon className="h-6 w-6" />
                    </IconTile>
                  </div>
                  <h3 className="relative mb-3 font-heading text-2xl font-bold leading-tight text-navy">{s.title}</h3>
                  <p className="relative leading-relaxed text-gray-600">{s.body}</p>
                </div>
              </Reveal>
            ))}
          </ol>

          <div className="grid gap-10 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-16">
            <Reveal>
              <h3 className="mb-3 font-heading text-2xl font-bold text-navy">Start your application</h3>
              <p className="leading-relaxed text-gray-600">Takes a few minutes. We review every application.</p>
            </Reveal>
            <Reveal delay={120}>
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
            </Reveal>
          </div>
        </div>
      </section>
    </>
  )
}

/** The example listing in full: who they are, what sets them apart, everything they offer. */
function ExampleListing() {
  const l = EXAMPLE_LISTING
  return (
    <article
      aria-label={`Example listing: ${l.name}`}
      className={cn('relative mb-7 overflow-hidden rounded-2xl p-6 shadow-lg shadow-navy/20 sm:p-7', NAVY_FIELD)}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[radial-gradient(closest-side,rgba(212,168,75,0.22),transparent)]"
      />
      <h3 className="relative mb-2 font-heading text-[1.4rem] font-bold leading-tight tracking-tight text-white sm:text-2xl">{l.name}</h3>
      <p className="relative mb-5 flex items-center gap-1.5 text-sm text-white/70">
        <MapPin className="h-3.5 w-3.5 shrink-0 text-gold-light" aria-hidden />
        {l.kind} · {l.place}
      </p>

      <ul className="relative mb-6 flex flex-wrap gap-2">
        {l.highlights.map((h) => (
          <li
            key={h.label}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gold/15 px-3 py-1.5 font-heading text-[10px] font-bold uppercase leading-snug tracking-[0.1em] text-gold-light ring-1 ring-inset ring-gold/40"
          >
            <h.icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
            {h.label}
          </li>
        ))}
      </ul>

      <div className="relative space-y-4">
        {l.groups.map((g) => (
          <div key={g.label}>
            <p className="mb-2 font-heading text-[10px] font-bold uppercase tracking-[0.18em] text-white/50">{g.label}</p>
            <ul className="flex flex-wrap gap-1.5">
              {g.items.map((item) => (
                <li
                  key={item}
                  className="rounded-lg bg-white/[0.07] px-2.5 py-1 text-[13px] leading-snug text-white/90 ring-1 ring-inset ring-white/10 transition-colors duration-300 hover:bg-gold hover:text-navy-dark hover:ring-gold"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <span
        aria-hidden
        className="relative mt-6 inline-flex rounded-xl bg-gold px-5 py-3 font-heading text-[11px] font-bold uppercase tracking-[0.1em] text-navy-dark shadow-md shadow-gold/30"
      >
        Send request
      </span>
    </article>
  )
}

/** The same listing in a few lines, for the card that floats in the hero. */
function ListingSummary() {
  const l = EXAMPLE_LISTING
  return (
    <>
      <p className="mb-2 font-heading text-xl font-bold leading-tight tracking-tight text-navy">{l.name}</p>
      <p className="mb-4 text-sm text-gray-500">
        {l.kind} · {l.place}
      </p>
      <div className="mb-5 flex flex-wrap gap-1.5">
        {['Chiropractic', 'Physical therapy', 'Aquatic therapy', 'Pain management'].map((t) => (
          <span key={t} className="rounded-full bg-gold/15 px-2.5 py-1 font-heading text-[10px] font-bold uppercase tracking-[0.08em] text-gold-dark">
            {t}
          </span>
        ))}
        <span className="rounded-full bg-navy/[0.06] px-2.5 py-1 font-heading text-[10px] font-bold uppercase tracking-[0.08em] text-navy/70">
          +{l.groups.reduce((n, g) => n + g.items.length, 0) - 4} more
        </span>
      </div>
      <span className="inline-flex rounded-xl bg-gold px-5 py-3 font-heading text-[11px] font-bold uppercase tracking-[0.1em] text-navy-dark shadow-md shadow-gold/30">
        Send request
      </span>
    </>
  )
}
