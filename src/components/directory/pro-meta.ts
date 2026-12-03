import { Car, FilePlus2, Home, Scale, Shield, Star, type LucideIcon } from 'lucide-react'
import type { DirectoryCategoryId } from '@/lib/site-nav'

/**
 * Icons for the six directory categories, after the client's design (scales,
 * car, star, document, house, shield), and the accents of the specialty
 * cards inside each of the four professional directories.
 */
export const CATEGORY_ICON: Record<DirectoryCategoryId, LucideIcon> = {
  attorneys: Scale,
  'body-shops': Car,
  experts: Star,
  'nurse-reviewers': FilePlus2,
  realtors: Home,
  'insurance-agents': Shield,
}

const ACCENTS = [
  'from-amber-500 to-orange-600',
  'from-sky-500 to-blue-600',
  'from-indigo-500 to-violet-600',
  'from-emerald-500 to-teal-600',
  'from-rose-500 to-red-600',
  'from-cyan-500 to-sky-600',
  'from-slate-600 to-slate-800',
  'from-lime-500 to-green-600',
]

/** Stable per specialty, so a card keeps its colour as counts change. */
function accentFor(text: string): string {
  let h = 0
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0
  return ACCENTS[h % ACCENTS.length]
}

export function specialtyMeta(category: DirectoryCategoryId) {
  const icon = CATEGORY_ICON[category]
  return (specialty: string) => ({ icon, accent: accentFor(specialty) })
}
