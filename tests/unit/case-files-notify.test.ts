import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/email/base', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/email/base')>()),
  sendEmail: vi.fn().mockResolvedValue(undefined),
}))
vi.mock('@/lib/data', () => ({
  getClinicById: vi.fn(),
  getLawyerById: vi.fn(),
  getLawyerUsersByEntityId: vi.fn(),
  getUsersByClinicId: vi.fn(),
}))
vi.mock('@/lib/case-files/store', () => ({
  STORAGE_LIMIT_BYTES: 1000,
  STORAGE_WARN_BYTES: 800,
  storedBytes: vi.fn(),
  alreadyNotified: vi.fn(),
}))

import { sendEmail, INTERNAL_EMAIL } from '@/lib/email/base'
import * as data from '@/lib/data'
import * as store from '@/lib/case-files/store'
import { notifyMessageSent, notifyReportSent } from '@/lib/case-files/notify'
import type { CaseReferral } from '@/lib/case-files/access'
import { fakeClinic, fakeLawyer, fakeReferral } from '../api/_helpers'

const mail = vi.mocked(sendEmail)
const referral = fakeReferral({ id: 'ref-9', patientName: 'Zoraida Quintanilla', patientPhone: '305-555-7788' }) as CaseReferral
const SENT_AT = '2026-12-28T15:00:00Z'

beforeEach(() => {
  vi.clearAllMocks()
  mail.mockResolvedValue(undefined as never)
  vi.mocked(data.getClinicById).mockResolvedValue(fakeClinic({ email: 'front@clinic.test' }) as never)
  vi.mocked(data.getLawyerById).mockResolvedValue(fakeLawyer({ email: 'office@firm.test' }) as never)
  vi.mocked(data.getLawyerUsersByEntityId).mockResolvedValue([{ email: 'dana@firm.test' }, { email: 'office@firm.test' }] as never)
  vi.mocked(data.getUsersByClinicId).mockResolvedValue([{ email: '' }] as never)
  vi.mocked(store.storedBytes).mockResolvedValue(10)
  vi.mocked(store.alreadyNotified).mockResolvedValue(false)
})

const recipients = () => mail.mock.calls.map(([m]) => m.to)

describe('notices about case files', () => {
  it('tells the firm once per address, then Xpert Connect', async () => {
    await notifyReportSent(referral, 'mri_report', SENT_AT)
    expect(recipients()).toEqual(['office@firm.test', 'dana@firm.test', INTERNAL_EMAIL])
    expect(mail.mock.calls[0][0].html).toContain('/professionals/referrals?case=ref-9')
  })

  it('never carries the patient in any email, nor a way in for Xpert Connect', async () => {
    await notifyReportSent(referral, 'initial_report', SENT_AT)
    await notifyMessageSent(referral, 'lawyer', { id: 'msg-1', createdAt: SENT_AT })
    for (const [m] of mail.mock.calls) {
      expect(m.subject + m.html).not.toMatch(/Zoraida|Quintanilla|555-7788/)
    }
    const internal = mail.mock.calls.filter(([m]) => m.to === INTERNAL_EMAIL).map(([m]) => m.html)
    expect(internal).toHaveLength(2)
    for (const html of internal) expect(html).not.toContain('ref-9')
  })

  it('sends one message notice per burst', async () => {
    vi.mocked(store.alreadyNotified).mockResolvedValue(true)
    await notifyMessageSent(referral, 'clinic', { id: 'msg-2', createdAt: SENT_AT })
    expect(mail).not.toHaveBeenCalled()
  })

  it('writes to the clinic when the firm writes', async () => {
    await notifyMessageSent(referral, 'lawyer', { id: 'msg-1', createdAt: SENT_AT })
    expect(recipients()).toEqual(['front@clinic.test', INTERNAL_EMAIL])
  })

  it('says so when the clinic has no email, because nobody there finds out', async () => {
    vi.mocked(data.getClinicById).mockResolvedValue(fakeClinic({ email: '' }) as never)
    await notifyMessageSent(referral, 'lawyer', { id: 'msg-1', createdAt: SENT_AT })
    expect(recipients()).toEqual([INTERNAL_EMAIL])
    const { html } = mail.mock.calls[0][0]
    expect(html).toContain('has no email on file')
    expect(html).not.toContain('no portal login yet')
  })

  it('says so when the firm has neither login nor email', async () => {
    vi.mocked(data.getLawyerById).mockResolvedValue(fakeLawyer({ email: '' }) as never)
    vi.mocked(data.getLawyerUsersByEntityId).mockResolvedValue([])
    await notifyMessageSent(referral, 'clinic', { id: 'msg-1', createdAt: SENT_AT })
    const { html } = mail.mock.calls[0][0]
    expect(html).toContain('nobody there can read the message')
    expect(html).toContain('has no email on file')
  })

  it('adds no warning when the other side can be reached', async () => {
    await notifyReportSent(referral, 'mri_report', SENT_AT)
    await notifyMessageSent(referral, 'lawyer', { id: 'msg-1', createdAt: SENT_AT })
    for (const [m] of mail.mock.calls) expect(m.html).not.toMatch(/no portal login yet|no email on file/)
  })

  it('still tells Xpert Connect when an address fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mail.mockRejectedValueOnce(new Error('bounced'))
    await notifyReportSent(referral, 'final_report', SENT_AT)
    expect(recipients()).toContain(INTERNAL_EMAIL)
  })

  it('warns Xpert Connect about a firm without a login and about full storage', async () => {
    vi.mocked(data.getLawyerUsersByEntityId).mockResolvedValue([])
    vi.mocked(store.storedBytes).mockResolvedValue(900)
    await notifyReportSent(referral, 'final_report', SENT_AT)
    const internal = mail.mock.calls.at(-1)![0].html
    expect(internal).toContain('no portal login yet')
    expect(internal).toContain('90% full')
  })
})
