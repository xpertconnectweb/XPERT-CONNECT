import { NextResponse } from 'next/server'
import { waitUntil } from '@vercel/functions'
import { supabaseAdmin } from '@/lib/supabase'
import { getProById } from '@/lib/pros'
import { PRO_CATEGORIES, isProCategory } from '@/lib/pro-categories'
import { countyLabel } from '@/lib/counties'
import { proInquiryEmail } from '@/lib/email'
import { isPublicEmail } from '@/lib/validation'
import { readJsonBody, str } from '@/lib/security/http'
import { RATE_LIMITS, clientIp, enforceRateLimits } from '@/lib/security/rate-limit'

/**
 * The "Get information" form of the four professional directories.
 *
 * The same contract as /api/public/body-shops/[id]/inquiry: the visitor
 * leaves a name, phone and email and gets the listing's phone, website and
 * address in return; the lead is kept as a `contacts` row (service names
 * the directory) and emailed to INTERNAL_EMAIL. Same two defences: the
 * `company` honeypot and the per-IP limit shared with the other directory
 * forms, without which looping over ids would hand out every listing's
 * contact details.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ category: string; id: string }> }
) {
  const { category, id } = await params
  if (!isProCategory(category)) {
    return NextResponse.json({ ok: false, error: 'Not found.' }, { status: 404 })
  }

  const parsed = await readJsonBody(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.body

  const name = str(body.name)
  const email = str(body.email)
  const phone = str(body.phone)
  const honeypot = str(body.company)

  if (!name || !email || !phone) {
    return NextResponse.json({ ok: false, error: 'Please fill in every field.' }, { status: 400 })
  }
  if (name.length > 120 || email.length > 200 || phone.length > 40) {
    return NextResponse.json({ ok: false, error: 'One of the fields is too long.' }, { status: 400 })
  }
  if (!isPublicEmail(email)) {
    return NextResponse.json({ ok: false, error: 'Please enter a valid email.' }, { status: 400 })
  }
  const phoneDigits = phone.replace(/\D/g, '')
  if (phoneDigits.length < 7 || phoneDigits.length > 15) {
    return NextResponse.json({ ok: false, error: 'Please enter a valid phone number.' }, { status: 400 })
  }

  if (honeypot) return NextResponse.json({ ok: true })

  const limited = await enforceRateLimits([[RATE_LIMITS.inquiryPerIp, clientIp(request.headers)]])
  if (limited) return limited

  const pro = getProById(id)
  if (!pro || pro.listing.category !== category) {
    return NextResponse.json({ ok: false, error: 'This listing is no longer available.' }, { status: 404 })
  }

  const meta = PRO_CATEGORIES[category]
  const { listing, contact } = pro
  const place = [listing.city, countyLabel(listing.county), 'FL'].filter(Boolean).join(', ')

  const { error } = await supabaseAdmin.from('contacts').insert({
    name,
    email,
    phone,
    service: meta.service,
    message: `Requested information on ${listing.name} (${listing.id})${place ? `, ${place}` : ''}.`,
  })
  // Logged, not fatal: the email still carries the lead, and a visitor who
  // filled in the form should not be refused the number for our hiccup.
  if (error) console.error('Failed to save directory inquiry:', error.code, error.message)

  waitUntil(
    proInquiryEmail(
      { name, email, phone },
      { ...contact, city: listing.city, county: listing.county, specialty: listing.specialty, categoryLabel: meta.label }
    ).catch((err) => console.error('Directory inquiry email failed:', err))
  )

  return NextResponse.json({ ok: true, contact }, { headers: { 'Cache-Control': 'no-store' } })
}
