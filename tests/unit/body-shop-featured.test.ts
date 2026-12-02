import { describe, expect, it } from 'vitest'
import {
  FEATURED_BODY_SHOP_IDS,
  hoistFeaturedShops,
  isFeaturedBodyShop,
  pinFeaturedShop,
} from '@/lib/body-shop-featured'
import { hoistFeatured } from '@/lib/directory-featured'

const FEATURED = FEATURED_BODY_SHOP_IDS[0]
const row = (id: string) => ({ id })
const FL = { state: 'FL' }
const MN = { state: 'MN' }

describe('isFeaturedBodyShop', () => {
  it('knows Prestige Creations by JA', () => {
    expect(isFeaturedBodyShop('fl-33478-15837-mercantile-court-prestige-creations-b')).toBe(true)
  })

  it('says no to everything else, including the featured law firm', () => {
    expect(isFeaturedBodyShop('fl-33020-2108-mayo-street-amla-prestige')).toBe(false)
    expect(isFeaturedBodyShop('7a4d696c-945e-4188-b3fd-0e4e83023fc0')).toBe(false)
    expect(isFeaturedBodyShop('')).toBe(false)
  })
})

describe('hoistFeaturedShops', () => {
  it('moves the featured shop to the front and keeps the rest in order', () => {
    const out = hoistFeaturedShops([row('c'), row('a'), row(FEATURED), row('b')])
    expect(out.map((r) => r.id)).toEqual([FEATURED, 'c', 'a', 'b'])
  })

  it('never invents a row', () => {
    expect(hoistFeaturedShops([])).toEqual([])
    expect(hoistFeaturedShops([row('a')]).map((r) => r.id)).toEqual(['a'])
  })

  it('does not hoist the lawyers’ featured firm, nor they this shop', () => {
    expect(hoistFeaturedShops([row('a'), row('7a4d696c-945e-4188-b3fd-0e4e83023fc0')])[0].id).toBe('a')
    expect(hoistFeatured([row('a'), row(FEATURED)])[0].id).toBe('a')
  })
})

describe('pinFeaturedShop', () => {
  it('is pinned with no filters, and above a search that found nothing', () => {
    expect(pinFeaturedShop(FL, '', [FL, MN])).toBe(true)
    expect(pinFeaturedShop(FL, '', [])).toBe(true)
  })

  it('follows the state chip', () => {
    expect(pinFeaturedShop(FL, 'FL', [])).toBe(true)
    expect(pinFeaturedShop(FL, 'MN', [MN, MN])).toBe(false)
    expect(pinFeaturedShop(FL, 'MN', [])).toBe(false)
  })

  it('stays off a search whose every match is in the other state', () => {
    // "Minneapolis", with no state chosen.
    expect(pinFeaturedShop(FL, '', [MN, MN, MN])).toBe(false)
    // "Miami".
    expect(pinFeaturedShop(FL, '', [FL, FL])).toBe(true)
  })
})
