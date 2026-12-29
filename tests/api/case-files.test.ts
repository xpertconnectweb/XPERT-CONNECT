// @vitest-environment node
import crypto from 'node:crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { buildRequireAdmin, buildRequireAuth, buildSession, fakeReferral, flushWaitUntil } from './_helpers'

vi.mock('@/lib/api-auth', () => ({ requireAuth: vi.fn(), requireAdmin: vi.fn() }))
vi.mock('@/lib/data', () => ({
  getReferralById: vi.fn(),
  lookupUserForSession: vi.fn(),
  getLawyerUsersByEntityId: vi.fn(),
}))
vi.mock('@/lib/activity-log', () => ({ logActivity: vi.fn() }))
vi.mock('@/lib/security/rate-limit', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/security/rate-limit')>()),
  enforceRateLimits: vi.fn(),
}))
vi.mock('@/lib/case-files/notify', () => ({
  firmNameOf: () => 'Test Firm',
  notifyReportSent: vi.fn(),
  notifyMessageSent: vi.fn(),
}))
vi.mock('@/lib/case-files/store', () => ({
  STORAGE_LIMIT_BYTES: 900 * 1024 * 1024,
  storedBytes: vi.fn(),
  createUpload: vi.fn(),
  getDocument: vi.fn(),
  storeChunk: vi.fn(),
  readChunk: vi.fn(),
  hasAllChunks: vi.fn(),
  markReady: vi.fn(),
  markDownloaded: vi.fn(),
  deleteDocument: vi.fn(),
  documentFileName: vi.fn(),
  listDocuments: vi.fn(),
  listMessages: vi.fn(),
  createMessage: vi.fn(),
  markRead: vi.fn(),
  caseStatusesFor: vi.fn(),
  reportDatesForAdmin: vi.fn(),
}))

import * as auth from '@/lib/api-auth'
import * as data from '@/lib/data'
import * as activity from '@/lib/activity-log'
import * as notify from '@/lib/case-files/notify'
import * as store from '@/lib/case-files/store'
import { CHUNK_BYTES, MAX_FILE_BYTES } from '@/lib/case-documents'
import * as caseFile from '@/app/api/professionals/referrals/[id]/case-file/route'
import * as read from '@/app/api/professionals/referrals/[id]/case-file/read/route'
import * as messages from '@/app/api/professionals/referrals/[id]/messages/route'
import * as documents from '@/app/api/professionals/referrals/[id]/documents/route'
import * as document from '@/app/api/professionals/referrals/[id]/documents/[docId]/route'
import * as chunk from '@/app/api/professionals/referrals/[id]/documents/[docId]/chunks/[index]/route'
import * as caseStatus from '@/app/api/professionals/referrals/case-status/route'
import * as adminReports from '@/app/api/admin/referrals/reports/route'

const db = vi.mocked(store)
const params = <T extends object>(extra?: T) => ({ params: Promise.resolve({ id: 'ref-1', docId: 'doc-1', index: '0', ...extra }) })
const request = (method = 'GET', body?: unknown) =>
  new NextRequest('http://localhost/api/test', {
    method,
    ...(body === undefined ? {} : { body: body instanceof Uint8Array ? Buffer.from(body) : JSON.stringify(body), headers: { 'content-type': 'application/json' } }),
  })

type Role = 'clinic' | 'lawyer' | 'admin' | 'referrer' | 'partner' | 'directory'
function signIn(role: Role | null, org: { clinicId?: string; lawyerId?: string } = {}) {
  const ids = role === 'clinic' ? { clinicId: 'c-001', ...org } : role === 'lawyer' ? { lawyerId: 'l-001', ...org } : org
  const session = role && buildSession({ role, id: `u-${role}`, ...ids })
  vi.mocked(auth.requireAuth).mockImplementation(buildRequireAuth(session) as never)
  vi.mocked(auth.requireAdmin).mockImplementation(buildRequireAdmin(session) as never)
  vi.mocked(data.lookupUserForSession).mockResolvedValue({ status: 'found', user: { id: `u-${role}`, role, name: 'Someone', ...ids } } as never)
}

const doc = (over = {}) => ({
  id: 'doc-1', referral_id: 'ref-1', doc_type: 'mri_report', status: 'uploading', file_name_enc: '', content_type: 'application/pdf',
  size_bytes: 20, chunk_count: 1, key_version: 1, sent_at: null, first_downloaded_at: null, ...over,
}) as never

