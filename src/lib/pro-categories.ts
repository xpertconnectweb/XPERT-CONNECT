import type { ProCategoryId } from '@/types/pros'

/**
 * Presentation for the four professional directories. Client-safe: no data,
 * only words. The card blurbs are the client's (src/lib/site-nav.ts).
 */
export interface ProCategoryMeta {
  id: ProCategoryId
  /** Page title and the hub's card title. */
  label: string
  noun: { one: string; many: string }
  /** The search card's heading. */
  findLabel: string
  placeholder: string
  description: string
  /** How the sources are named in the disclaimer. */
  sources: string
  /** `contacts.service` for leads from this directory. */
  service: string
}

export const PRO_CATEGORIES: Record<ProCategoryId, ProCategoryMeta> = {
  experts: {
    id: 'experts',
    label: 'Experts',
    noun: { one: 'expert', many: 'experts' },
    findLabel: 'Find an expert',
    placeholder: 'Search by name, specialty, city...',
    description:
      'Accident reconstruction, biomechanics, forensic economics, life care planning and other experts who support personal injury cases in Florida.',
    sources: "experts' own websites and professional associations",
    service: 'Experts directory',
  },
  'nurse-reviewers': {
    id: 'nurse-reviewers',
    label: 'Nurse Record Reviewers',
    noun: { one: 'reviewer', many: 'reviewers' },
    findLabel: 'Find a nurse record reviewer',
    placeholder: 'Search by name, city, county...',
    description:
      'Legal nurse consultants in Florida who review medical records and summarize them for attorneys.',
    sources: "reviewers' own websites and legal nurse consulting associations",
    service: 'Nurse reviewers directory',
  },
  realtors: {
    id: 'realtors',
    label: 'Realtors',
    noun: { one: 'office', many: 'offices' },
    findLabel: 'Find a real estate office',
    placeholder: 'Search by office, brand, city...',
    description: 'Licensed real estate brokerage offices across Florida, independent and franchise.',
    sources: "brokerages' office pages and their own websites",
    service: 'Realtors directory',
  },
  'insurance-agents': {
    id: 'insurance-agents',
    label: 'Health & Life Insurance Agents',
    noun: { one: 'agency', many: 'agencies' },
    findLabel: 'Find a health or life insurance agent',
    placeholder: 'Search by agency, city, county...',
    description: 'Licensed insurance agencies across Florida that offer health and life coverage.',
    sources: "carriers' agent pages and agencies' own websites",
    service: 'Insurance agents directory',
  },
}

export const PRO_CATEGORY_IDS = Object.keys(PRO_CATEGORIES) as ProCategoryId[]

export function isProCategory(value: string | null | undefined): value is ProCategoryId {
  return typeof value === 'string' && value in PRO_CATEGORIES
}
