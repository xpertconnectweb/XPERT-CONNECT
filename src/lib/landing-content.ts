/**
 * Content shapes for the landing sections.
 *
 * These used to describe documents fetched from Sanity. Sanity was never
 * configured in production (its project id was the placeholder "xxx"), so
 * every section always rendered its built-in defaults; the CMS and its
 * Studio were removed on 2026-09-30. The optional `data` props remain as
 * a seam for overriding copy, typed by these interfaces.
 */

export interface SiteSettings {
  title: string
  description: string
  keywords: string[]
}

export interface HeroData {
  eyebrow: string
  /** The headline is lead + italic gold accent + tail. */
  headlineLead: string
  headlineAccent: string
  headlineTail: string
  subtitle: string
  disclaimer: string
  ctaPrimaryText: string
  ctaPrimaryHref: string
  ctaSecondaryText: string
  ctaSecondaryHref: string
  /** One short line under the buttons ("Free attorney portal"). */
  note: string
}

export interface AboutData {
  label: string
  titleLine1: string
  titleAccent: string
  paragraph1: string
  paragraph2: string
  highlights: string[]
  disclaimer: string
  stats: {
    value: number
    suffix: string
    label: string
    abbreviateThousands?: boolean
  }[]
}

export interface ServiceItem {
  title: string
  subtitle: string
  description: string
  features: string[]
  cta: string
  color: 'navy' | 'gold'
  featured: boolean
  iconName: string
}

export interface ServicesData {
  label: string
  titleLine1: string
  titleAccent: string
  description: string
  services: ServiceItem[]
}

export interface StepItem {
  number: string
  title: string
  description: string
  iconName: string
}

export interface HowItWorksData {
  label: string
  titleLine1: string
  titleAccent: string
  description: string
  steps: StepItem[]
  ctaText: string
}

export interface BenefitItem {
  title: string
  description: string
  iconName: string
}

export interface BenefitsData {
  label: string
  titleLine1: string
  titleAccent: string
  description: string
  /**
   * The two column headers. They were hard-coded JSX — the most
   * prominent labels in the section and the only ones the client could
   * not edit. Optional so an existing document keeps rendering.
   */
  individualsTitle?: string
  individualsSubtitle?: string
  professionalsTitle?: string
  professionalsSubtitle?: string
  individualBenefits: BenefitItem[]
  professionalBenefits: BenefitItem[]
}

export interface ContactInfoItem {
  label: string
  value: string
  href?: string
  iconName: string
}

export interface ContactData {
  label: string
  titleLine1: string
  titleAccent: string
  description: string
  disclaimer: string
  formTitle: string
  formDescription: string
  contactInfo: ContactInfoItem[]
}
