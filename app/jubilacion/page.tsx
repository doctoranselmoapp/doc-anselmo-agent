import type { Metadata } from 'next'
import Link from 'next/link'
import { TrackView } from '@/components/track-view'
import { GUIAS } from '@/lib/seo/landings'
import { SITE_NAME, SITE_URL } from '@/lib/seo/site'

const title = 'Guías de jubilación en Argentina por régimen y situación'
const description =
  'Docentes, monotributistas, moratoria, mujeres con hijos, pensión por fallecimiento, invalidez, aportes en el exterior y más: requisitos y pasos con fuentes oficiales.'
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: SITE_URL + '/jubilacion' },
  openGraph: { type: 'website', url: SITE_URL + '/jubilacion', siteName: SITE_NAME, locale: 'es_AR', title, description },
  twitter: { card: 'summary_large_image', title, description },
}

export default function GuiasPage() {
  return (
    <div className="narrow stack">
      <TrackView evento="guia_vista" guia="indice" />
      <h1>Guías de jubilación en Argentina</h1>
      <p>
        Elegí tu situación. Cada guía resume los requisitos y los pasos con fuentes oficiales (ANSES, ARCA, leyes y
        resoluciones). Es orientación independiente: confirmá siempre con ANSES, tu caja o un profesional.
      </p>
      <ul className="stack">
        {GUIAS.map((g) => (
          <li key={g.slug}>
            <Link href={'/jubilacion/' + g.slug}>
              <strong>{g.nombreCorto}</strong>
            </Link>
            <br />
            {g.description}
          </li>
        ))}
      </ul>
      <p>
        <Link className="btn" href="/consulta">
          Consultar por chat
        </Link>
      </p>
    </div>
  )
}
