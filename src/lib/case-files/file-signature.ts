/**
 * Do the first bytes of a file match the type its extension claims?
 *
 * The attorney opens what the clinic sends, so a renamed executable must not
 * get through as "report.pdf". This is a sanity check, not an antivirus.
 */
const startsWith = (bytes: Uint8Array, signature: readonly number[]) =>
  signature.every((byte, i) => bytes[i] === byte)

export function matchesContentType(head: Uint8Array, contentType: string): boolean {
  switch (contentType) {
    case 'application/pdf':
      // The spec tolerates leading bytes, and scanner software does add them.
      return Buffer.from(head.subarray(0, 1024)).includes('%PDF-')
    case 'image/jpeg':
      return startsWith(head, [0xff, 0xd8, 0xff])
    case 'image/png':
      return startsWith(head, [0x89, 0x50, 0x4e, 0x47])
    case 'application/msword':
      return startsWith(head, [0xd0, 0xcf, 0x11, 0xe0])
    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      return startsWith(head, [0x50, 0x4b, 0x03, 0x04])
    default:
      return false
  }
}
