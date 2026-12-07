import type { Metadata, Viewport } from 'next'
import { siteFontVariables } from '@/lib/site-fonts'
import './globals.css'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

// Repositioned with the client's attorney-portal design (2026-12-03): the
// public site now speaks to personal injury attorneys and their staff.
const defaultTitle = 'Xpert Connect | Find the Closest Professional to Your Client'
const defaultDescription =
  'Search Florida professionals by location and specialty, send a request, and track scheduling and MMI status in one portal. A free attorney portal for personal injury attorneys and law firm staff.'
const defaultKeywords = [
  'attorney portal',
  'personal injury attorneys',
  'medical providers near client',
  'accident reconstruction experts',
  'legal nurse consultants',
  'Florida professional directory',
]

export function generateMetadata(): Metadata {
  const title = defaultTitle
  const description = defaultDescription
  const keywords = defaultKeywords

  return {
    metadataBase: new URL('https://www.xpertconnect.com'),
    title,
    description,
    keywords,
    openGraph: {
      title,
      description,
      url: 'https://www.xpertconnect.com',
      siteName: 'Xpert Connect',
      locale: 'en_US',
      type: 'website',
      images: [{ url: '/images/logo.png', width: 1200, height: 630, alt: 'Xpert Connect' }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/images/logo.png'],
    },
    icons: {
      icon: '/images/logo.png',
      apple: '/images/logo.png',
    },
    manifest: '/manifest.json',
  }
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={siteFontVariables}>
      <body className="bg-white text-gray-700">
        {children}
      </body>
    </html>
  )
}
