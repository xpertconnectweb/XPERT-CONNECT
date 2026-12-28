'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Lock, RefreshCw, X } from 'lucide-react'
import type { CaseFile } from '@/lib/case-documents'
import { fetchCaseFile, markCaseRead } from './api'
import { MessagesPanel } from './MessagesPanel'
import { ReportsPanel } from './ReportsPanel'

interface CaseFileModalProps {
  referralId: string
  patientName: string
  onClose: () => void
  /** Something here changed what the referral list shows (chips, "New"). */
  onChanged: () => void
}

/**
 * Reports and messages of one referral, shared by the clinic and the attorney.
 *
 * It does not poll. It reads the case when it opens, after each action, and
 * when the visitor comes back to the tab, which is when a reply can have
 * arrived without them noticing.
 *
 * A click outside does not close it: that would throw away a half-written
 * message.
 */
export function CaseFileModal({ referralId, patientName, onClose, onChanged }: CaseFileModalProps) {
  const [caseFile, setCaseFile] = useState<CaseFile | null>(null)
  const [error, setError] = useState('')
  const closeRef = useRef<HTMLButtonElement>(null)

  const load = useCallback(async () => {
    try {
      const fresh = await fetchCaseFile(referralId)
      setCaseFile(fresh)
      setError('')
      await markCaseRead(referralId, fresh.loadedAt).catch(() => {})
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    }
  }, [referralId, onChanged])

  useEffect(() => {
    load()
    const onVisible = () => {
      if (document.visibilityState === 'visible') load()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [load])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-file-title"
    >
      <div className="relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl animate-modal-in">
        <div className="relative shrink-0 bg-gradient-to-r from-[#1a2a4a] to-[#2a3f6a] px-5 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="case-file-title" className="font-heading text-lg font-bold text-white">Reports &amp; Messages</h2>
              <p className="mt-0.5 truncate text-sm text-white/80">{patientName}</p>
              {caseFile && (
                <p className="mt-1 text-xs text-white/60">
                  {caseFile.clinicName} and {caseFile.firmName}
                </p>
              )}
            </div>
            <button
              ref={closeRef}
              onClick={onClose}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white/70 transition-all hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <p className="flex shrink-0 items-start gap-2 border-b border-gold/20 bg-gold/10 px-5 py-2.5 text-xs leading-relaxed text-navy sm:px-6">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-dark" aria-hidden="true" />
          Private between the clinic and the attorney. Files and messages are encrypted, and Xpert Connect only gets a
          notice that something was sent.
        </p>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
          {error && (
            <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
              <button type="button" onClick={load} className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-red-700 hover:underline">
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
            </div>
          )}
          {!caseFile && !error && (
            <div className="flex h-48 items-center justify-center" role="status">
              <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-navy/10 border-t-gold" />
              <span className="sr-only">Loading the case...</span>
            </div>
          )}
          {caseFile && (
            <>
              <ReportsPanel referralId={referralId} caseFile={caseFile} onChanged={load} />
              <MessagesPanel
                referralId={referralId}
                caseFile={caseFile}
                onSent={(message) => setCaseFile((prev) => prev && { ...prev, messages: [...prev.messages, message] })}
              />
            </>
          )}
        </div>
      </div>
    </div>
  )
}
