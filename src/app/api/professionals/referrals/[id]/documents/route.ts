import { NextRequest, NextResponse } from 'next/server'
import { v4 as uuidv4 } from 'uuid'
import { requireCaseAccess } from '@/lib/case-files/access'
import { caseFilesConfigured } from '@/lib/case-files/crypto'
import { caseRoute } from '@/lib/case-files/http'
import { STORAGE_LIMIT_BYTES, createUpload, storedBytes } from '@/lib/case-files/store'
import {
  ALLOWED_FILES_TEXT,
  MAX_FILE_BYTES,
  MAX_FILE_NAME,
  chunkCountFor,
  contentTypeFor,
  fileExtension,
  isCaseDocumentType,
} from '@/lib/case-documents'
import { readJsonBody, str } from '@/lib/security/http'
import { RATE_LIMITS, enforceRateLimits } from '@/lib/security/rate-limit'

/** No folders, no control characters, and short enough for any file system. */
function cleanFileName(raw: string): string {
  // eslint-disable-next-line no-control-regex
  const name = raw.replace(/[\u0000-\u001f\u007f]/g, '').split(/[\\/]/).pop()?.trim() ?? ''
  if (name.length <= MAX_FILE_NAME) return name
  const ext = fileExtension(name)
  return `${name.slice(0, MAX_FILE_NAME - ext.length - 1)}.${ext}`
}

/**
 * Step 1 of 3 of sending a report: announce the file.
 *
 *   POST documents                       → { documentId }
 *   PUT  documents/{id}/chunks/{index}   one per part, see CHUNK_BYTES
 *   POST documents/{id}                  publish and notify
 *
 * Nothing is visible to the attorney, and nobody is notified, until step 3.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return caseRoute(async () => {
    const { id } = await params
    const access = await requireCaseAccess(id)
    if (!access.ok) return access.response
    if (access.side !== 'clinic') {
      return NextResponse.json({ error: 'Only the clinic can send reports.' }, { status: 403 })
    }
    if (!caseFilesConfigured()) {
      return NextResponse.json({ error: 'Sharing reports is not available yet.' }, { status: 503 })
    }

    const parsed = await readJsonBody(request)
    if (!parsed.ok) return parsed.response
    const { docType, sizeBytes } = parsed.body
    const fileName = cleanFileName(str(parsed.body.fileName))
    const contentType = contentTypeFor(fileName)

    if (!isCaseDocumentType(docType)) {
      return NextResponse.json({ error: 'Choose which report this is.' }, { status: 400 })
    }
    if (!contentType) {
      return NextResponse.json({ error: `That file type is not accepted. Use ${ALLOWED_FILES_TEXT}.` }, { status: 400 })
    }
    if (typeof sizeBytes !== 'number' || !Number.isSafeInteger(sizeBytes) || sizeBytes <= 0) {
      return NextResponse.json({ error: 'That file is empty.' }, { status: 400 })
    }
    if (sizeBytes > MAX_FILE_BYTES) {
      return NextResponse.json({ error: `That file is too large. Use ${ALLOWED_FILES_TEXT}.` }, { status: 413 })
    }

    const limited = await enforceRateLimits([[RATE_LIMITS.caseUploadPerUser, access.user.id]])
    if (limited) return limited

    if ((await storedBytes()) + sizeBytes > STORAGE_LIMIT_BYTES) {
      console.error('case files: storage limit reached, upload refused')
      return NextResponse.json(
        { error: 'Report storage is full. Please contact Xpert Connect.' },
        { status: 507 }
      )
    }

    const documentId = `doc-${uuidv4()}`
    await createUpload({
      id: documentId,
      referralId: id,
      docType,
      fileName,
      contentType,
      sizeBytes,
      chunkCount: chunkCountFor(sizeBytes),
      userId: access.user.id,
    })
    return NextResponse.json({ documentId }, { status: 201 })
  })
}
