import { ImageResponse } from 'next/og'
import { GUIAS, guiaPorSlug } from '@/lib/seo/landings'

export const alt = 'Guía de jubilación de Dr Anselmo'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export function generateStaticParams() {
  return GUIAS.map((g) => ({ slug: g.slug }))
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const guia = guiaPorSlug((await params).slug)
  const titulo = guia?.metaTitle ?? 'Guías de jubilación'
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#faf8f2',
          color: '#172b3a',
          padding: 64,
          borderLeft: '24px solid #174e77',
        }}
      >
        <div style={{ display: 'flex', fontSize: 34, fontWeight: 700, color: '#174e77' }}>Dr Anselmo</div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 30, color: '#405566', marginBottom: 18 }}>{'Guía de jubilación · ' + (guia?.nombreCorto ?? '')}</div>
          <div style={{ display: 'flex', fontSize: 62, fontWeight: 700, lineHeight: 1.12 }}>{titulo}</div>
        </div>
        <div style={{ display: 'flex', fontSize: 28, color: '#405566' }}>
          Orientación previsional independiente · Gratis · dr-anselmo.apps.grok.bot
        </div>
      </div>
    ),
    size,
  )
}
