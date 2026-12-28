import {
  ALLOWED_FILES_TEXT,
  CHUNK_BYTES,
  MAX_FILE_BYTES,
  chunkCountFor,
  contentTypeFor,
  type CaseDocumentType,
  type CaseFile,
  type CaseMessage,
} from '@/lib/case-documents'

const GENERIC_ERROR = 'Something went wrong. Please try again.'
const OFFLINE_ERROR = 'Could not reach the server. Check your connection and try again.'
const PART_ATTEMPTS = 3

export function caseUrl(referralId: string, path: string): string {
  return `/api/professionals/referrals/${encodeURIComponent(referralId)}/${path}`
}

async function errorOf(res: Response): Promise<string> {
  try {
    const body = await res.json()
    return typeof body.error === 'string' ? body.error : GENERIC_ERROR
  } catch {
    return GENERIC_ERROR
  }
}

/** fetch that throws an Error whose message can be shown as is. */
async function call(url: string, init?: RequestInit): Promise<Response> {
  let res: Response
  try {
    res = await fetch(url, init)
  } catch {
    throw new Error(OFFLINE_ERROR)
  }
  if (!res.ok) throw new Error(await errorOf(res))
  return res
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

export async function fetchCaseFile(referralId: string): Promise<CaseFile> {
  return (await call(caseUrl(referralId, 'case-file'))).json()
}

/** `loadedAt` is what the visitor has seen up to; anything later stays "New". */
export async function markCaseRead(referralId: string, loadedAt: string): Promise<void> {
  await call(caseUrl(referralId, 'case-file/read'), json('POST', { loadedAt }))
}

export async function sendMessage(referralId: string, body: string): Promise<CaseMessage> {
  return (await call(caseUrl(referralId, 'messages'), json('POST', { body }))).json()
}

export async function removeReport(referralId: string, documentId: string): Promise<void> {
  await call(caseUrl(referralId, `documents/${documentId}`), { method: 'DELETE' })
}

/** One part, tried again on a dropped connection or a server hiccup. */
async function sendPart(url: string, part: Blob): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: part,
    }).catch(() => null)
    if (res?.ok) return
    const retriable = !res || res.status >= 500
    if (!retriable || attempt === PART_ATTEMPTS) {
      throw new Error(res ? await errorOf(res) : OFFLINE_ERROR)
    }
    await new Promise((resolve) => setTimeout(resolve, attempt * 1000))
  }
}

/** Why this file cannot be sent, or null. The server checks all of it again. */
export function fileProblem(file: File): string | null {
  if (!contentTypeFor(file.name)) return `That file type is not accepted. Use ${ALLOWED_FILES_TEXT}.`
  if (file.size === 0) return 'That file is empty.'
  if (file.size > MAX_FILE_BYTES) return `That file is too large. Use ${ALLOWED_FILES_TEXT}.`
  return null
}

/** Sends a report in parts. The attorney sees nothing until the last step. */
export async function uploadReport(
  referralId: string,
  docType: CaseDocumentType,
  file: File,
  onProgress: (fraction: number) => void
): Promise<void> {
  const problem = fileProblem(file)
  if (problem) throw new Error(problem)

  const started = await call(
    caseUrl(referralId, 'documents'),
    json('POST', { docType, fileName: file.name, sizeBytes: file.size })
  )
  const { documentId } = (await started.json()) as { documentId: string }
  const base = caseUrl(referralId, `documents/${documentId}`)

  try {
    const parts = chunkCountFor(file.size)
    for (let i = 0; i < parts; i++) {
      await sendPart(`${base}/chunks/${i}`, file.slice(i * CHUNK_BYTES, (i + 1) * CHUNK_BYTES))
      onProgress((i + 1) / (parts + 1))
    }
    await call(base, { method: 'POST' })
    onProgress(1)
  } catch (err) {
    // Best effort: whatever stays behind is removed by the daily cron.
    fetch(base, { method: 'DELETE' }).catch(() => {})
    throw err
  }
}
