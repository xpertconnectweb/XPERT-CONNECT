import type { TestInfo } from '@playwright/test'

export function basePrefix(): string {
  return process.env.E2E_NAMESPACE_PREFIX ?? `e2e-${Date.now()}-`
}

export function makeNamespace(testInfo: TestInfo): string {
  const slug = testInfo.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
  return `${basePrefix()}${slug}-`
}

export function rand(len = 6): string {
  return Math.random().toString(36).slice(2, 2 + len)
}

/**
 * An address for a form that emails the visitor back (the contact form's
 * "Thank you" confirmation). Resend's test inbox: it is reported delivered
 * and never bounces. A made-up domain such as e2e.test bounces, and every
 * bounce counts against the sending domain the client's real mail uses
 * (found in the Resend log on 2026-12-03: all the account's bounces were
 * these confirmations). The `+label` keeps each run's address unique, so a
 * spec can still find its own `contacts` row by email.
 */
export function resendTestAddress(): string {
  return `delivered+e2e${Date.now().toString(36)}${rand(4)}@resend.dev`
}