const announce = { docType: 'mri_report', fileName: 'mri.pdf', sizeBytes: 20 }
const PDF = Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(11, 7)])

const CASE_ROUTES: Array<[string, () => Promise<Response>]> = [
  ['read the case', () => caseFile.GET(request(), params())],
  ['mark it read', () => read.POST(request('POST', { loadedAt: new Date().toISOString() }), params())],
  ['write a message', () => messages.POST(request('POST', { body: 'hi' }), params())],
  ['announce a report', () => documents.POST(request('POST', announce), params())],
  ['send a part', () => chunk.PUT(request('PUT', PDF), params())],
  ['publish a report', () => document.POST(request('POST'), params())],
  ['download a report', () => document.GET(request(), params())],
  ['remove a report', () => document.DELETE(request('DELETE'), params())],
]

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  process.env.CASE_FILES_KEY = crypto.randomBytes(32).toString('base64')
  vi.mocked(data.getReferralById).mockResolvedValue(fakeReferral({ id: 'ref-1' }))
  vi.mocked(data.getLawyerUsersByEntityId).mockResolvedValue([{ id: 'u-lawyer' }] as never)
  db.storedBytes.mockResolvedValue(0)
  db.getDocument.mockResolvedValue(doc())
  db.listDocuments.mockResolvedValue([])
  db.listMessages.mockResolvedValue([])
  db.hasAllChunks.mockResolvedValue(true)
  db.markReady.mockResolvedValue(true)
  db.documentFileName.mockReturnValue('Informe "MRI" José.pdf')
})

const touched = () => Object.values(db).filter((f) => vi.isMockFunction(f) && f.mock.calls.length > 0).length

describe('who may touch a case file', () => {
  describe.each(CASE_ROUTES)('%s', (_name, call) => {
    it.each(['admin', 'referrer', 'partner', 'directory'] as const)('is refused to a %s', async (role) => {
      signIn(role)
      expect((await call()).status).toBe(403)
      expect(touched()).toBe(0)
    })

    it('is refused without a session', async () => {
      signIn(null)
      expect((await call()).status).toBe(401)
      expect(touched()).toBe(0)
    })

    it('looks like a missing referral to another clinic or firm', async () => {
      signIn('clinic', { clinicId: 'c-other' })
      expect((await call()).status).toBe(404)
      signIn('lawyer', { lawyerId: 'l-other' })
      expect((await call()).status).toBe(404)
      expect(touched()).toBe(0)
    })

    it('trusts the database over the session for the role', async () => {
      signIn('lawyer')
      vi.mocked(data.lookupUserForSession).mockResolvedValue({ status: 'found', user: { id: 'x', role: 'admin', lawyerId: 'l-001' } } as never)
      expect((await call()).status).toBe(403)
      vi.mocked(data.lookupUserForSession).mockResolvedValue({ status: 'missing' } as never)
      expect((await call()).status).toBe(401)
      expect(touched()).toBe(0)
    })
  })

  it('does not exist for a clinic-to-clinic referral', async () => {
    signIn('clinic')
    vi.mocked(data.getReferralById).mockResolvedValue(fakeReferral({ referralKind: 'medical_specialist', lawyerId: undefined }))
    expect((await caseFile.GET(request(), params())).status).toBe(404)
  })

  it('lets only the attorney download, and only the clinic send or remove', async () => {
    db.getDocument.mockResolvedValue(doc({ status: 'ready' }))
    signIn('clinic')
    expect((await document.GET(request(), params())).status).toBe(403)
    expect(db.readChunk).not.toHaveBeenCalled()
    signIn('lawyer')
    expect((await documents.POST(request('POST', announce), params())).status).toBe(403)
    expect((await chunk.PUT(request('PUT', PDF), params())).status).toBe(403)
    expect((await document.POST(request('POST'), params())).status).toBe(403)
    expect((await document.DELETE(request('DELETE'), params())).status).toBe(403)
    expect(db.deleteDocument).not.toHaveBeenCalled()
  })
})

