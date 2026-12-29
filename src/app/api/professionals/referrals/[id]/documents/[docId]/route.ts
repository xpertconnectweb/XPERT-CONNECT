import { NextRequest, NextResponse } from 'next/server'
import { waitUntil } from '@vercel/functions'
import { logActivity } from '@/lib/activity-log'
import { requireCaseAccess, type CaseAccess } from '@/lib/case-files/access'
import { PRIVATE_HEADERS, caseRoute } from '@/lib/case-files/http'
import { firmNameOf, notifyReportSent } from '@/lib/case-files/notify'
import {
  deleteDocument,
  documentFileName,
  getDocument,
  hasAllChunks,
  markDownloaded,
  markReady,
  readChunk,
} from '@/lib/case-files/store'
import { caseDocumentLabel, type CaseDocumentType } from '@/lib/case-documents'
import type { ActivityAction } from '@/types/admin'

export const dynamic = 'force-dynamic'
/** 25 MB over a slow connection takes minutes, and the function lives as long as the download. */
export const maxDuration = 300

type Params = { params: Promise<{ id: string; docId: string }> }

function logReport(access: Extract<CaseAccess, { ok: true }>, action: ActivityAction, docType: CaseDocumentType) {
  return logActivity({
    userId: access.user.id,
    userName: access.referral.clinicName,
    action,
    targetType: 'referral',
    targetId: access.referral.id,
    targetName: firmNameOf(access.referral),
    // The type of report is all Xpert Connect is told. Not the file name.
    details: { report: caseDocumentLabel(docType) },
  })
}

/** `filename*` carries the real name; `filename` is the fallback in plain ASCII. */
function attachment(fileName: string): string {
  const plain = fileName.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const ascii = plain.replace(/[^\x20-\x7e]|["\\]/g, '_')
  const encoded = encodeURIComponent(fileName).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`
}

/**
 * Download. ONLY the attorney's side.
 *
 * Not the clinic, which already has the original: clinic passwords are handed
 * out by Xpert Connect, so letting that side open reports would let Xpert
 * Connect open them too.
 */
export async function GET(_request: NextRequest, { params }: Params) {
  return caseRoute(async () => {
    const { id, docId } = await params
    const access = await requireCaseAccess(id)
    if (!access.ok) return access.response
    if (access.side !== 'lawyer') {
      return NextResponse.json({ error: 'Only the attorney can download reports.' }, { status: 403 })
    }
    const doc = await getDocument(id, docId)
    if (!doc || doc.status !== 'ready') {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 })
    }

    // Read before answering, so a missing or damaged file is an error page and
    // not a download that dies at zero bytes.
    const first = await readChunk(doc, 0)
    let index = 0
    const stream = new ReadableStream<Uint8Array>({
      async pull(controller) {
        try {
          const part = new Uint8Array(index === 0 ? first : await readChunk(doc, index))
          index += 1
          const last = index === doc.chunk_count
          // Before the last part, never after it: with Content-Length met, the
          // browser is done and Vercel stops the function on the spot.
          if (last) await markDownloaded(doc.id)
          controller.enqueue(part)
          if (last) controller.close()
        } catch (err) {
          controller.error(err)
        }
      },
    })

    return new Response(stream, {
      headers: {
        ...PRIVATE_HEADERS,
        'Content-Type': doc.content_type,
        // Lets the browser notice a download that was cut short.
        'Content-Length': String(doc.size_bytes),
        'Content-Disposition': attachment(documentFileName(doc)),
      },
    })
  })
}

/** Step 3 of 3 of an upload: check that it all arrived, publish it and notify. */
export async function POST(_request: NextRequest, { params }: Params) {
  return caseRoute(async () => {
    const { id, docId } = await params
    const access = await requireCaseAccess(id)
    if (!access.ok) return access.response
    if (access.side !== 'clinic') {
      return NextResponse.json({ error: 'Only the clinic can send reports.' }, { status: 403 })
    }
    const doc = await getDocument(id, docId)
    if (!doc) return NextResponse.json({ error: 'Upload not found' }, { status: 404 })
    if (doc.status === 'ready') return NextResponse.json({ ok: true })

    if (!(await hasAllChunks(doc))) {
      return NextResponse.json({ error: 'The file did not finish uploading. Please try again.' }, { status: 409 })
    }
    if (await markReady(doc.id)) {
      const sentAt = new Date().toISOString()
      await logReport(access, 'case_report_sent', doc.doc_type)
      waitUntil(notifyReportSent(access.referral, doc.doc_type, sentAt))
    }
    return NextResponse.json({ ok: true })
  })
}

/** The clinic takes back a report, usually because it picked the wrong file. */
export async function DELETE(_request: NextRequest, { params }: Params) {
  return caseRoute(async () => {
    const { id, docId } = await params
    const access = await requireCaseAccess(id)
    if (!access.ok) return access.response
    if (access.side !== 'clinic') {
      return NextResponse.json({ error: 'Only the clinic can remove reports.' }, { status: 403 })
    }
    const doc = await getDocument(id, docId)
    if (!doc) return NextResponse.json({ error: 'Report not found' }, { status: 404 })

    await deleteDocument(doc)
    if (doc.status === 'ready') await logReport(access, 'case_report_removed', doc.doc_type)
    return NextResponse.json({ ok: true })
  })
}
