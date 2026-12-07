import { Suspense } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { COMPANY_EMAIL, COMPANY_NAME } from '@/lib/constants'
import { DIRECTORY_CATEGORIES, type DirectoryCategoryId } from '@/lib/site-nav'
import { getDirectorySummary } from '@/lib/directory-summary'
import { getBodyShopSummary } from '@/lib/body-shops'
import { countProsByCategory } from '@/lib/pros'
import { hubSample } from '@/lib/nearby'
import { Accent, DarkHero, DisplayHeading, HeroTag, IconTile, cardClass } from '@/components/marketing/primitives'
import { Reveal } from '@/components/marketing/Reveal'
import { HubResults, HubSearch } from '@/components/directory/DirectoryHub'
import { CATEGORY_ICON } from '@/components/directory/pro-meta'

/**
 * The directory hub, from the client's "Desktop directory page" artboard
 * (2026-12-03): search by location and distance, browse the six
 * categories, and see what is nearest in each. Copy is the client's.
 *
 * Each category opens its own list: /directory/attorneys (the lawyers
 * directory that used to live here), /body-shops, and the four
 * professional directories under /directory/<category>.
 */
export const revalidate = 3600

export const metadata: Metadata = {
  title: `Directory: Attorneys, Body Shops, Experts and More in Florida | ${COMPANY_NAME}`,
  description:
    'Search attorneys, body shops, experts, nurse record reviewers, realtors, and health and life insurance agents by location.',
  alternates: { canonical: '/directory' },
}

export default async function DirectoryHubPage() {
  const [lawyers, sample] = await Promise.all([getDirectorySummary(1), hubSample(6)])
  const pros = countProsByCategory()
  const totals: Record<DirectoryCategoryId, number> = {
    attorneys: lawyers.total,
    'body-shops': getBodyShopSummary(1).total,
    experts: pros.get('experts') ?? 0,
    'nurse-reviewers': pros.get('nurse-reviewers') ?? 0,
    realtors: pros.get('realtors') ?? 0,
    'insurance-agents': pros.get('insurance-agents') ?? 0,
  }
  const nouns: Record<DirectoryCategoryId, string> = {
    attorneys: 'firms',
    'body-shops': 'shops',
    experts: 'experts',
    'nurse-reviewers': 'reviewers',
    realtors: 'offices',
    'insurance-agents': 'agencies',
  }

  return (
    <>
      <DarkHero>
        <div className="max-w-4xl">
          <HeroTag className="animate-fade-up">Directory</HeroTag>
          <DisplayHeading as="h1" size="hero" tone="dark" className="mb-6 animate-fade-up [animation-delay:80ms]">
            Find the right <Accent tone="dark">professional</Accent>, where you need them.
          </DisplayHeading>
          <p className="mb-10 max-w-2xl animate-fade-up text-[1.0625rem] leading-[1.75] text-white/75 [animation-delay:160ms] lg:text-lg">
            Search attorneys, body shops, experts, nurse record reviewers, realtors, and health and life insurance agents
            by location.
          </p>
          <div className="relative animate-fade-up [animation-delay:240ms]">
            <div aria-hidden className="absolute -inset-12 bg-[radial-gradient(closest-side,rgba(212,168,75,0.26)_55%,transparent)]" />
            <Suspense fallback={<div className="h-[148px] rounded-3xl bg-white/95" />}>
              <HubSearch />
            </Suspense>
          </div>
        </div>
      </DarkHero>

      <section className="section relative overflow-hidden bg-gradient-to-b from-gray-50 to-white pattern-bg" aria-labelledby="categories-title">
        <div aria-hidden className="pointer-events-none absolute -right-48 -top-10 h-[38rem] w-[38rem] rounded-full bg-[radial-gradient(closest-side,rgba(212,168,75,0.14),transparent)]" />
        <div className="container relative mx-auto px-6 sm:px-8 lg:px-10">
          <Reveal className="mb-12 max-w-2xl">
            <DisplayHeading id="categories-title" className="mb-4">
              Browse by category
            </DisplayHeading>
            <p className="text-lg text-gray-500">Choose a category, then search by location.</p>
          </Reveal>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {DIRECTORY_CATEGORIES.map((c, i) => {
              const Icon = CATEGORY_ICON[c.id]
              const total = totals[c.id]
              return (
                <Reveal as="li" key={c.id} delay={(i % 3) * 110} className="h-full">
                  <Link
                    href={c.href}
                    className={cardClass(true, 'group flex h-full flex-col overflow-hidden p-7 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold lg:p-8')}
                  >
                    <span aria-hidden className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-gold to-gold-light transition-transform duration-500 group-hover:scale-x-100" />
                    <Icon aria-hidden className="pointer-events-none absolute -bottom-6 -right-4 h-32 w-32 text-navy/[0.035] transition-all duration-700 group-hover:-translate-y-1 group-hover:text-gold/15" />
                    <span className="relative mb-6 flex items-center justify-between">
                      <IconTile>
                        <Icon className="h-7 w-7" />
                      </IconTile>
                      {total > 0 && (
                        <span className="rounded-full bg-navy/[0.06] px-3 py-1 font-heading text-[11px] font-bold text-navy transition-colors duration-300 group-hover:bg-gold/20">
                          {total.toLocaleString('en-US')} {nouns[c.id]}
                        </span>
                      )}
                    </span>
                    <h3 className="relative mb-2 font-heading text-xl font-bold leading-tight text-navy lg:text-[1.375rem]">{c.label}</h3>
                    <p className="relative mb-6 leading-relaxed text-gray-600">{c.blurb}</p>
                    <span className="relative mt-auto inline-flex items-center gap-2 font-heading text-[12px] font-bold uppercase tracking-[0.14em] text-gold-dark transition-all duration-300 group-hover:gap-3 group-hover:text-navy">
                      Browse
                      <ArrowRight className="h-4 w-4" aria-hidden />
                    </span>
                  </Link>
                </Reveal>
              )
            })}
          </ul>
        </div>
      </section>

      <section id="results" className="scroll-mt-24 bg-white pb-24 pt-6 lg:pb-32 lg:pt-8" aria-label="Results">
        <div className="container mx-auto px-6 sm:px-8 lg:px-10">
          <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-gray-50" />}>
            <HubResults sample={sample} />
          </Suspense>
          <p className="mt-10 max-w-3xl text-xs leading-relaxed text-gray-500">
            This directory is compiled from publicly available information. A listing does not imply endorsement,
            affiliation, or any relationship between the listed business and Xpert Connect.{' '}
            <a
              href={`mailto:${COMPANY_EMAIL}?subject=${encodeURIComponent('Directory listing correction')}`}
              className="font-medium text-gold-dark underline underline-offset-2 hover:text-navy"
            >
              Report an error or request removal
            </a>
            .
          </p>
        </div>
      </section>
    </>
  )
}
