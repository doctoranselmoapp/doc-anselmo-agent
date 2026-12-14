import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { GuiaView } from '@/components/guia-view'
import { GUIAS, guiaPorSlug } from '@/lib/seo/landings'
import { SITE_NAME, SITE_URL } from '@/lib/seo/site'

type Props = { params: Promise<{ slug: string }> }
export const dynamicParams = false
export function generateStaticParams() {
  return GUIAS.map((g) => ({ slug: g.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const guia = guiaPorSlug((await params).slug)
  if (!guia) return {}
  const url = SITE_URL + '/jubilacion/' + guia.slug
  return {
    title: guia.metaTitle,
    description: guia.description,
    keywords: guia.keywords,
    alternates: { canonical: url },
    openGraph: { type: 'article', url, siteName: SITE_NAME, locale: 'es_AR', title: guia.metaTitle, description: guia.description },
    twitter: { card: 'summary_large_image', title: guia.metaTitle, description: guia.description },
  }
}

export default async function GuiaPage({ params }: Props) {
  const guia = guiaPorSlug((await params).slug)
  if (!guia) notFound()
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: guia.h1,
      description: guia.description,
      inLanguage: 'es-AR',
      dateModified: guia.verificado,
      mainEntityOfPage: SITE_URL + '/jubilacion/' + guia.slug,
      author: { '@type': 'Organization', name: SITE_NAME },
      publisher: { '@type': 'Organization', name: SITE_NAME },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: guia.faq.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
  ]
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <GuiaView guia={guia} />
    </>
  )
}