describe('sending a report', () => {
  beforeEach(() => signIn('clinic'))

  it('announces the file and returns its id', async () => {
    const res = await documents.POST(request('POST', { ...announce, fileName: '..\\folder/mri.pdf' }), params())
    expect(res.status).toBe(201)
    expect((await res.json()).documentId).toMatch(/^doc-/)
    expect(db.createUpload.mock.calls[0][0]).toMatchObject({ referralId: 'ref-1', docType: 'mri_report', fileName: 'mri.pdf', contentType: 'application/pdf', chunkCount: 1 })
  })

  it.each([
    ['another type of report', { docType: 'invoice' }, 400],
    ['a program', { fileName: 'mri.exe' }, 400],
    ['an empty file', { sizeBytes: 0 }, 400],
    ['a size that is not a number', { sizeBytes: '20' }, 400],
    ['a file over the limit', { sizeBytes: MAX_FILE_BYTES + 1 }, 413],
  ])('refuses %s', async (_name, over, status) => {
    expect((await documents.POST(request('POST', { ...announce, ...over }), params())).status).toBe(status)
    expect(db.createUpload).not.toHaveBeenCalled()
  })

  it('stops before the storage plan is full', async () => {
    db.storedBytes.mockResolvedValue(store.STORAGE_LIMIT_BYTES)
    expect((await documents.POST(request('POST', announce), params())).status).toBe(507)
    expect(db.createUpload).not.toHaveBeenCalled()
  })

  it('is unavailable, not broken, without a key', async () => {
    delete process.env.CASE_FILES_KEY
    expect((await documents.POST(request('POST', announce), params())).status).toBe(503)
    expect((await caseStatus.GET()).status).toBe(503)
  })

  it('stores a part that is exactly the expected size', async () => {
    expect((await chunk.PUT(request('PUT', PDF), params())).status).toBe(200)
    expect(db.storeChunk).toHaveBeenCalledOnce()
    expect((await chunk.PUT(request('PUT', PDF.subarray(1)), params())).status).toBe(400)
    expect((await chunk.PUT(request('PUT', PDF), params({ index: '1' }))).status).toBe(400)
    expect((await chunk.PUT(request('PUT', PDF), params({ index: '-1' }))).status).toBe(400)
    expect(db.storeChunk).toHaveBeenCalledOnce()
  })

  it('drops a file whose content is not what its name says', async () => {
    const res = await chunk.PUT(request('PUT', Buffer.alloc(20, 'MZ')), params())
    expect(res.status).toBe(415)
    expect(db.deleteDocument).toHaveBeenCalledOnce()
    expect(db.storeChunk).not.toHaveBeenCalled()
  })

  it('will not replace a part of a report already sent', async () => {
    db.getDocument.mockResolvedValue(doc({ status: 'ready' }))
    expect((await chunk.PUT(request('PUT', PDF), params())).status).toBe(404)
  })

  it('publishes once, notifies once, and logs only the type of report', async () => {
    expect((await document.POST(request('POST'), params())).status).toBe(200)
    db.markReady.mockResolvedValue(false)
    expect((await document.POST(request('POST'), params())).status).toBe(200)
    await flushWaitUntil()
    expect(notify.notifyReportSent).toHaveBeenCalledOnce()
    expect(vi.mocked(activity.logActivity).mock.calls).toHaveLength(1)
    expect(vi.mocked(activity.logActivity).mock.calls[0][0]).toMatchObject({ action: 'case_report_sent', details: { report: 'MRI Report' } })
    expect(JSON.stringify(vi.mocked(activity.logActivity).mock.calls)).not.toMatch(/John Doe|José/)
  })

  it('does not publish or announce an incomplete file', async () => {
    db.hasAllChunks.mockResolvedValue(false)
    expect((await document.POST(request('POST'), params())).status).toBe(409)
    expect(db.markReady).not.toHaveBeenCalled()
    expect(notify.notifyReportSent).not.toHaveBeenCalled()
  })

  it('logs a removal only if the attorney could have seen the report', async () => {
    await document.DELETE(request('DELETE'), params())
    expect(activity.logActivity).not.toHaveBeenCalled()
    db.getDocument.mockResolvedValue(doc({ status: 'ready' }))
    await document.DELETE(request('DELETE'), params())
    expect(vi.mocked(activity.logActivity).mock.calls[0][0]).toMatchObject({ action: 'case_report_removed' })
  })
})

