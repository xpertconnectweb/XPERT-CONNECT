/**
 * The four professional directories added with the client's attorney-portal
 * design (2026-12-03): experts, nurse record reviewers, realtors, and
 * health & life insurance agents.
 *
 * Same contract as the lawyers and the body shops: the listing carries the
 * name, specialty and place only; phone, website and street address are
 * handed out one at a time by the "Get information" form. Both shapes are
 * allowlists, built field by field in `src/lib/pros.ts`.
 */

export type ProCategoryId = 'experts' | 'nurse-reviewers' | 'realtors' | 'insurance-agents'

export interface ProListing {
  id: string
  category: ProCategoryId
  name: string
  /** The main specialty, e.g. "Accident reconstruction", "Residential". */
  specialty: string
  city: string
  /** Bare, the storage convention: "Hillsborough", not "Hillsborough County". */
  county: string
  state: 'FL'
  zipCode: string
  /** ZIP or city centroid, for distance from a searched place. 0 when unknown. */
  lat: number
  lng: number
}

/** What a visitor gets back from the "Get information" form, and only from there. */
export interface ProContact {
  id: string
  name: string
  phone: string
  website?: string
  address: string
}
