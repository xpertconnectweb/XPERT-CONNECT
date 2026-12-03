import { describe, expect, it } from 'vitest'
import { resolveFloridaLocation } from '@/lib/places/resolve'
import { lookupZip } from '@/lib/places/zips'

/**
 * The directory hub's "ZIP, city, or address" box, resolved offline.
 */
describe('resolveFloridaLocation', () => {
  it('places a ZIP at its centroid', () => {
    const p = resolveFloridaLocation('33602')
    expect(p?.label).toBe('ZIP 33602')
    expect(p?.lat).toBeCloseTo(27.95, 1)
    expect(p?.lng).toBeCloseTo(-82.46, 1)
  })

  it('takes the ZIP out of a full address', () => {
    expect(resolveFloridaLocation('400 N Tampa St, Tampa, FL 33602')?.label).toBe('ZIP 33602')
  })

  it('falls back to the city of an address without a ZIP', () => {
    expect(resolveFloridaLocation('123 Main St, Bradenton, FL')?.label).toBe('Bradenton, FL')
  })

  it('reads a city or a county on its own, or the start of a city', () => {
    expect(resolveFloridaLocation('Tampa')?.label).toBe('Tampa, FL')
    expect(resolveFloridaLocation('Tamp')?.label).toBe('Tampa, FL')
    expect(resolveFloridaLocation('Manatee County')?.label).toBe('Manatee County')
  })

  it('reads a point from the browser', () => {
    expect(resolveFloridaLocation('@26.7153,-80.0534')).toEqual({ label: 'your location', lat: 26.7153, lng: -80.0534 })
  })

  it('refuses what is not in Florida', () => {
    expect(resolveFloridaLocation('Zzzzqx')).toBeNull()
    expect(resolveFloridaLocation('')).toBeNull()
  })
})

describe('the ZIP table', () => {
  it('keeps Pensacola on land: stray points do not drag a centroid into the Gulf', () => {
    const z = lookupZip('32502')
    expect(z?.county).toBe('Escambia')
    expect(z?.lat).toBeCloseTo(30.41, 1)
    expect(z?.lng).toBeCloseTo(-87.22, 1)
  })
})
