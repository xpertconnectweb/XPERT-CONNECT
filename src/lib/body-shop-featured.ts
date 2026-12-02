import { hoistWhere } from '@/lib/directory-featured'

/**
 * The shops that lead the public Body Shops Directory.
 *
 * The same editorial rule as the lawyers' featured firm
 * (`directory-featured.ts`): first in the sample at rest, hoisted when a
 * search matches it, and shown above the results with a "Featured" label
 * when it does not. One difference, because there are two states: it is
 * not pinned above a list that is only about the other state (the
 * Minnesota chip, or a search such as "Minneapolis" whose every match is
 * in Minnesota). A Jupiter shop on top of Minneapolis results is not
 * featured, it is wrong.
 *
 * Safe for the browser: ids only, no contact details.
 *
 * The ids are the ones `scripts/bodyshops/build.ts` derives from state,
 * ZIP, street and name. Changing any of those in the research data
 * changes the id; `tests/api/public-body-shops.test.ts` fails if an id
 * here no longer exists in `src/data/body-shops.json`.
 */
export const FEATURED_BODY_SHOP_IDS: readonly string[] = [
  // Prestige Creations by JA — Jupiter, Palm Beach County. Client request, 2026-12-01.
  'fl-33478-15837-mercantile-court-prestige-creations-b',
]

export function isFeaturedBodyShop(id: string): boolean {
  return FEATURED_BODY_SHOP_IDS.indexOf(id) !== -1
}

export function hoistFeaturedShops<T extends { id: string }>(rows: readonly T[]): T[] {
  return hoistWhere(rows, isFeaturedBodyShop)
}

/**
 * Whether a featured shop that the current search did NOT match should
 * still be shown above the results.
 *
 * `stateFilter` is the state chip ('' for all). With no chip, a search
 * whose matches all sit in one state is treated as being about that
 * state. An empty result is about nowhere in particular, so the featured
 * shop is shown, as the lawyers' featured firm is.
 */
export function pinFeaturedShop(
  featured: { state: string },
  stateFilter: string,
  matched: readonly { state: string }[]
): boolean {
  if (stateFilter) return stateFilter === featured.state
  if (matched.length === 0) return true
  return matched.some((s) => s.state === featured.state)
}
