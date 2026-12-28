import 'server-only'
import { NextResponse } from 'next/server'
import { CaseFilesKeyError } from './crypto'

/**
 * Turns anything a case-file handler throws into a JSON answer.
 *
 * The store throws on every database, storage or decryption failure, having
 * already logged the code. Nothing about the failure is echoed to the browser.
 */
export async function caseRoute(handler: () => Promise<Response>): Promise<Response> {
  try {
    return await handler()
  } catch (err) {
    if (err instanceof CaseFilesKeyError) {
      console.error('case files:', err.message)
      return NextResponse.json({ error: 'Sharing reports is not available yet.' }, { status: 503 })
    }
    console.error('case files: request failed:', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}

/** Medical content: no browser, proxy or CDN may keep a copy. */
export const PRIVATE_HEADERS = { 'Cache-Control': 'private, no-store' } as const
