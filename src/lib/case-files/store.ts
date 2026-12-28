import 'server-only'
import { supabaseAdmin } from '@/lib/supabase'
import { readAll } from '@/lib/data'
import {
  chunkLength,
  emptyReportDates,
  type CaseDocument,
  type CaseDocumentType,
  type CaseMessage,
  type CaseReportDates,
  type CaseSide,
  type CaseStatus,
} from '@/lib/case-documents'
import { CURRENT_KEY_VERSION, SEAL_OVERHEAD, open, openText, seal, sealText } from './crypto'

const BUCKET = 'case-files'
const DOCUMENT_COLUMNS =
  'id, referral_id, doc_type, status, file_name_enc, content_type, size_bytes, chunk_count, key_version, sent_at, first_downloaded_at'

/**
 * The Supabase Free plan gives 1 GB of file storage for the whole project.
 * New uploads stop short of it, so the project is never the one that finds
 * the ceiling; the internal notice starts mentioning it at the warning mark.
 */
export const STORAGE_LIMIT_BYTES = 900 * 1024 * 1024
export const STORAGE_WARN_BYTES = 700 * 1024 * 1024

export interface StoredDocument {
  id: string
  referral_id: string
  doc_type: CaseDocumentType
  status: 'uploading' | 'ready'
  file_name_enc: string
  content_type: string
  size_bytes: number
  chunk_count: number
  key_version: number
  sent_at: string | null
  first_downloaded_at: string | null
}

/** Code and message only: `details` can repeat the failing row. */
function fail(what: string, error: { code?: string; message?: string } | null): never {
  console.error(`case files: ${what} failed:`, error?.code, error?.message)
  throw new Error(`case files: ${what} failed`)
}

const objectPath = (documentId: string, index: number) => `${documentId}/${index}`
const documentContext = (documentId: string) => `document:${documentId}`
const messageContext = (messageId: string) => `message:${messageId}`
const nameAad = (doc: { id: string; referral_id: string }) => `${doc.referral_id}/${doc.id}/name`
const chunkAad = (doc: { id: string; referral_id: string; chunk_count: number }, index: number) =>
  `${doc.referral_id}/${doc.id}/${index}/${doc.chunk_count}`

// ── Documents ───────────────────────────────────────────────────────────

export async function storedBytes(): Promise<number> {
  const { data, error } = await supabaseAdmin.rpc('case_documents_bytes')
  if (error) fail('storedBytes', error)
  return Number(data ?? 0)
}

export async function createUpload(input: {
  id: string
  referralId: string
  docType: CaseDocumentType
  fileName: string
  contentType: string
  sizeBytes: number
  chunkCount: number
  userId: string
}): Promise<void> {
  const { error } = await supabaseAdmin.from('case_documents').insert({
    id: input.id,
    referral_id: input.referralId,
    doc_type: input.docType,
    status: 'uploading',
    file_name_enc: sealText(
      input.fileName,
      documentContext(input.id),
      nameAad({ id: input.id, referral_id: input.referralId })
    ),
    content_type: input.contentType,
    size_bytes: input.sizeBytes,
    chunk_count: input.chunkCount,
    key_version: CURRENT_KEY_VERSION,
    uploaded_by_user_id: input.userId,
  })
  if (error) fail('createUpload', error)
}

/** The document, only if it hangs from this referral. */
export async function getDocument(referralId: string, documentId: string): Promise<StoredDocument | null> {
  const { data, error } = await supabaseAdmin
    .from('case_documents')
    .select(DOCUMENT_COLUMNS)
    .eq('id', documentId)
    .eq('referral_id', referralId)
    .maybeSingle()
  if (error) fail('getDocument', error)
  return (data as StoredDocument | null) ?? null
}

export async function storeChunk(doc: StoredDocument, index: number, plain: Uint8Array): Promise<void> {
  const sealed = seal(plain, documentContext(doc.id), chunkAad(doc, index), doc.key_version)
  const { error } = await supabaseAdmin.storage
    .from(BUCKET)
    // upsert, so a part whose response got lost can simply be sent again.
    .upload(objectPath(doc.id, index), sealed, { contentType: 'application/octet-stream', upsert: true })
  if (error) fail('storeChunk', error)
}

export async function readChunk(doc: StoredDocument, index: number): Promise<Buffer> {
  const { data, error } = await supabaseAdmin.storage.from(BUCKET).download(objectPath(doc.id, index))
  if (error || !data) fail('readChunk', error)
  const sealed = new Uint8Array(await data.arrayBuffer())
  return open(sealed, documentContext(doc.id), chunkAad(doc, index), doc.key_version)
}

/** Did every part arrive, at exactly the size it should have? */
export async function hasAllChunks(doc: StoredDocument): Promise<boolean> {
  const { data, error } = await supabaseAdmin.storage
    .from(BUCKET)
    .list(doc.id, { limit: doc.chunk_count + 1 })
  if (error) fail('hasAllChunks', error)
  const sizes = new Map((data ?? []).map((o) => [o.name, Number(o.metadata?.size)]))
  for (let i = 0; i < doc.chunk_count; i++) {
    if (sizes.get(String(i)) !== chunkLength(doc.size_bytes, i) + SEAL_OVERHEAD) return false
  }
  return true
}

