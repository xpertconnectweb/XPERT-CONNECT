import { describe, expect, it } from 'vitest'
import { portalDestination } from '@/lib/auth/credentials-sign-in'

const from = (url: string) => portalDestination(`?callbackUrl=${encodeURIComponent(url)}`)

describe('where a sign-in lands', () => {
  it('returns to the case an email linked to', () => {
    expect(from('/professionals/referrals?case=ref-1a2b')).toBe('/professionals/referrals?case=ref-1a2b')
    expect(from('/professionals/map')).toBe('/professionals/map')
  })

  it.each([
    '',
    'https://evil.com/professionals/map',
    '//evil.com',
    '/professionals/..//evil.com',
    '/professionals/\\evil.com',
    '/professionals/login?callbackUrl=x',
    '/admin/users',
    'javascript:alert(1)',
  ])('falls back to the portal home for %j', (url) => {
    expect(from(url)).toBe('/professionals')
  })

  it('falls back when there is nothing to return to', () => {
    expect(portalDestination('')).toBe('/professionals')
  })
})
