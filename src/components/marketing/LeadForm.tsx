'use client'

import { useState, type FormEvent } from 'react'
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { buttonClass } from './primitives'

/**
 * A short application form for the marketing pages: "Request access" on
 * /for-attorneys and "Apply to be listed" on /for-providers.
 *
 * It posts to /api/contact, the endpoint the old home-page form used: the
 * row lands in `contacts` (shown in /admin/contacts, no migration) with
 * `service` naming the form, and INTERNAL_EMAIL gets the usual notice. The
 * fields beyond name, email and phone are folded into the message, one
 * "Label: value" per line, so the admin reads them as written.
 */

export interface LeadField {
  name: string
  label: string
  type?: 'text' | 'email' | 'tel' | 'select' | 'textarea'
  required?: boolean
  options?: readonly string[]
  autoComplete?: string
  placeholder?: string
  /** Spans both columns from `sm`. */
  wide?: boolean
}

export interface LeadFormProps {
  /** Stored as `contacts.service`; at most 60 characters. */
  service: string
  fields: readonly LeadField[]
  submitLabel: string
  successTitle: string
  successBody: string
  className?: string
}

/** The three fields /api/contact requires by name. */
const CORE = new Set(['name', 'email', 'phone'])

export function LeadForm({ service, fields, submitLabel, successTitle, successBody, className }: LeadFormProps) {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [error, setError] = useState('')

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    // Honeypot: a person never sees this field, a form-filling bot does.
    if (String(data.get('company_website') ?? '').trim()) {
      setStatus('sent')
      return
    }
    const value = (n: string) => String(data.get(n) ?? '').trim()
    const message = fields
      .filter((f) => !CORE.has(f.name))
      .map((f) => [f.label, value(f.name)] as const)
      .filter(([, v]) => v.length > 0)
      .map(([label, v]) => `${label}: ${v}`)
      .join('\n')

    setStatus('sending')
    setError('')
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: value('name'), email: value('email'), phone: value('phone'), service, message }),
      })
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string }
      if (!res.ok || !body.ok) {
        setError(
          res.status === 429
            ? 'Too many requests from this connection. Please try again later.'
            : body.error || 'Something went wrong. Please try again.'
        )
        setStatus('error')
        return
      }
      setStatus('sent')
    } catch {
      setError('Something went wrong. Please try again.')
      setStatus('error')
    }
  }

  if (status === 'sent') {
    return (
      <div role="status" className={cn('rounded-2xl border border-gold/30 bg-white p-8 text-center shadow-card', className)}>
        <CheckCircle2 className="mx-auto mb-4 h-10 w-10 text-gold-dark" aria-hidden />
        <p className="mb-2 font-heading text-lg font-bold text-navy">{successTitle}</p>
        <p className="text-gray-600">{successBody}</p>
      </div>
    )
  }

  return (
    <form
      onSubmit={onSubmit}
      className={cn('rounded-2xl border border-gray-100 bg-white p-6 shadow-card sm:p-8', className)}
      noValidate={false}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        {fields.map((f) => (
          <div key={f.name} className={cn((f.wide || f.type === 'textarea') && 'sm:col-span-2')}>
            <label
              htmlFor={`lead-${f.name}`}
              className="mb-2 block font-heading text-[11px] font-bold uppercase tracking-[0.16em] text-navy/80"
            >
              {f.label}
              {!f.required && <span className="ml-1 font-normal normal-case tracking-normal text-gray-400">(optional)</span>}
            </label>
            {f.type === 'select' ? (
              <select
                id={`lead-${f.name}`}
                name={f.name}
                required={f.required}
                defaultValue=""
                className={inputClass}
              >
                <option value="" disabled>
                  Select…
                </option>
                {f.options?.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            ) : f.type === 'textarea' ? (
              <textarea
                id={`lead-${f.name}`}
                name={f.name}
                required={f.required}
                rows={4}
                maxLength={1200}
                placeholder={f.placeholder}
                className={cn(inputClass, 'h-auto py-3')}
              />
            ) : (
              <input
                id={`lead-${f.name}`}
                name={f.name}
                type={f.type ?? 'text'}
                required={f.required}
                autoComplete={f.autoComplete}
                placeholder={f.placeholder}
                maxLength={f.name === 'name' ? 120 : 200}
                className={inputClass}
              />
            )}
          </div>
        ))}
      </div>

      {/* Honeypot, off-screen and out of the tab order. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="lead-company-website">Company website</label>
        <input id="lead-company-website" name="company_website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {status === 'error' && (
        <p role="alert" className="mt-5 flex items-center gap-2 text-sm text-red-600">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}

      <button type="submit" disabled={status === 'sending'} className={buttonClass('navy', 'mt-6 w-full sm:w-auto')}>
        {status === 'sending' && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        {submitLabel}
      </button>
    </form>
  )
}

const inputClass =
  'block h-12 w-full rounded-[3px] border border-gray-300 bg-white px-4 text-[15px] text-navy placeholder:text-gray-400 transition-colors focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30'
