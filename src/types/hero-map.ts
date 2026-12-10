/**
 * The feed behind the Florida map in the home hero (/api/public/hero-map).
 *
 * One compact row per professional, as a tuple because the feed carries
 * about 1,850 of them: id, name, one label (specialty or kind of shop),
 * city, latitude, longitude, and a 1 at the end for the client's featured
 * shop. Nothing else: phone, email, website and street stay behind each
 * directory's own "Get information" form.
 */
export type HeroMapRow = [id: string, name: string, tag: string, city: string, lat: number, lng: number, featured?: 1]

export interface HeroMapData {
  medical: HeroMapRow[]
  expert: HeroMapRow[]
  bodyShop: HeroMapRow[]
}

export const EMPTY_HERO_MAP: HeroMapData = { medical: [], expert: [], bodyShop: [] }
