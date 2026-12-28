import { NextRequest, NextResponse } from 'next/server'
import { requireCaseAccess } from '@/lib/case-files/access'
import { caseRoute } from '@/lib/case-files/http'
import { markRead } from '@/lib/case-files/store'

/**
 * The caller's side has seen this case up to `loadedAt`: clear its "New" badge.
 *
 * That moment comes from the case-file response, so a message that landed
 * while the page was rendering is still announced. It is never taken beyond
 * the present: a date in the future would silence the badge for good.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return caseRoute(async () => {
    const { id } = await params
    const access = await requireCaseAccess(id)
    if (!access.ok) return access.response
    const body = (await request.json().catch(() => null)) as { loadedAt?: unknown } | null
    const loadedAt = typeof body?.loadedAt === 'string' ? Date.parse(body.loadedAt) : NaN
    if (Number.isNaN(loadedAt)) return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    await markRead(id, access.side, new Date(Math.min(loadedAt, Date.now())))
    return NextResponse.json({ ok: true })
  })
}
