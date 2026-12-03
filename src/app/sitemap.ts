import type { MetadataRoute } from 'next'
import { DIRECTORY_CATEGORIES } from '@/lib/site-nav'

const HOST = 'https://www.xpertconnect.com'

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  return [
    { url: HOST, lastModified: now, changeFrequency: 'monthly', priority: 1 },
    { url: `${HOST}/for-attorneys`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${HOST}/for-providers`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${HOST}/directory`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    // The six categories: /directory/attorneys, /body-shops and the four
    // professional directories.
    ...DIRECTORY_CATEGORIES.map((c) => ({
      url: `${HOST}${c.href}`,
      lastModified: now,
      changeFrequency: c.id === 'attorneys' ? ('weekly' as const) : ('monthly' as const),
      priority: 0.8,
    })),
  ]
}
