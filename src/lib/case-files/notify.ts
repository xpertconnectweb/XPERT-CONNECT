import 'server-only'
import { getClinicById, getLawyerById, getLawyerUsersByEntityId, getUsersByClinicId } from '@/lib/data'
import { caseInternalEmail, caseMessageEmail, caseReportEmail } from '@/lib/email'
import { caseDocumentLabel, type CaseDocumentType, type CaseSide } from '@/lib/case-documents'
import { STORAGE_LIMIT_BYTES, STORAGE_WARN_BYTES, storedBytes, alreadyNotified } from './store'
import type { CaseReferral } from './access'

/** Resend allows two sends a second; same pacing as the referral emails. */
const EMAIL_PACING_MS = 600

/**
 * One email per burst of chat, not one per line typed. The plan sends 100
 * emails a day, and a conversation would spend them in an afternoon.
 */
export const MESSAGE_EMAIL_QUIET_MINUTES = 15

/** Each step on its own: one bad address must not cost the others their notice. */
async function sendInOrder(steps: Array<() => Promise<unknown>>): Promise<void> {
  for (let i = 0; i < steps.length; i++) {
    if (i > 0) await new Promise((resolve) => setTimeout(resolve, EMAIL_PACING_MS))
    try {
      await steps[i]()
    } catch (err) {
      console.error('case files: email failed:', err instanceof Error ? err.message : err)
    }
  }
}

async function addressesOf(side: CaseSide, referral: CaseReferral): Promise<{ emails: string[]; users: number }> {
  const [org, users] =
    side === 'lawyer'
      ? await Promise.all([getLawyerById(referral.lawyerId), getLawyerUsersByEntityId(referral.lawyerId)])
      : await Promise.all([getClinicById(referral.clinicId), getUsersByClinicId(referral.clinicId)])
  const emails = new Set([org?.email, ...users.map((u) => u.email)].filter((e): e is string => Boolean(e)))
  return { emails: Array.from(emails), users: users.length }
}

/**
 * What stops the other side from finding out. With no email or no login on
 * file, Xpert Connect would read "sent" and believe somebody there knows.
 */
function reachNotices(name: string, { emails, users }: { emails: string[]; users: number }, action: string): string[] {
  return [
    ...(users === 0 ? [`${name} has no portal login yet, so nobody there can ${action}.`] : []),
    ...(emails.length === 0 ? [`${name} has no email on file, so nobody there was notified. Please let them know and add their email.`] : []),
  ]
}

export function firmNameOf(referral: CaseReferral): string {
  return referral.lawyerFirm || referral.lawyerName || 'Attorney'
}

async function storageNotice(): Promise<string[]> {
  try {
    const used = await storedBytes()
    if (used < STORAGE_WARN_BYTES) return []
    const percent = Math.round((used / STORAGE_LIMIT_BYTES) * 100)
    return [`Report storage is ${percent}% full. When it reaches 100%, clinics cannot send new reports until space is added.`]
  } catch {
    return []
  }
}

/** Runs inside `waitUntil`, so it must never reject. */
export async function notifyReportSent(
  referral: CaseReferral,
  docType: CaseDocumentType,
  sentAt: string
): Promise<void> {
  try {
    const label = caseDocumentLabel(docType)
    const firm = firmNameOf(referral)
    const [reach, storage] = await Promise.all([addressesOf('lawyer', referral), storageNotice()])
    const notices = [...reachNotices(firm, reach, 'download the report'), ...storage]
    await sendInOrder([
      ...reach.emails.map((to) => () => caseReportEmail(to, firm, referral.clinicName, label, referral.id)),
      () => caseInternalEmail({ what: label, from: referral.clinicName, to: firm, sentAt, notices }),
    ])
  } catch (err) {
    console.error('case files: notifyReportSent failed:', err instanceof Error ? err.message : err)
  }
}

/** Runs inside `waitUntil`, so it must never reject. */
export async function notifyMessageSent(
  referral: CaseReferral,
  side: CaseSide,
  message: { id: string; createdAt: string }
): Promise<void> {
  try {
    if (await alreadyNotified(referral.id, side, message.id, MESSAGE_EMAIL_QUIET_MINUTES)) return
    const firm = firmNameOf(referral)
    const [from, to] = side === 'clinic' ? [referral.clinicName, firm] : [firm, referral.clinicName]
    const reach = await addressesOf(side === 'clinic' ? 'lawyer' : 'clinic', referral)
    const notices = reachNotices(to, reach, 'read the message')
    await sendInOrder([
      ...reach.emails.map((address) => () => caseMessageEmail(address, to, from, referral.id)),
      () => caseInternalEmail({ what: 'Message', from, to, sentAt: message.createdAt, notices }),
    ])
  } catch (err) {
    console.error('case files: notifyMessageSent failed:', err instanceof Error ? err.message : err)
  }
}