describe('downloading a report', () => {
  beforeEach(() => signIn('lawyer'))

  it('joins the parts, forbids caching and marks it downloaded', async () => {
    db.getDocument.mockResolvedValue(doc({ status: 'ready', chunk_count: 2, size_bytes: CHUNK_BYTES + 3 }))
    db.readChunk.mockImplementation(async (_d, i) => (i === 0 ? Buffer.alloc(CHUNK_BYTES, 1) : Buffer.from('end')))
    const res = await document.GET(request(), params())
    const body = Buffer.from(await res.arrayBuffer())
    expect(body.length).toBe(CHUNK_BYTES + 3)
    expect(body.subarray(-3).toString()).toBe('end')
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(res.headers.get('content-disposition')).toBe(
      `attachment; filename="Informe _MRI_ Jose.pdf"; filename*=UTF-8''Informe%20%22MRI%22%20Jos%C3%A9.pdf`
    )
    expect(db.markDownloaded).toHaveBeenCalledWith('doc-1')
  })

  it('marks it downloaded before the last bytes leave: the server may stop right after them', async () => {
    const events: string[] = []
    db.markDownloaded.mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20))
      events.push('marked')
    })
    db.getDocument.mockResolvedValue(doc({ status: 'ready' }))
    db.readChunk.mockResolvedValue(Buffer.alloc(20))
    const reader = (await document.GET(request(), params())).body!.getReader()
    for (let got = 0; got < 20; ) got += (await reader.read()).value!.length
    events.push('last bytes received')
    expect(events).toEqual(['marked', 'last bytes received'])
  })

  it('answers an error, not an empty file, when the bytes are damaged', async () => {
    db.getDocument.mockResolvedValue(doc({ status: 'ready' }))
    db.readChunk.mockRejectedValue(new Error('unable to authenticate data'))
    const res = await document.GET(request(), params())
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: 'Something went wrong. Please try again.' })
    expect(db.markDownloaded).not.toHaveBeenCalled()
  })

  it('hides a report that is still uploading', async () => {
    expect((await document.GET(request(), params())).status).toBe(404)
  })
})

describe('messages and the read mark', () => {
  it('keeps what was written, and logs only who wrote to whom', async () => {
    signIn('lawyer')
    db.createMessage.mockImplementation(async (m) => ({ id: m.id, senderSide: m.side, senderName: m.senderName, body: m.body, createdAt: 'now' }))
    const res = await messages.POST(request('POST', { body: '  BP < 120, HR > 60  ' }), params())
    expect(res.status).toBe(201)
    expect((await res.json()).body).toBe('BP < 120, HR > 60')
    expect(JSON.stringify(vi.mocked(activity.logActivity).mock.calls)).not.toContain('BP')
    expect(vi.mocked(activity.logActivity).mock.calls[0][0]).toMatchObject({ userName: 'Test Firm', targetName: 'Test Clinic' })
  })

  it.each([['', 400], ['   ', 400], ['x'.repeat(2001), 400]])('refuses an empty or endless message', async (body, status) => {
    signIn('clinic')
    expect((await messages.POST(request('POST', { body }), params())).status).toBe(status)
    expect(db.createMessage).not.toHaveBeenCalled()
  })

  it('marks the case as seen up to what was loaded, never into the future', async () => {
    signIn('clinic')
    await read.POST(request('POST', { loadedAt: '2026-01-02T03:04:05.000Z' }), params())
    expect(db.markRead).toHaveBeenLastCalledWith('ref-1', 'clinic', new Date('2026-01-02T03:04:05.000Z'))
    await read.POST(request('POST', { loadedAt: '2999-01-01T00:00:00.000Z' }), params())
    expect(db.markRead.mock.calls[1][2].getTime()).toBeLessThanOrEqual(Date.now())
    expect((await read.POST(request('POST', {}), params())).status).toBe(400)
  })

  it('asks for the statuses of the caller’s own organisation', async () => {
    signIn('lawyer', { lawyerId: 'l-777' })
    db.caseStatusesFor.mockResolvedValue({})
    expect((await caseStatus.GET()).status).toBe(200)
    expect(db.caseStatusesFor).toHaveBeenCalledWith('lawyer', 'l-777')
    signIn('admin')
    expect((await caseStatus.GET()).status).toBe(403)
  })
})

describe('GET /api/admin/referrals/reports', () => {
  it('gives an admin the dates and nothing else', async () => {
    signIn('admin')
    db.reportDatesForAdmin.mockResolvedValue({ 'ref-1': { initial_report: '2026-12-28', mri_report: null, final_report: null } })
    const res = await adminReports.GET()
    expect(await res.json()).toEqual({ 'ref-1': { initial_report: '2026-12-28', mri_report: null, final_report: null } })
  })

  it('is closed to everyone else', async () => {
    signIn('clinic')
    expect((await adminReports.GET()).status).toBe(401)
    expect(db.reportDatesForAdmin).not.toHaveBeenCalled()
  })
})
