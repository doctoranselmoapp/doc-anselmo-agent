import type { MetadataRoute } from 'next'
import { GUIAS } from '@/lib/seo/landings'
import { SITE_URL } from '@/lib/seo/site'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL + '/', changeFrequency: 'monthly', priority: 1 },
    { url: SITE_URL + '/jubilacion', changeFrequency: 'monthly', priority: 0.8 },
    ...GUIAS.map((g) => ({
      url: SITE_URL + '/jubilacion/' + g.slug,
      lastModified: g.verificado,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    { url: SITE_URL + '/contratar', changeFrequency: 'monthly', priority: 0.6 },
    { url: SITE_URL + '/terminos', changeFrequency: 'yearly', priority: 0.3 },
    { url: SITE_URL + '/privacidad', changeFrequency: 'yearly', priority: 0.3 },
  ]
}
