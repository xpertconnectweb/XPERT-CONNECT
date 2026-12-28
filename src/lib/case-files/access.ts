import 'server-only'
import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/api-auth'
import { getReferralById, lookupUserForSession } from '@/lib/data'
import type { CaseSide } from '@/lib/case-documents'
import type { Referral, User } from '@/types/professionals'

/** A referral that joins a clinic to a firm, so it has two sides to share with. */
export type CaseReferral = Referral & { lawyerId: string }

export type CaseAccess =
  | { ok: true; side: CaseSide; user: User; referral: CaseReferral }
  | { ok: false; response: NextResponse }

export type PartyAccess =
  | { ok: true; side: CaseSide; orgId: string; user: User }
  | { ok: false; response: NextResponse }

function deny(error: string, status: number): { ok: false; response: NextResponse } {
  return { ok: false, response: NextResponse.json({ error }, { status }) }
}

/**
 * Is the caller a clinic or a firm, and which one?
 *
 * ADMIN IS NOT ON THE LIST, and must never be. The whole point of a case file
 * is that Xpert Connect cannot open it. Every other referral route lets an
 * admin through; copying that habit here would break the promise made to the
 * clinics and the firms.
 *
 * The user is read again from the database rather than trusted from the
 * session: a token is up to five minutes behind (src/lib/auth.ts), and an
 * account moved to another firm must lose the old firm's medical reports now,
 * not in five minutes.
 */
export async function requireCaseParty(): Promise<PartyAccess> {
  const { session, error } = await requireAuth(['clinic', 'lawyer'])
  if (error) return { ok: false, response: error }

  const lookup = await lookupUserForSession(session.user.id)
  if (lookup.status === 'error') return deny('Please try again in a moment.', 503)
  if (lookup.status === 'missing') return deny('Unauthorized', 401)

  const { user } = lookup
  if (user.role === 'clinic' && user.clinicId) {
    return { ok: true, side: 'clinic', orgId: user.clinicId, user }
  }
  if (user.role === 'lawyer' && user.lawyerId) {
    return { ok: true, side: 'lawyer', orgId: user.lawyerId, user }
  }
  return deny('Forbidden', 403)
}

/**
 * Is the caller one of the two parties to THIS referral?
 *
 * A referral that belongs to someone else answers 404, the same as one that
 * does not exist, so ids cannot be probed.
 */
export async function requireCaseAccess(referralId: string): Promise<CaseAccess> {
  const party = await requireCaseParty()
  if (!party.ok) return party

  const referral = await getReferralById(referralId)
  // Clinic-to-clinic referrals have no attorney to share with.
  if (!referral || referral.referralKind !== 'lawyer' || !referral.lawyerId) {
    return deny('Referral not found', 404)
  }
  const ownerId = party.side === 'clinic' ? referral.clinicId : referral.lawyerId
  if (ownerId !== party.orgId) return deny('Referral not found', 404)

  return {
    ok: true,
    side: party.side,
    user: party.user,
    referral: { ...referral, lawyerId: referral.lawyerId },
  }
}