/**
 * Publishes a finished upload. `false` when it was already published, so a
 * retried request does not notify everyone a second time.
 */
export async function markReady(documentId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('case_documents')
    .update({ status: 'ready', sent_at: new Date().toISOString() })
    .eq('id', documentId)
    .eq('status', 'uploading')
    .select('id')
  if (error) fail('markReady', error)
  return (data ?? []).length > 0
}

export async function markDownloaded(documentId: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from('case_documents')
    .update({ first_downloaded_at: new Date().toISOString() })
    .eq('id', documentId)
    .is('first_downloaded_at', null)
  // The attorney still gets the file; only the "Downloaded" mark is missing.
  if (error) console.error('case files: markDownloaded failed:', error.code, error.message)
}

/** Files first, row second: a failure leaves a row to retry, never orphan bytes. */
async function removeObjects(docs: ReadonlyArray<{ id: string; chunk_count: number }>): Promise<void> {
  const paths = docs.flatMap((d) => Array.from({ length: d.chunk_count }, (_, i) => objectPath(d.id, i)))
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await supabaseAdmin.storage.from(BUCKET).remove(paths.slice(i, i + 100))
    if (error) fail('removeObjects', error)
  }
}

export async function deleteDocument(doc: { id: string; chunk_count: number }): Promise<void> {
  await removeObjects([doc])
  const { error } = await supabaseAdmin.from('case_documents').delete().eq('id', doc.id)
  if (error) fail('deleteDocument', error)
}

/**
 * Removes the stored files of a referral that is about to be deleted. The rows
 * go with the referral (ON DELETE CASCADE); the bucket knows nothing of that.
 */
export async function deleteReferralFiles(referralId: string): Promise<void> {
  const { data, error } = await supabaseAdmin
    .from('case_documents')
    .select('id, chunk_count')
    .eq('referral_id', referralId)
  // Before the migration there is no table, so there are no files either.
  if (error && isMissingTable(error)) return
  if (error) fail('deleteReferralFiles', error)
  await removeObjects(data ?? [])
}

function isMissingTable(error: { code?: string }): boolean {
  return error.code === 'PGRST205' || error.code === '42P01'
}

/**
 * Deletes uploads that never finished (tab closed, connection lost). Rides the
 * daily keep-alive cron. Never throws, and answers null when it could not run.
 */
export async function sweepAbandonedUploads(): Promise<number | null> {
  try {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    const { data, error } = await supabaseAdmin
      .from('case_documents')
      .select('id, chunk_count')
      .eq('status', 'uploading')
      .lt('created_at', cutoff)
      .limit(200)
    if (error || !data) return null
    for (const doc of data) await deleteDocument(doc)
    return data.length
  } catch {
    return null
  }
}

// ── One case ────────────────────────────────────────────────────────────

export async function listDocuments(referralId: string): Promise<CaseDocument[]> {
  const { data, error } = await supabaseAdmin
    .from('case_documents')
    .select(DOCUMENT_COLUMNS)
    .eq('referral_id', referralId)
    .eq('status', 'ready')
    .order('sent_at', { ascending: true })
  if (error) fail('listDocuments', error)
  return ((data ?? []) as StoredDocument[]).map((doc) => ({
    id: doc.id,
    docType: doc.doc_type,
    fileName: documentFileName(doc),
    sizeBytes: doc.size_bytes,
    sentAt: doc.sent_at ?? '',
    firstDownloadedAt: doc.first_downloaded_at,
  }))
}

export function documentFileName(doc: StoredDocument): string {
  return openText(doc.file_name_enc, documentContext(doc.id), nameAad(doc), doc.key_version)
}

export async function listMessages(referralId: string): Promise<CaseMessage[]> {
  const { rows, error } = await readAll((from, to) =>
    supabaseAdmin
      .from('case_messages')
      .select('id, sender_side, sender_name, body_enc, key_version, created_at')
      .eq('referral_id', referralId)
      .order('created_at', { ascending: true })
      .order('id')
      .range(from, to)
  )
  if (error) fail('listMessages', { message: error })
  return rows.map((m) => ({
    id: m.id as string,
    senderSide: m.sender_side as CaseSide,
    senderName: m.sender_name as string,
    body: openText(m.body_enc, messageContext(m.id), `${referralId}/${m.sender_side}`, m.key_version),
    createdAt: m.created_at as string,
  }))
}

export async function createMessage(input: {
  id: string
  referralId: string
  side: CaseSide
  userId: string
  senderName: string
  body: string
}): Promise<CaseMessage> {
  const createdAt = new Date().toISOString()
  const { error } = await supabaseAdmin.from('case_messages').insert({
    id: input.id,
    referral_id: input.referralId,
    sender_side: input.side,
    sender_user_id: input.userId,
    sender_name: input.senderName,
    body_enc: sealText(input.body, messageContext(input.id), `${input.referralId}/${input.side}`),
    key_version: CURRENT_KEY_VERSION,
    created_at: createdAt,
  })
  if (error) fail('createMessage', error)
  return {
    id: input.id,
    senderSide: input.side,
    senderName: input.senderName,
    body: input.body,
    createdAt,
  }
}

