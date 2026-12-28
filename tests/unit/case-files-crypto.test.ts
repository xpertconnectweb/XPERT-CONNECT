// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import crypto from 'node:crypto'
import {
  CaseFilesKeyError,
  SEAL_OVERHEAD,
  caseFilesConfigured,
  open,
  openText,
  seal,
  sealText,
} from '@/lib/case-files/crypto'
import { matchesContentType } from '@/lib/case-files/file-signature'
import { CHUNK_BYTES, chunkCountFor, chunkLength, contentTypeFor } from '@/lib/case-documents'

const ORIGINAL = process.env.CASE_FILES_KEY
beforeEach(() => {
  process.env.CASE_FILES_KEY = crypto.randomBytes(32).toString('base64')
})
afterEach(() => {
  if (ORIGINAL === undefined) delete process.env.CASE_FILES_KEY
  else process.env.CASE_FILES_KEY = ORIGINAL
})

describe('sealing case files', () => {
  it('returns the same bytes, and adds a fixed number of them', () => {
    const plain = crypto.randomBytes(5000)
    const sealed = seal(plain, 'document:a', 'ref/a/0/1')
    expect(sealed.length).toBe(plain.length + SEAL_OVERHEAD)
    expect(open(sealed, 'document:a', 'ref/a/0/1').equals(plain)).toBe(true)
  })

  it('leaves nothing readable, and never repeats itself', () => {
    const one = sealText('MRI shows a herniated disc', 'message:a', 'ref/clinic')
    const two = sealText('MRI shows a herniated disc', 'message:a', 'ref/clinic')
    expect(Buffer.from(one, 'base64').toString('latin1')).not.toContain('herniated')
    expect(one).not.toBe(two)
    expect(openText(one, 'message:a', 'ref/clinic', 1)).toBe('MRI shows a herniated disc')
  })

  it('refuses a blob with a single changed bit', () => {
    const sealed = seal(Buffer.from('report'), 'document:a', 'x')
    for (const at of [0, 12, SEAL_OVERHEAD]) {
      const bad = Buffer.from(sealed)
      bad[at] ^= 1
      expect(() => open(bad, 'document:a', 'x')).toThrow()
    }
    expect(() => open(sealed.subarray(0, 10), 'document:a', 'x')).toThrow()
  })

  it('refuses a part moved to another position, document or referral', () => {
    const sealed = seal(Buffer.from('part one'), 'document:a', 'ref-1/a/0/2')
    expect(() => open(sealed, 'document:a', 'ref-1/a/1/2')).toThrow()
    expect(() => open(sealed, 'document:a', 'ref-1/a/0/1')).toThrow()
    expect(() => open(sealed, 'document:a', 'ref-2/a/0/2')).toThrow()
    expect(() => open(sealed, 'document:b', 'ref-1/a/0/2')).toThrow()
  })

  it('cannot be opened with another key', () => {
    const sealed = seal(Buffer.from('report'), 'document:a', 'x')
    process.env.CASE_FILES_KEY = crypto.randomBytes(32).toString('base64')
    expect(() => open(sealed, 'document:a', 'x')).toThrow()
  })

  it('reports a missing or short key instead of encrypting with it', () => {
    expect(caseFilesConfigured()).toBe(true)
    process.env.CASE_FILES_KEY = Buffer.from('too short').toString('base64')
    expect(caseFilesConfigured()).toBe(false)
    expect(() => seal(Buffer.from('x'), 'document:a', 'x')).toThrow(CaseFilesKeyError)
    delete process.env.CASE_FILES_KEY
    expect(caseFilesConfigured()).toBe(false)
  })
})

describe('splitting a file into parts', () => {
  it.each([1, CHUNK_BYTES - 1, CHUNK_BYTES, CHUNK_BYTES + 1, 3 * CHUNK_BYTES])('covers %i bytes exactly', (size) => {
    const lengths = Array.from({ length: chunkCountFor(size) }, (_, i) => chunkLength(size, i))
    expect(lengths.reduce((a, b) => a + b, 0)).toBe(size)
    expect(lengths.every((n) => n > 0 && n <= CHUNK_BYTES)).toBe(true)
  })
})

describe('recognising file types', () => {
  it.each([
    ['report.PDF', '%PDF-1.7', true],
    ['report.pdf', 'MZ\x90\x00', false],
    ['scan.png', '\x89PNG', true],
    ['scan.jpg', '\xff\xd8\xff', true],
    ['old.doc', '\xd0\xcf\x11\xe0', true],
    ['new.docx', 'PK\x03\x04', true],
    ['new.docx', '<html>', false],
  ])('%s starting with %j → %s', (name, head, ok) => {
    const type = contentTypeFor(name)
    expect(type).toBeTruthy()
    expect(matchesContentType(Buffer.from(head, 'latin1'), type!)).toBe(ok)
  })

  it.each(['virus.exe', 'page.html', 'drawing.svg', 'noextension', 'report.pdf.js'])('does not accept %s', (name) => {
    expect(contentTypeFor(name)).toBeFalsy()
  })
})
