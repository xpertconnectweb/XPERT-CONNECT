import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'

export default function LandingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      <Header />
      <main id="main-content" className="min-h-screen">
        {children}
      </main>
      <Footer />
      {/* No floating "Call Now" pill since the attorney-portal redesign
          (2026-12-03): the phone is a link in the header and the footer. */}
    </>
  )
}
