import { NextRequest, NextResponse } from 'next/server'
import { waitUntil } from '@vercel/functions'
import { v4 as uuidv4 } from 'uuid'
import { logActivity } from '@/lib/activity-log'
import { requireCaseAccess } from '@/lib/case-files/access'
import { PRIVATE_HEADERS, caseRoute } from '@/lib/case-files/http'
import { firmNameOf, notifyMessageSent } from '@/lib/case-files/notify'
import { createMessage } from '@/lib/case-files/store'
import { MAX_MESSAGE_LENGTH } from '@/lib/case-documents'
import { readJsonBody, str } from '@/lib/security/http'
import { RATE_LIMITS, enforceRateLimits } from '@/lib/security/rate-limit'

/** Shared with the email loop inside waitUntil; see the referrals route. */
export const maxDuration = 30

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return caseRoute(async () => {
    const { id } = await params
    const access = await requireCaseAccess(id)
    if (!access.ok) return access.response
    const { referral, side, user } = access

    const parsed = await readJsonBody(request)
    if (!parsed.ok) return parsed.response
    // Not run through sanitize(): it deletes anything between "<" and ">", and
    // "BP < 120, HR > 60" is a normal sentence here. React escapes it on screen
    // and no email carries it.
    const body = str(parsed.body.body)
    if (!body) return NextResponse.json({ error: 'Write a message first.' }, { status: 400 })
    if (body.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json({ error: `Messages can be up to ${MAX_MESSAGE_LENGTH} characters.` }, { status: 400 })
    }

    const limited = await enforceRateLimits([[RATE_LIMITS.caseMessagePerUser, user.id]])
    if (limited) return limited

    const message = await createMessage({
      id: `msg-${uuidv4()}`,
      referralId: id,
      side,
      userId: user.id,
      senderName: user.name,
      body,
    })

    // Who wrote to whom, and nothing else: this feed is what Xpert Connect sees.
    const firm = firmNameOf(referral)
    await logActivity({
      userId: user.id,
      userName: side === 'clinic' ? referral.clinicName : firm,
      action: 'case_message_sent',
      targetType: 'referral',
      targetId: id,
      targetName: side === 'clinic' ? firm : referral.clinicName,
    })
    waitUntil(notifyMessageSent(referral, side, message))

    return NextResponse.json(message, { status: 201, headers: PRIVATE_HEADERS })
  })
}
