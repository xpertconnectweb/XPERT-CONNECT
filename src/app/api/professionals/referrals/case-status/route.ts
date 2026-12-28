import { NextResponse } from 'next/server'
import { requireCaseParty } from '@/lib/case-files/access'
import { caseFilesConfigured } from '@/lib/case-files/crypto'
import { PRIVATE_HEADERS, caseRoute } from '@/lib/case-files/http'
import { caseStatusesFor } from '@/lib/case-files/store'

export const dynamic = 'force-dynamic'

/**
 * Reports sent and unread marks for every referral of the caller's
 * organisation, keyed by referral id. Apart from the referral list so that a
 * failure here costs the chips, not the list.
 */
export async function GET() {
  return caseRoute(async () => {
    const party = await requireCaseParty()
    if (!party.ok) return party.response
    // Without a key nothing can be sent or opened, so do not offer it.
    if (!caseFilesConfigured()) {
      return NextResponse.json({ error: 'Sharing reports is not available yet.' }, { status: 503 })
    }
    return NextResponse.json(await caseStatusesFor(party.side, party.orgId), { headers: PRIVATE_HEADERS })
  })
}
