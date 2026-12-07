'use client'

import { useState, type FormEvent } from 'react'
import { AlertCircle, ArrowRight, Loader2, LockKeyhole } from 'lucide-react'
import { credentialsSignIn, goToPortal } from '@/lib/auth/credentials-sign-in'
import { COMPANY_EMAIL } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { buttonClass, fieldClass, labelClass } from './primitives'

/**
 * The "Attorney portal · Log in" card of /for-attorneys.
 *
 * A real sign-in, through the same helper as /professionals/login. The
 * client's design asks for an email; accounts sign in with a username, so
 * the field says so rather than refusing addresses people would type.
 */
export function AttorneyLoginCard({ className }: { className?: string }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const outcome = await credentialsSignIn(username, password)
    if (!outcome.ok) {
      setError(outcome.error)
      setPassword('')
      setLoading(false)
      return
    }
    goToPortal()
  }

  return (
    <div className={cn('overflow-hidden rounded-3xl bg-white shadow-float', className)}>
      <span aria-hidden className="block h-1.5 bg-gradient-to-r from-gold via-gold-light to-gold" />
      <div className="p-7 sm:p-10">
      <div className="mb-7 flex items-center gap-4">
        <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-navy text-gold-light shadow-lg shadow-navy/25">
          <LockKeyhole className="h-5 w-5" />
        </span>
        <div>
          <p className="mb-0.5 font-heading text-[11px] font-bold uppercase tracking-[0.2em] text-gold-dark">Attorney portal</p>
          <h2 className="font-heading text-[1.75rem] font-extrabold leading-tight tracking-tight text-navy">Log in</h2>
        </div>
      </div>

      <form onSubmit={onSubmit} className="space-y-5">
        <div>
          <label htmlFor="attorney-username" className={labelClass}>
            Username
          </label>
          <input
            id="attorney-username"
            name="username"
            autoComplete="username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Your username"
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="attorney-password" className={labelClass}>
            Password
          </label>
          <input
            id="attorney-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password"
            className={fieldClass}
          />
        </div>

        {error && (
          <p role="alert" className="flex items-center gap-2 text-sm text-red-600">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
            {error}
          </p>
        )}

        <button type="submit" disabled={loading} className={buttonClass('navy', 'w-full')}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          Log in
          {!loading && <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" aria-hidden />}
        </button>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
        <a
          href={`mailto:${COMPANY_EMAIL}?subject=${encodeURIComponent('Attorney portal password')}`}
          className="font-medium text-gold-dark underline underline-offset-4 hover:text-navy"
        >
          Forgot password?
        </a>
        <a href="#request-access" className="font-medium text-gold-dark underline underline-offset-4 hover:text-navy">
          New firm? Request access
        </a>
      </div>
      </div>
    </div>
  )
}
