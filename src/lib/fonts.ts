import { Libre_Caslon_Display, Libre_Caslon_Text } from 'next/font/google'

/**
 * The display serif of the public pages.
 *
 * It came in with the home hero on 2026-12-01 and, with the client's
 * attorney-portal design of 2026-12-03, carries every page headline. It
 * stays out of the root layout so the portal and admin never load it.
 *
 * Libre Caslon Display has no italic: the gold accent word uses Libre
 * Caslon Text italic, because a synthesised slant of the display cut
 * looks wrong at this size.
 */
export const display = Libre_Caslon_Display({ subsets: ['latin'], weight: '400', display: 'swap' })
export const displayItalic = Libre_Caslon_Text({
  subsets: ['latin'],
  weight: '400',
  style: 'italic',
  display: 'swap',
})
