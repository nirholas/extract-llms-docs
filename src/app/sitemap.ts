import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/seo'

const PAGES = ['', '/directory', '/batch', '/generator', '/install-generator']

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((path) => ({ url: `${SITE_URL}${path}` }))
}
