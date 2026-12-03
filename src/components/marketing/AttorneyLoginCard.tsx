'use client'

import { useState, type FormEvent } from 'react'
import { AlertCircle, Loader2 } from 'lucide-react'
import { credentialsSignIn, goToPortal } from '@/lib/auth/credentials-sign-in'
import { COMPANY_EMAIL } from '@/lib/constants'
import { display } from '@/lib/fonts'
import { cn } from '@/lib/utils'
import { buttonClass } from './primitives'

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
    <div className={cn('rounded-2xl bg-white p-7 shadow-[0_30px_80px_-25px_rgba(0,0,0,0.6)] sm:p-10', className)}>
      <p className="mb-2 font-heading text-[11px] font-bold uppercase tracking-[0.24em] text-gold-dark">Attorney portal</p>
      <h2 className={cn(display.className, 'mb-7 text-[2.1rem] font-normal leading-tight text-navy')}>Log in</h2>

      <form onSubmit={onSubmit} className="space-y-5">
        <div>
          <label htmlFor="attorney-username" className="mb-2 block font-heading text-[11px] font-bold uppercase tracking-[0.16em] text-navy/80">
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
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="attorney-password" className="mb-2 block font-heading text-[11px] font-bold uppercase tracking-[0.16em] text-navy/80">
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
            className={inputClass}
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
  )
}

const inputClass =
  'block h-12 w-full rounded-[3px] border border-gray-300 bg-white px-4 text-[15px] text-navy placeholder:text-gray-400 transition-colors focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30'
