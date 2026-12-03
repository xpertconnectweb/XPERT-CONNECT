import { MapPinned, Send, ListChecks } from 'lucide-react'
import { DisplayHeading, StepNumber } from '@/components/marketing/primitives'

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
    <section id="how-it-works" className="section scroll-mt-24 bg-gray-50 pattern-bg" aria-labelledby="how-it-works-title">
      <div className="container mx-auto px-6 sm:px-8 lg:px-10">
        <div className="mb-12 max-w-2xl lg:mb-16">
          <DisplayHeading id="how-it-works-title" className="mb-4">
            How It Works
          </DisplayHeading>
          <p className="text-lg leading-relaxed text-gray-500">Three steps from client location to a scheduled provider.</p>
        </div>

        <ol className="relative grid gap-6 md:grid-cols-3 lg:gap-8">
          {/* The gold thread that joins the three steps, behind the cards. */}
          <span aria-hidden className="absolute left-[16%] right-[16%] top-[3.25rem] hidden h-px bg-gold/40 md:block" />
          {STEPS.map((step, i) => (
            <li
              key={step.title}
              className="relative rounded-2xl border border-gray-100 bg-white p-8 shadow-card transition-shadow hover:shadow-card-hover lg:p-9"
            >
              <div className="mb-7 flex items-center justify-between">
                <StepNumber n={i + 1} />
                <step.icon className="h-6 w-6 text-gold-dark" aria-hidden />
              </div>
              <h3 className="mb-3 font-heading text-xl font-bold leading-snug text-navy">{step.title}</h3>
              <p className="leading-relaxed text-gray-600">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
