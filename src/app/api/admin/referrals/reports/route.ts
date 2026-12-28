import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/api-auth'
import { caseRoute } from '@/lib/case-files/http'
import { reportDatesForAdmin } from '@/lib/case-files/store'

export const dynamic = 'force-dynamic'

/**
 * Which of the three reports each referral has, and since when.
 *
 * This is ALL the admin panel may know about case files. There is no admin
 * route that opens, lists or names one, and there must not be: the clinics
 * and the firms are told that Xpert Connect only gets a notice.
 */
export async function GET() {
  return caseRoute(async () => {
    const { error } = await requireAdmin()
    if (error) return error
    return NextResponse.json(await reportDatesForAdmin())
  })
}
