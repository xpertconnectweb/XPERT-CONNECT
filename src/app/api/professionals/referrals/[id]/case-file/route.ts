import { NextRequest, NextResponse } from 'next/server'
import { getLawyerUsersByEntityId } from '@/lib/data'
import { requireCaseAccess } from '@/lib/case-files/access'
import { PRIVATE_HEADERS, caseRoute } from '@/lib/case-files/http'
import { listDocuments, listMessages } from '@/lib/case-files/store'
import { firmNameOf } from '@/lib/case-files/notify'
import type { CaseFile } from '@/lib/case-documents'

export const dynamic = 'force-dynamic'

/** Everything the two sides share about one referral. Never an admin: see access.ts. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return caseRoute(async () => {
    const { id } = await params
    const access = await requireCaseAccess(id)
    if (!access.ok) return access.response
    const { referral, side } = access

    const loadedAt = new Date().toISOString()
    const [documents, messages, firmUsers] = await Promise.all([
      listDocuments(id),
      listMessages(id),
      getLawyerUsersByEntityId(referral.lawyerId),
    ])
    const body: CaseFile = {
      side,
      clinicName: referral.clinicName,
      firmName: firmNameOf(referral),
      patientName: referral.patientName,
      documents,
      messages,
      firmHasLogin: firmUsers.length > 0,
      loadedAt,
    }
    return NextResponse.json(body, { headers: PRIVATE_HEADERS })
  })
}
