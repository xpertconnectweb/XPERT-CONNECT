/**
 * The public site's navigation, in one place.
 *
 * Set by the client's design of 2026-12-03 ("El menú debe tener esas
 * pestañas"): four tabs, the last one a menu of directory categories, and
 * an "Attorney Login" button. The header, the mobile panel and the footer
 * all read from here, so a renamed tab cannot drift between them.
 */

export interface NavLink {
  href: string
  label: string
}

export interface DirectoryCategory extends NavLink {
  /** Stable id, shared with the data (`src/data/pros.json`) and the hub's tabs. */
  id: DirectoryCategoryId
  /** The tab label on the hub's results, as the design writes it. */
  tab: string
  /** One line for the category card. */
  blurb: string
}

export type DirectoryCategoryId =
  | 'attorneys'
  | 'body-shops'
  | 'experts'
  | 'nurse-reviewers'
  | 'realtors'
  | 'insurance-agents'

/** In the design's order. Copy is the client's, verbatim. */
export const DIRECTORY_CATEGORIES: readonly DirectoryCategory[] = [
  {
    id: 'attorneys',
    href: '/directory/attorneys',
    label: 'Attorneys',
    tab: 'Attorneys',
    blurb: 'Search by ZIP, city, or county and filter by practice area.',
  },
  {
    id: 'body-shops',
    href: '/body-shops',
    label: 'Body Shops',
    tab: 'Body Shops',
    blurb: 'Collision and paint shops near the client, independent and chain.',
  },
  {
    id: 'experts',
    href: '/directory/experts',
    label: 'Experts',
    tab: 'Experts',
    blurb: 'Specialists who support a case, from reconstruction to economics.',
  },
  {
    id: 'nurse-reviewers',
    href: '/directory/nurse-reviewers',
    label: 'Nurse Record Reviewers',
    tab: 'Nurse Reviewers',
    blurb: 'Nurses who review medical records and summarize them for attorneys.',
  },
  {
    id: 'realtors',
    href: '/directory/realtors',
    label: 'Realtors',
    tab: 'Realtors',
    blurb: 'Licensed real estate professionals near you.',
  },
  {
    id: 'insurance-agents',
    href: '/directory/insurance-agents',
    label: 'Health & Life Insurance Agents',
    tab: 'Insurance Agents',
    blurb: 'Licensed agents for health and life coverage.',
  },
]

export const PRIMARY_NAV: readonly NavLink[] = [
  { href: '/#how-it-works', label: 'How It Works' },
  { href: '/for-attorneys', label: 'For Attorneys / Law Firms' },
  { href: '/for-providers', label: 'For Providers' },
]

export const DIRECTORY_NAV: NavLink = { href: '/directory', label: 'Directory' }

/** Lawyers land on /professionals/map after signing in here. */
export const ATTORNEY_LOGIN: NavLink = { href: '/professionals/login', label: 'Attorney Login' }

export const PHONE = { href: 'tel:+18449737866', label: '1-844-XPERT-NOW' } as const

/** The client's disclaimer, used under the hero, in the menu and in the footer. */
export const DIRECTORY_DISCLAIMER =
  'Xpert Connect is a directory. We are not a law firm and do not provide legal or medical advice.'
