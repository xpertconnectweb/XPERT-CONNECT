'use client'

import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, Download, FileText, Loader2, Trash2, Upload } from 'lucide-react'
import {
  ALLOWED_FILES_TEXT,
  CASE_DOCUMENT_LIST,
  FILE_INPUT_ACCEPT,
  formatFileSize,
  type CaseDocument,
  type CaseDocumentMeta,
  type CaseFile,
  type CaseDocumentType,
} from '@/lib/case-documents'
import { cn } from '@/lib/utils'
import { caseUrl, removeReport, uploadReport } from './api'

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

interface ReportsPanelProps {
  referralId: string
  caseFile: CaseFile
  /** Re-reads the case after something was sent or removed. */
  onChanged: () => Promise<void>
}

export function ReportsPanel({ referralId, caseFile, onChanged }: ReportsPanelProps) {
  const isClinic = caseFile.side === 'clinic'
  const [uploading, setUploading] = useState<{ type: CaseDocumentType; progress: number } | null>(null)
  const [error, setError] = useState<{ type: CaseDocumentType; text: string } | null>(null)

  // Closing the tab halfway loses the upload; ask first.
  const busy = uploading !== null
  useEffect(() => {
    if (!busy) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [busy])

  const run = async (type: CaseDocumentType, work: () => Promise<void>) => {
    setError(null)
    try {
      await work()
      await onChanged()
    } catch (err) {
      setError({ type, text: err instanceof Error ? err.message : 'Something went wrong. Please try again.' })
    } finally {
      setUploading(null)
    }
  }

  const upload = (type: CaseDocumentType, file: File) => {
    setUploading({ type, progress: 0 })
    return run(type, () =>
      uploadReport(referralId, type, file, (progress) => setUploading({ type, progress }))
    )
  }

  return (
    <section aria-labelledby="case-reports-title">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 id="case-reports-title" className="font-heading text-sm font-bold text-navy">Reports</h3>
        {isClinic && <p className="text-xs text-gray-500">{ALLOWED_FILES_TEXT}</p>}
      </div>

      {isClinic && !caseFile.firmHasLogin && (
        <p className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
          {caseFile.firmName} does not have a portal account yet. You can send the reports now; they will be able to
          download them once their account is ready.
        </p>
      )}

      <ul className="space-y-2.5">
        {CASE_DOCUMENT_LIST.map((meta) => (
          <ReportSlot
            key={meta.value}
            meta={meta}
            referralId={referralId}
            isClinic={isClinic}
            documents={caseFile.documents.filter((d) => d.docType === meta.value)}
            progress={uploading?.type === meta.value ? uploading.progress : null}
            disabled={busy}
            error={error?.type === meta.value ? error.text : ''}
            onUpload={(file) => upload(meta.value, file)}
            onRemove={(doc) => run(meta.value, () => removeReport(referralId, doc.id))}
          />
        ))}
      </ul>
    </section>
  )
}

interface ReportSlotProps {
  meta: CaseDocumentMeta
  referralId: string
  isClinic: boolean
  documents: CaseDocument[]
  progress: number | null
  disabled: boolean
  error: string
  onUpload: (file: File) => void
  onRemove: (doc: CaseDocument) => Promise<void>
}

function ReportSlot({
  meta, referralId, isClinic, documents, progress, disabled, error, onUpload, onRemove,
}: ReportSlotProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const sent = documents.length > 0

  return (
    <li
      data-testid={`report-${meta.value}`}
      className={cn('rounded-xl border p-3.5', sent ? 'border-gray-200 bg-white shadow-sm' : 'border-dashed border-gray-300 bg-gray-50/60')}
    >
      <div className="flex items-center gap-3">
        <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', sent ? 'bg-emerald-50' : 'bg-white border border-gray-200')}>
          {sent ? <CheckCircle2 className="h-5 w-5 text-emerald-600" /> : <FileText className="h-4 w-4 text-gray-400" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-gray-900">{meta.label}</p>
          {!sent && progress === null && <p className="text-xs text-gray-500">Not sent yet</p>}
          {progress !== null && (
            <p className="text-xs text-gray-500" role="status">Sending… {Math.round(progress * 100)}%</p>
          )}
        </div>
        {isClinic && (
          <>
            <input
              ref={inputRef}
              type="file"
              accept={FILE_INPUT_ACCEPT}
              className="sr-only"
              tabIndex={-1}
              aria-label={`${meta.label} file`}
              onChange={(e) => {
                const file = e.target.files?.[0]
                // Cleared so that picking the same file again fires a change.
                e.target.value = ''
                if (file) onUpload(file)
              }}
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={disabled}
              aria-label={sent ? `Add another ${meta.label}` : `Upload ${meta.label}`}
              className={cn(
                'inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-all disabled:opacity-50',
                sent
                  ? 'border border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50'
                  : 'bg-navy text-white shadow-sm hover:bg-navy-light'
              )}
            >
              {progress !== null ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              {sent ? 'Add another' : 'Upload'}
            </button>
          </>
        )}
      </div>

      {progress !== null && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-gray-200">
          <div className="h-full rounded-full bg-gold transition-all duration-300" style={{ width: `${Math.max(4, progress * 100)}%` }} />
        </div>
      )}
      {error && <p role="alert" className="mt-2.5 text-xs font-medium text-red-600">{error}</p>}

      {sent && (
        <ul className="mt-3 space-y-2 border-t border-gray-100 pt-3">
          {documents.map((doc) => (
            <ReportFile key={doc.id} doc={doc} referralId={referralId} isClinic={isClinic} disabled={disabled} onRemove={onRemove} />
          ))}
        </ul>
      )}
    </li>
  )
}

function ReportFile({
  doc, referralId, isClinic, disabled, onRemove,
}: {
  doc: CaseDocument
  referralId: string
  isClinic: boolean
  disabled: boolean
  onRemove: (doc: CaseDocument) => Promise<void>
}) {
  const [confirming, setConfirming] = useState(false)
  const [removing, setRemoving] = useState(false)

  const remove = async () => {
    setRemoving(true)
    await onRemove(doc)
    setRemoving(false)
    setConfirming(false)
  }

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <div className="min-w-0 flex-1 basis-40">
        <p className="truncate text-sm text-gray-800" title={doc.fileName}>{doc.fileName}</p>
        <p className="text-xs text-gray-500">
          {formatFileSize(doc.sizeBytes)} · Sent {formatWhen(doc.sentAt)}
          {isClinic && (
            <span className={doc.firstDownloadedAt ? 'font-medium text-emerald-700' : ''}>
              {' · '}
              {doc.firstDownloadedAt ? `Downloaded ${formatWhen(doc.firstDownloadedAt)}` : 'Not downloaded yet'}
            </span>
          )}
        </p>
      </div>

      {!isClinic && (
        // A plain link on purpose: the browser streams it to disk and shows its
        // own progress, where fetch + blob would hold 25 MB in a phone's memory.
        <a
          href={caseUrl(referralId, `documents/${doc.id}`)}
          download={doc.fileName}
          aria-label={`Download ${doc.fileName}`}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg bg-navy px-3.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-navy-light"
        >
          <Download className="h-3.5 w-3.5" />
          Download
        </a>
      )}

      {isClinic && !confirming && (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          disabled={disabled}
          aria-label={`Remove ${doc.fileName}`}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      )}
      {isClinic && confirming && (
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={remove}
            disabled={removing}
            className="min-h-[40px] rounded-lg bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            {removing ? 'Removing…' : 'Remove'}
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            disabled={removing}
            className="min-h-[40px] rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-600 hover:bg-gray-50"
          >
            Keep
          </button>
        </div>
      )}
    </li>
  )
}
