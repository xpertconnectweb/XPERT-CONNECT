import { ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { HeroData } from '@/lib/landing-content'
import { ATTORNEY_LOGIN, DIRECTORY_DISCLAIMER } from '@/lib/site-nav'
import { Accent, ButtonLink, HeroBackdrop, HeroTag, NAVY_FIELD } from '@/components/marketing/primitives'
import { MapCard } from '@/components/marketing/MapCard'
import { HeroPortalMock } from '@/components/marketing/HeroPortalMock'

/**
 * The home page's opening screen.
 *
 * Words: the client's attorney-portal design of 2026-12-03, verbatim, with
 * the one change they asked for ("solo cambia provider a professional").
 * Look: the site's own. The navy radial field of 2026-12-01 stays; since
 * 2026-12-07 the headline is Montserrat like every other heading on the
 * site (the client asked for "la letra que tenemos en Xpert"), and the
 * portal beside the copy is a working picture, not a still one.
 */

const defaults: HeroData = {
  eyebrow: 'For personal injury attorneys and law firm staff',
  headlineLead: 'Find the',
  headlineAccent: 'closest professional',
  headlineTail: " to your client's home or work.",
  subtitle:
    'Search Florida professionals by location and specialty, send a request, and track scheduling and MMI status in one portal.',
  disclaimer: DIRECTORY_DISCLAIMER,
  ctaPrimaryText: ATTORNEY_LOGIN.label,
  ctaPrimaryHref: ATTORNEY_LOGIN.href,
  ctaSecondaryText: 'See How It Works',
  ctaSecondaryHref: '#how-it-works',
  note: 'Free attorney portal',
}

interface HeroProps {
  data?: HeroData | null
}

export function Hero({ data }: HeroProps) {
  const c = data ?? defaults

  return (
    <section id="hero" className={cn('relative overflow-hidden lg:flex lg:min-h-[100svh]', NAVY_FIELD)}>
      <HeroBackdrop />
      {/* The header (announcement bar + nav row) sits on top of this
          section: 36 + 80px on phones, 36 + 96px from lg. The container
          spans the page, so it lets the pointer through to the portal
          picture behind it; only the copy column takes it back. */}
      <div className="container pointer-events-none relative z-10 mx-auto flex w-full px-6 pb-16 pt-[152px] sm:px-8 lg:items-center lg:px-10 lg:pb-16 lg:pt-[176px]">
        <div className="pointer-events-auto w-full max-w-xl lg:max-w-[28rem] xl:max-w-[36rem]">
          <HeroTag className="animate-fade-up">{c.eyebrow}</HeroTag>

          <h1 className="mb-6 animate-fade-up font-heading text-[2.15rem] font-extrabold leading-[1.12] tracking-tight text-white [animation-delay:80ms] sm:text-5xl lg:text-[2.7rem] xl:text-[3.4rem] xl:leading-[1.08]">
            {c.headlineLead} <Accent tone="dark">{c.headlineAccent}</Accent>
            {c.headlineTail}
          </h1>

          <p className="mb-9 max-w-[34rem] animate-fade-up text-[1.0625rem] leading-[1.75] text-white/75 [animation-delay:160ms] lg:text-lg">
            {c.subtitle}
          </p>

          {/* On phones the portal picture sits between the copy and the
              buttons, as in the client's mobile artboard. */}
          <MapCard className="mb-8 animate-fade-up [animation-delay:240ms] lg:hidden" />

          <div className="flex animate-fade-up flex-col gap-4 [animation-delay:240ms] sm:flex-row lg:flex-col xl:flex-row">
            <ButtonLink href={c.ctaPrimaryHref} variant="gold">
              {c.ctaPrimaryText}
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" aria-hidden />
            </ButtonLink>
            <ButtonLink href={c.ctaSecondaryHref} variant="outline-light">
              {c.ctaSecondaryText}
            </ButtonLink>
          </div>
          <p className="mt-4 flex animate-fade-up items-center gap-2 font-heading text-[13px] font-semibold text-white/70 [animation-delay:320ms]">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            {c.note}
          </p>

          <p className="mt-8 max-w-[30rem] animate-fade-up border-t border-white/10 pt-5 text-xs leading-relaxed text-white/50 [animation-delay:400ms]">
            {c.disclaimer}
          </p>
        </div>
      </div>

      <HeroPortalMock />
    </section>
  )
}
