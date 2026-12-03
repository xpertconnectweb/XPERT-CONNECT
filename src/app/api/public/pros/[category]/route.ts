import { NextResponse } from 'next/server'
import { getProListings } from '@/lib/pros'
import { PRO_CATEGORY_IDS, isProCategory } from '@/lib/pro-categories'

/**
 * The feed of one professional directory (experts, nurse-reviewers,
 * realtors, insurance-agents): each listing's name, specialty and place,
 * and nothing else. Phone, website and street come only from
 * ./[id]/inquiry, after the visitor fills in the form.
 *
 * Static, like /api/public/body-shops: the data is a file shipped with the
 * build (`src/data/pros.json`), so a deploy is the only way it changes.
 */
export const dynamic = 'force-static'
export const dynamicParams = false

export function generateStaticParams() {
  return PRO_CATEGORY_IDS.map((category) => ({ category }))
}

export async function GET(_request: Request, { params }: { params: Promise<{ category: string }> }) {
  const { category } = await params
  if (!isProCategory(category)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(getProListings(category))
}
