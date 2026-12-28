/**
 * The reports a clinic hands to the attorney on a referral: one place.
 *
 * Shared by the browser and the server, so nothing here may import a
 * server-only module. The encryption lives in `case-files/crypto.ts` and the
 * storage in `case-files/store.ts`.
 *
 * The three types are the client's list (2026-12-28) and a CHECK in
 * scripts/migrations/2027-03-case-files.sql repeats it: adding a fourth takes
 * a migration first.
 */
export const CASE_DOCUMENT_TYPES = ['initial_report', 'mri_report', 'final_report'] as const

export type CaseDocumentType = typeof CASE_DOCUMENT_TYPES[number]

export interface CaseDocumentMeta {
  readonly value: CaseDocumentType
  readonly label: string
  /** For the table chips, where "MRI Report" does not fit three across. */
  readonly shortLabel: string
}

export const CASE_DOCUMENT_LIST: readonly CaseDocumentMeta[] = [
  { value: 'initial_report', label: 'Initial Report', shortLabel: 'Initial' },
  { value: 'mri_report', label: 'MRI Report', shortLabel: 'MRI' },
  { value: 'final_report', label: 'Final Report', shortLabel: 'Final' },
]

export function isCaseDocumentType(value: unknown): value is CaseDocumentType {
  return typeof value === 'string' && (CASE_DOCUMENT_TYPES as readonly string[]).includes(value)
}

export function caseDocumentLabel(type: CaseDocumentType): string {
  return CASE_DOCUMENT_LIST.find((m) => m.value === type)?.label ?? type
}

/** Keep in step with case_documents_size_check in the migration. */
export const MAX_FILE_BYTES = 25 * 1024 * 1024

/**
 * Files travel in parts because Vercel refuses a request body over 4.5 MB.
 * Each part is encrypted and stored on its own, so a download can also be
 * decrypted and streamed part by part instead of held in memory whole.
 */
export const CHUNK_BYTES = 3 * 1024 * 1024

export function chunkCountFor(sizeBytes: number): number {
  return Math.ceil(sizeBytes / CHUNK_BYTES)
}

/** Exact plaintext length of part `index` of a file. */
export function chunkLength(sizeBytes: number, index: number): number {
  return Math.min(CHUNK_BYTES, sizeBytes - index * CHUNK_BYTES)
}

/**
 * What may be uploaded. The stored content type comes from this table, never
 * from the browser, so a file cannot be served back as something else.
 */
export const ALLOWED_FILE_TYPES: Readonly<Record<string, string>> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
}

export const FILE_INPUT_ACCEPT = Object.keys(ALLOWED_FILE_TYPES).map((ext) => `.${ext}`).join(',')
export const ALLOWED_FILES_TEXT = 'PDF, Word, JPG or PNG, up to 25 MB'

export function fileExtension(fileName: string): string {
  const match = /\.([A-Za-z0-9]+)$/.exec(fileName.trim())
  return match ? match[1].toLowerCase() : ''
}

export function contentTypeFor(fileName: string): string | null {
  const ext = fileExtension(fileName)
  return Object.hasOwn(ALLOWED_FILE_TYPES, ext) ? ALLOWED_FILE_TYPES[ext] : null
}

export const MAX_FILE_NAME = 150
export const MAX_MESSAGE_LENGTH = 2000

/** The two parties to a referral. Xpert Connect is deliberately not one. */
export type CaseSide = 'clinic' | 'lawyer'

/** One report as the two sides see it. */
export interface CaseDocument {
  id: string
  docType: CaseDocumentType
  fileName: string
  sizeBytes: number
  sentAt: string
  firstDownloadedAt: string | null
}

export interface CaseMessage {
  id: string
  senderSide: CaseSide
  senderName: string
  body: string
  createdAt: string
}

export interface CaseFile {
  side: CaseSide
  clinicName: string
  firmName: string
  patientName: string
  documents: CaseDocument[]
  messages: CaseMessage[]
  /** False when the firm has no portal login, so nobody there can download yet. */
  firmHasLogin: boolean
  /** Server time just before this was read. Sent back to mark the case as seen. */
  loadedAt: string
}

/** When each report type was last sent, or null. All an admin ever receives. */
export type CaseReportDates = Record<CaseDocumentType, string | null>

/** One row of the referral list: which reports are in, and is there anything new. */
export interface CaseStatus {
  reports: CaseReportDates
  unread: boolean
}

export function emptyReportDates(): CaseReportDates {
  return { initial_report: null, mri_report: null, final_report: null }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