/**
 * Is there already an unread message from this side, sent in the last
 * `minutes` and not counting `exceptId`? Then the other side has had its
 * email. Once they open the case the next message notifies again.
 */
export async function alreadyNotified(
  referralId: string,
  side: CaseSide,
  exceptId: string,
  minutes: number
): Promise<boolean> {
  const quietSince = Date.now() - minutes * 60_000
  const read = await supabaseAdmin
    .from('case_reads')
    .select('read_at')
    .eq('referral_id', referralId)
    .eq('side', side === 'clinic' ? 'lawyer' : 'clinic')
    .maybeSingle()
  // Unknown means notify: a repeated email beats a missed one.
  if (read.error) return false
  const since = Math.max(quietSince, read.data ? Date.parse(read.data.read_at) : 0)

  const { data, error } = await supabaseAdmin
    .from('case_messages')
    .select('id')
    .eq('referral_id', referralId)
    .eq('sender_side', side)
    .neq('id', exceptId)
    .gt('created_at', new Date(since).toISOString())
    .limit(1)
  if (error) return false
  return (data ?? []).length > 0
}

export async function markRead(referralId: string, side: CaseSide, seenUpTo: Date): Promise<void> {
  const { error } = await supabaseAdmin
    .from('case_reads')
    .upsert({ referral_id: referralId, side, read_at: seenUpTo.toISOString() })
  if (error) fail('markRead', error)
}

// ── Lists ───────────────────────────────────────────────────────────────

/**
 * Which reports each of an organisation's referrals has, and whether the other
 * side did anything since this one last looked.
 */
export async function caseStatusesFor(side: CaseSide, orgId: string): Promise<Record<string, CaseStatus>> {
  const owner = side === 'clinic' ? 'referrals.clinic_id' : 'referrals.lawyer_id'
  const otherSide: CaseSide = side === 'clinic' ? 'lawyer' : 'clinic'

  const [documents, messages, reads] = await Promise.all([
    readAll((from, to) =>
      supabaseAdmin
        .from('case_documents')
        .select('id, referral_id, doc_type, sent_at, referrals!inner(id)')
        .eq('status', 'ready')
        .eq(owner, orgId)
        .order('id')
        .range(from, to)
    ),
    readAll((from, to) =>
      supabaseAdmin
        .from('case_messages')
        .select('id, referral_id, created_at, referrals!inner(id)')
        .eq('sender_side', otherSide)
        .eq(owner, orgId)
        .order('id')
        .range(from, to)
    ),
    readAll((from, to) =>
      supabaseAdmin
        .from('case_reads')
        .select('referral_id, read_at, referrals!inner(id)')
        .eq('side', side)
        .eq(owner, orgId)
        .order('referral_id')
        .range(from, to)
    ),
  ])
  const failed = documents.error || messages.error || reads.error
  if (failed) fail('caseStatusesFor', { message: failed })

  const readAt = new Map(reads.rows.map((r) => [r.referral_id as string, Date.parse(r.read_at)]))
  const isNew = (referralId: string, at: string) => Date.parse(at) > (readAt.get(referralId) ?? 0)

  const result: Record<string, CaseStatus> = {}
  const entry = (id: string) => (result[id] ??= { reports: emptyReportDates(), unread: false })

  for (const d of documents.rows) {
    const status = entry(d.referral_id)
    keepLatest(status.reports, d.doc_type, d.sent_at)
    // The clinic sent the reports itself; they are only news to the attorney.
    if (side === 'lawyer' && isNew(d.referral_id, d.sent_at)) status.unread = true
  }
  for (const m of messages.rows) {
    if (isNew(m.referral_id, m.created_at)) entry(m.referral_id).unread = true
  }
  return result
}

/**
 * For the admin panel: referral id → when each report type was sent.
 *
 * Selects nothing else on purpose. No document id, file name, size, download
 * mark or message ever reaches an admin response, so there is nothing for the
 * panel to link to or leak.
 */
export async function reportDatesForAdmin(): Promise<Record<string, CaseReportDates>> {
  const { rows, error } = await readAll((from, to) =>
    supabaseAdmin
      .from('case_documents')
      .select('referral_id, doc_type, sent_at')
      .eq('status', 'ready')
      .order('id')
      .range(from, to)
  )
  if (error) fail('reportDatesForAdmin', { message: error })
  const result: Record<string, CaseReportDates> = {}
  for (const row of rows) {
    keepLatest((result[row.referral_id] ??= emptyReportDates()), row.doc_type, row.sent_at)
  }
  return result
}

function keepLatest(dates: CaseReportDates, type: CaseDocumentType, sentAt: string): void {
  const current = dates[type]
  if (!current || Date.parse(sentAt) > Date.parse(current)) dates[type] = sentAt
}
