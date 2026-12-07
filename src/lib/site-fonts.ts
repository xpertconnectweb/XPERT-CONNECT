import localFont from 'next/font/local'

/**
 * The site's two typefaces, Montserrat (headings) and Open Sans (body),
 * served from files in this repository (src/fonts, SIL Open Font License,
 * taken from @fontsource-variable 5.3.1, the same builds Google serves).
 *
 * They used to come from `next/font/google`, which downloads the fonts
 * while the site is being built and names its CSS classes after a hash of
 * what it downloaded. On 2026-12-07 that broke the Vercel preview: Google's
 * files had changed since the last build, the stylesheet was rebuilt with
 * the new class names, and the server bundle came out of Vercel's build
 * cache still using the old ones. The <html> element asked for classes the
 * stylesheet no longer defined, both font variables were empty, and every
 * page fell back to the browser's default serif. Nothing errored, and
 * a fresh local build was fine, so no test saw it.
 *
 * Local files take the network and the moving target out of the build: the
 * same bytes give the same class names on every machine, with or without a
 * cache. `scripts/check-font-classes.mjs` runs after every build and fails
 * it if the two ever disagree again.
 *
 * Each family is two files. "latin" covers English and Spanish and is
 * preloaded; "latin-ext" (Polish, Czech, Turkish… names) is fetched only by
 * a page that actually prints one of its characters, which is what the
 * `unicode-range` is for. The -ext face comes first in the font stack and
 * has no metric fallback of its own, so a character outside its range
 * falls through to the main face.
 */

// The two ranges are repeated below as literals: next/font reads its options
// at compile time and refuses a constant.

const montserrat = localFont({
  src: '../fonts/montserrat-latin-wght-normal.woff2',
  weight: '100 900',
  style: 'normal',
  variable: '--font-montserrat',
  display: 'swap',
  declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD' }],
})

const montserratExt = localFont({
  src: '../fonts/montserrat-latin-ext-wght-normal.woff2',
  weight: '100 900',
  style: 'normal',
  variable: '--font-montserrat-ext',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF' }],
})

const openSans = localFont({
  src: '../fonts/open-sans-latin-wght-normal.woff2',
  weight: '300 800',
  style: 'normal',
  variable: '--font-open-sans',
  display: 'swap',
  declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD' }],
})

const openSansExt = localFont({
  src: '../fonts/open-sans-latin-ext-wght-normal.woff2',
  weight: '300 800',
  style: 'normal',
  variable: '--font-open-sans-ext',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF' }],
})

/** The classes that define the four font variables; goes on <html>. */
export const siteFontVariables = [montserrat, montserratExt, openSans, openSansExt].map((f) => f.variable).join(' ')
