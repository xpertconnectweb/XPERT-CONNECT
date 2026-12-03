import { Suspense } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { COMPANY_NAME } from '@/lib/constants'
import { getProSummary } from '@/lib/pros'
import { PRO_CATEGORIES, PRO_CATEGORY_IDS, isProCategory } from '@/lib/pro-categories'
import { jsonForScript } from '@/lib/security/url'
import { DirectoryMasthead, ProDisclaimer } from '@/components/directory/DirectoryBanner'
import { ProDirectoryClient } from '@/components/directory/ProDirectoryClient'
import { CATEGORY_ICON } from '@/components/directory/pro-meta'

/**
 * The four professional directories: /directory/experts,
 * /directory/nurse-reviewers, /directory/realtors and
 * /directory/insurance-agents. Categories of the Directory menu from the
 * client's attorney-portal design (2026-12-03), researched and verified for
 * Florida. /directory/attorneys is its own, static, route.
 */
export const dynamicParams = false

export function generateStaticParams() {
  return PRO_CATEGORY_IDS.map((category) => ({ category }))
}

type Params = { params: Promise<{ category: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { category } = await params
  if (!isProCategory(category)) return {}
  const meta = PRO_CATEGORIES[category]
  const title = `${meta.label} Directory, Florida | ${COMPANY_NAME}`
  return {
    title,
    description: `${meta.description} Free, no sign-up.`,
    alternates: { canonical: `/directory/${category}` },
    openGraph: { title, description: meta.description, url: `https://www.xpertconnect.com/directory/${category}`, type: 'website' },
  }
}

export default async function ProDirectoryPage({ params }: Params) {
  const { category } = await params
  if (!isProCategory(category)) notFound()
  const meta = PRO_CATEGORIES[category]
  const summary = getProSummary(category, 24)

  /** Only the listings actually in the HTML; no telephone or street, which the listing withholds. */
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${meta.label} Directory`,
    description: meta.description,
    url: `https://www.xpertconnect.com/directory/${category}`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: summary.showcase.length,
      itemListElement: summary.showcase.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'LocalBusiness',
          name: p.name,
          address: {
            '@type': 'PostalAddress',
            addressLocality: p.city,
            addressRegion: 'FL',
            postalCode: p.zipCode || undefined,
            addressCountry: 'US',
          },
        },
      })),
    },
  }

  return (
    <div className="section bg-gray-50">
      <div className="container mx-auto px-4">
        <DirectoryMasthead
          as="h1"
          icon={CATEGORY_ICON[category]}
          eyebrow="Florida · Free · No sign-up"
          title={`${meta.label} Directory`}
          description={meta.description}
          stats={[
            { value: summary.total.toLocaleString('en-US'), label: `Verified ${meta.noun.many}` },
            { value: String(summary.specialties.length), label: summary.specialties.length === 1 ? 'Specialty' : 'Specialties' },
            { value: String(summary.counties.length), label: 'Counties' },
          ]}
        />

        <div className="mt-8 lg:mt-10">
          <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl border border-gray-200/80 bg-white" />}>
            <ProDirectoryClient
              category={category}
              initialPros={summary.showcase}
              initialSpecialties={summary.specialties}
              initialCounties={summary.counties}
              total={summary.total}
            />
          </Suspense>
        </div>

        <div className="mt-10 max-w-3xl">
          <ProDisclaimer label={meta.label} sources={meta.sources} />
        </div>
      </div>

      {summary.showcase.length > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonForScript(jsonLd) }} />
      )}
    </div>
  )
}
