'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader2, MessageSquare, Send } from 'lucide-react'
import { MAX_MESSAGE_LENGTH, type CaseFile, type CaseMessage } from '@/lib/case-documents'
import { cn } from '@/lib/utils'
import { sendMessage } from './api'

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

interface MessagesPanelProps {
  referralId: string
  caseFile: CaseFile
  onSent: (message: CaseMessage) => void
}

export function MessagesPanel({ referralId, caseFile, onSent }: MessagesPanelProps) {
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const listRef = useRef<HTMLOListElement>(null)
  const { messages, side } = caseFile
  const otherName = side === 'clinic' ? caseFile.firmName : caseFile.clinicName

  // Newest at the bottom, like any chat. Scrolls the list, not the dialog.
  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages.length])

  const send = async () => {
    const body = draft.trim()
    if (!body || sending) return
    setSending(true)
    setError('')
    try {
      onSent(await sendMessage(referralId, body))
      setDraft('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <section aria-labelledby="case-messages-title">
      <h3 id="case-messages-title" className="mb-3 font-heading text-sm font-bold text-navy">Messages</h3>

      {messages.length === 0 ? (
        <div className="flex items-center gap-3 rounded-xl border border-dashed border-gray-300 bg-gray-50/60 px-4 py-3.5">
          <MessageSquare className="h-4 w-4 shrink-0 text-gray-400" />
          <p className="text-xs text-gray-500">No messages yet. Write to {otherName} below.</p>
        </div>
      ) : (
        <ol
          ref={listRef}
          data-testid="case-messages"
          className="max-h-64 space-y-3 overflow-y-auto rounded-xl border border-gray-200 bg-gray-50/60 p-3.5"
        >
          {messages.map((m) => {
            const mine = m.senderSide === side
            return (
              <li key={m.id} className={cn('flex flex-col', mine ? 'items-end' : 'items-start')}>
                <p
                  className={cn(
                    'max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm',
                    mine ? 'rounded-br-md bg-navy text-white' : 'rounded-bl-md border border-gray-200 bg-white text-gray-800'
                  )}
                >
                  {m.body}
                </p>
                <p className="mt-1 px-1 text-[11px] text-gray-500">
                  {mine ? 'You' : m.senderName} · {formatWhen(m.createdAt)}
                </p>
              </li>
            )
          })}
        </ol>
      )}

      <form
        className="mt-3 flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          send()
        }}
      >
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
              e.preventDefault()
              send()
            }
          }}
          rows={2}
          maxLength={MAX_MESSAGE_LENGTH}
          aria-label={`Message to ${otherName}`}
          placeholder={`Write to ${otherName}`}
          // 16px on phones: anything smaller makes iOS zoom the page on focus.
          className="min-h-[56px] flex-1 resize-none rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/10 sm:text-sm"
        />
        <button
          type="submit"
          disabled={!draft.trim() || sending}
          className="inline-flex h-14 shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-[#d4a84b] to-[#c49a3f] px-4 text-sm font-bold text-white shadow-sm transition-all hover:shadow-md disabled:opacity-50"
        >
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Send
        </button>
      </form>
      {error && <p role="alert" className="mt-2 text-xs font-medium text-red-600">{error}</p>}
    </section>
  )
}
