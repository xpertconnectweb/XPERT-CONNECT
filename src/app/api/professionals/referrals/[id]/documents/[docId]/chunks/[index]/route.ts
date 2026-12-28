import { NextRequest, NextResponse } from 'next/server'
import { requireCaseAccess } from '@/lib/case-files/access'
import { matchesContentType } from '@/lib/case-files/file-signature'
import { caseRoute } from '@/lib/case-files/http'
import { deleteDocument, getDocument, storeChunk } from '@/lib/case-files/store'
import { ALLOWED_FILES_TEXT, CHUNK_BYTES, chunkLength } from '@/lib/case-documents'

/** 3 MiB at half a megabit per second is 50 seconds. */
export const maxDuration = 60

/** Step 2 of 3: one part of the file, encrypted here before it is stored. */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; docId: string; index: string }> }
) {
  return caseRoute(async () => {
    const { id, docId, index: rawIndex } = await params
    const access = await requireCaseAccess(id)
    if (!access.ok) return access.response
    if (access.side !== 'clinic') {
      return NextResponse.json({ error: 'Only the clinic can send reports.' }, { status: 403 })
    }

    const doc = await getDocument(id, docId)
    // A published report is closed: its parts cannot be replaced afterwards.
    if (!doc || doc.status !== 'uploading') {
      return NextResponse.json({ error: 'Upload not found' }, { status: 404 })
    }
    const index = /^\d{1,4}$/.test(rawIndex) ? Number(rawIndex) : -1
    if (index < 0 || index >= doc.chunk_count) {
      return NextResponse.json({ error: 'Invalid part' }, { status: 400 })
    }

    if (Number(request.headers.get('content-length') ?? 0) > CHUNK_BYTES) {
      return NextResponse.json({ error: 'Part too large' }, { status: 413 })
    }
    const bytes = new Uint8Array(await request.arrayBuffer())
    if (bytes.length !== chunkLength(doc.size_bytes, index)) {
      return NextResponse.json({ error: 'Incomplete part' }, { status: 400 })
    }

    if (index === 0 && !matchesContentType(bytes, doc.content_type)) {
      await deleteDocument(doc)
      return NextResponse.json(
        { error: `That file does not look like a valid document. Use ${ALLOWED_FILES_TEXT}.` },
        { status: 415 }
      )
    }

    await storeChunk(doc, index, bytes)
    return NextResponse.json({ ok: true })
  })
}
