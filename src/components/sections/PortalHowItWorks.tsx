import { MapPinned, Send, ListChecks } from 'lucide-react'
import { DisplayHeading, IconTile, StepNumber, cardClass } from '@/components/marketing/primitives'
import { Reveal } from '@/components/marketing/Reveal'

/**
 * "How It Works" on the home page: the three steps of the attorney
 * portal. Copy is the client's (attorney-portal design, 2026-12-03).
 */
const STEPS = [
  {
    icon: MapPinned,
    title: 'Search by client location',
    body: "Enter the client's home or work address and see the closest providers on the map, filtered by type and specialty.",
  },
  {
    icon: Send,
    title: 'Send a request in the portal',
    body: 'Pick the provider and send the request. It goes straight to their office, with no phone tag.',
  },
  {
    icon: ListChecks,
    title: 'Track every update',
    body: 'Follow scheduling, MRI, specialist visits, and MMI status in one place, and stay current without chasing calls.',
  },
]

export function PortalHowItWorks() {
  return (
    <section
      id="how-it-works"
      className="relative scroll-mt-24 overflow-hidden bg-gradient-to-b from-gray-50 to-white pb-20 pt-24 pattern-bg lg:pb-24 lg:pt-32"
      aria-labelledby="how-it-works-title"
    >
      <div aria-hidden className="pointer-events-none absolute -right-48 -top-10 h-[38rem] w-[38rem] rounded-full bg-[radial-gradient(closest-side,rgba(212,168,75,0.14),transparent)]" />
      <div className="container relative mx-auto px-6 sm:px-8 lg:px-10">
        <Reveal className="mb-12 max-w-2xl lg:mb-16">
          <DisplayHeading id="how-it-works-title" className="mb-4">
            How It Works
          </DisplayHeading>
          <p className="text-lg leading-relaxed text-gray-500">Three steps from client location to a scheduled provider.</p>
        </Reveal>

        <ol className="relative grid gap-6 md:grid-cols-3 lg:gap-8">
          {STEPS.map((step, i) => (
            <Reveal as="li" key={step.title} delay={i * 130} className="relative h-full">
              {/* The gold thread to the next step. */}
              {i < STEPS.length - 1 && (
                <span
                  aria-hidden
                  className="absolute left-[calc(100%-1rem)] top-[3.6rem] z-10 hidden h-0.5 w-[calc(2rem+1.5rem)] bg-gradient-to-r from-gold to-gold/30 md:block lg:w-[calc(2rem+2rem)]"
                />
              )}
              <div className={cardClass(true, 'group h-full overflow-hidden')}>
                {/* A large numeral behind the card's corner, for depth. */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute right-5 top-3 font-heading text-[6.5rem] font-extrabold leading-none text-navy/[0.05] transition-colors duration-500 group-hover:text-gold/20"
                >
                  {i + 1}
                </span>
                <span aria-hidden className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-gold to-gold-light transition-transform duration-500 group-hover:scale-x-100" />
                <div className="relative mb-7 flex items-center gap-4">
                  <StepNumber n={i + 1} />
                  <IconTile className="h-12 w-12 rounded-xl">
                    <step.icon className="h-6 w-6" />
                  </IconTile>
                </div>
                <h3 className="relative mb-3 font-heading text-xl font-bold leading-snug text-navy">{step.title}</h3>
                <p className="relative leading-relaxed text-gray-600">{step.body}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}
