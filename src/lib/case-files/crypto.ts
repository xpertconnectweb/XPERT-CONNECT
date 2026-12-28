import 'server-only'
import crypto from 'node:crypto'

/**
 * Encryption for case reports, their file names and case messages.
 *
 * Everything is sealed before it leaves this process, so Supabase only ever
 * holds ciphertext: someone browsing the storage bucket or the tables in the
 * dashboard cannot open a report or read a message.
 *
 * AES-256-GCM, with a key derived per document and per message from the
 * master key. The `aad` ties a ciphertext to the place it belongs (referral,
 * document, part number, part count), so swapping, reordering or dropping
 * parts makes decryption fail instead of returning the wrong bytes.
 *
 * THE MASTER KEY IS UNRECOVERABLE. If CASE_FILES_KEY is lost or changed,
 * every report sent before that moment is lost with it. To rotate it, add a
 * second variable, teach `masterKey` its version, and raise
 * CURRENT_KEY_VERSION; old rows keep decrypting with the version they carry.
 *
 * What this does NOT protect against: a person who holds both the master key
 * (Vercel) and the database, or who signs in with a firm's own password.
 */
export const CURRENT_KEY_VERSION = 1

const IV_BYTES = 12
const TAG_BYTES = 16
/** Bytes each sealed blob adds on top of its plaintext. */
export const SEAL_OVERHEAD = IV_BYTES + TAG_BYTES

export class CaseFilesKeyError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CaseFilesKeyError'
  }
}

function masterKey(version: number): Buffer {
  if (version !== 1) throw new CaseFilesKeyError(`Unknown case file key version ${version}`)
  const raw = process.env.CASE_FILES_KEY
  if (!raw) throw new CaseFilesKeyError('CASE_FILES_KEY is not set')
  const key = Buffer.from(raw, 'base64')
  if (key.length !== 32) throw new CaseFilesKeyError('CASE_FILES_KEY must be 32 bytes in base64')
  return key
}

/** Is there a usable key? Checked before accepting an upload, not after. */
export function caseFilesConfigured(): boolean {
  try {
    masterKey(CURRENT_KEY_VERSION)
    return true
  } catch {
    return false
  }
}

function deriveKey(version: number, context: string): Buffer {
  return Buffer.from(
    crypto.hkdfSync('sha256', masterKey(version), Buffer.alloc(0), `xpert-case-files:${context}`, 32)
  )
}

export function seal(plain: Uint8Array, context: string, aad: string, version = CURRENT_KEY_VERSION): Buffer {
  const iv = crypto.randomBytes(IV_BYTES)
  const cipher = crypto.createCipheriv('aes-256-gcm', deriveKey(version, context), iv)
  cipher.setAAD(Buffer.from(aad, 'utf8'))
  const body = Buffer.concat([cipher.update(plain), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), body])
}

/** Throws if the key is wrong or a single bit of the blob or its `aad` changed. */
export function open(sealed: Uint8Array, context: string, aad: string, version = CURRENT_KEY_VERSION): Buffer {
  const blob = Buffer.from(sealed.buffer, sealed.byteOffset, sealed.byteLength)
  if (blob.length < SEAL_OVERHEAD) throw new Error('Sealed blob is too short')
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    deriveKey(version, context),
    blob.subarray(0, IV_BYTES),
    { authTagLength: TAG_BYTES }
  )
  decipher.setAAD(Buffer.from(aad, 'utf8'))
  decipher.setAuthTag(blob.subarray(IV_BYTES, SEAL_OVERHEAD))
  return Buffer.concat([decipher.update(blob.subarray(SEAL_OVERHEAD)), decipher.final()])
}

export function sealText(text: string, context: string, aad: string): string {
  return seal(Buffer.from(text, 'utf8'), context, aad).toString('base64')
}

export function openText(sealed: string, context: string, aad: string, version: number): string {
  return open(Buffer.from(sealed, 'base64'), context, aad, version).toString('utf8')
}
