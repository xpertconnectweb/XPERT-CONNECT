import { Suspense } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { COMPANY_EMAIL, COMPANY_NAME } from '@/lib/constants'
import { display } from '@/lib/fonts'
import { cn } from '@/lib/utils'
import { DIRECTORY_CATEGORIES, type DirectoryCategoryId } from '@/lib/site-nav'
import { getDirectorySummary } from '@/lib/directory-summary'
import { getBodyShopSummary } from '@/lib/body-shops'
import { countProsByCategory } from '@/lib/pros'
import { hubSample } from '@/lib/nearby'
import { Accent, DarkHero, DisplayHeading, HeroTag } from '@/components/marketing/primitives'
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
          <HeroTag>Directory</HeroTag>
          <DisplayHeading as="h1" size="hero" tone="dark" className="mb-6">
            Find the right <Accent tone="dark">professional</Accent>, where you need them.
          </DisplayHeading>
          <p className="mb-10 max-w-2xl text-[1.0625rem] leading-[1.75] text-white/75 lg:text-lg">
            Search attorneys, body shops, experts, nurse record reviewers, realtors, and health and life insurance agents
            by location.
          </p>
          <Suspense fallback={<div className="h-[148px] rounded-2xl bg-white/95" />}>
            <HubSearch />
          </Suspense>
        </div>
      </DarkHero>

      <section className="section bg-gray-50 pattern-bg" aria-labelledby="categories-title">
        <div className="container mx-auto px-6 sm:px-8 lg:px-10">
          <div className="mb-12 max-w-2xl">
            <DisplayHeading id="categories-title" className="mb-4">
              Browse by category
            </DisplayHeading>
            <p className="text-lg text-gray-500">Choose a category, then search by location.</p>
          </div>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {DIRECTORY_CATEGORIES.map((c) => {
              const Icon = CATEGORY_ICON[c.id]
              const total = totals[c.id]
              return (
                <li key={c.id}>
                  <Link
                    href={c.href}
                    className="group flex h-full flex-col rounded-2xl border border-gray-100 bg-white p-7 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                  >
                    <span className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-navy text-gold-light">
                      <Icon className="h-6 w-6" aria-hidden />
                    </span>
                    <h3 className={cn(display.className, 'mb-2 text-[1.6rem] font-normal leading-tight text-navy')}>{c.label}</h3>
                    <p className="mb-6 leading-relaxed text-gray-600">{c.blurb}</p>
                    <span className="mt-auto flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 font-heading text-[12px] font-bold uppercase tracking-[0.16em] text-gold-dark group-hover:text-navy">
                        Browse
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                      </span>
                      {total > 0 && (
                        <span className="text-xs font-medium text-gray-400">
                          {total.toLocaleString('en-US')} {nouns[c.id]}
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      <section id="results" className="section scroll-mt-24 bg-white" aria-label="Results">
        <div className="container mx-auto px-6 sm:px-8 lg:px-10">
          <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-gray-50" />}>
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
