import { Hero } from '@/components/sections/Hero'
import { PortalHowItWorks } from '@/components/sections/PortalHowItWorks'
import { AudienceCards } from '@/components/sections/AudienceCards'

export const revalidate = 60

/**
 * The home page, as the client's attorney-portal design (2026-12-03) lays it
 * out: the hero, How It Works and the two audience cards.
 *
 * The sections that spoke to accident victims (About, Services, Benefits,
 * the "Been in an accident?" form) and the two directory previews left the
 * page with that redesign, by the user's decision. Their components are
 * still in src/components/sections; the directories are one click away
 * under "Directory" in the header.
 */
export default function Home() {
  return (
    <>
      <Hero />
      <PortalHowItWorks />
      <AudienceCards />
    </>
  )
}
