import Link from 'next/link'
import { ArrowRight, MessageCircle } from 'lucide-react'
import { GUIAS, type Guia, type Linea } from '@/lib/seo/landings'
import { limites } from '@/lib/plan'
import { TrackView } from './track-view'
import { TrackLink } from './track-link'
import { ShareWhatsApp } from './share-whatsapp'

export const fechaCorta = (iso: string) => iso.split('-').reverse().join('/')

function Texto({ l }: { l: Linea }) {
  return (
    <>
      {l.t}
      {l.f?.map((n) => (
        <sup key={n}>
          {' '}
          <a href={'#fuente-' + n} aria-label={'Fuente ' + n}>
            [{n}]
          </a>
        </sup>
      ))}
    </>
  )
}

export function GuiaView({ guia }: { guia: Guia }) {
  const relacionadas = guia.relacionadas.flatMap((s) => GUIAS.find((g) => g.slug === s) ?? [])
  const formHref = '/contratar/perfil?tema=' + guia.tema
  return (
    <article className="narrow stack guia">
      <TrackView evento="guia_vista" guia={guia.slug} />
      <nav aria-label="Ruta de navegación" className="muted">
        <Link href="/">Inicio</Link> · <Link href="/jubilacion">Guías</Link> · {guia.nombreCorto}
      </nav>
      <h1>{guia.h1}</h1>
      <p>{guia.bajada}</p>
      <div className="actions">
        <TrackLink className="btn" href={formHref} evento="cta_formulario" guia={guia.slug}>
          Revisar mi situación gratis
          <ArrowRight />
        </TrackLink>
        <TrackLink className="btn outline" href="/consulta#chat" evento="cta_chat" guia={guia.slug}>
          <MessageCircle />
          Preguntarle a Anselmo
        </TrackLink>
      </div>
      <p className="muted">
        Orientación independiente. Información verificada el {fechaCorta(guia.verificado)} contra las fuentes oficiales
        de abajo; las normas y los montos pueden cambiar.
      </p>
      {guia.secciones.map((s) => (
        <section key={s.titulo} className="stack">
          <h2>{s.titulo}</h2>
          {s.parrafos?.map((p) => (
            <p key={p.t}>
              <Texto l={p} />
            </p>
          ))}
          {!!s.items?.length && (
            <ul>
              {s.items.map((i) => (
                <li key={i.t}>
                  <Texto l={i} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <section className="stack">
        <h2>Errores comunes</h2>
        <ul>
          {guia.errores.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      </section>
      <section className="stack" aria-labelledby="faq">
        <h2 id="faq">Preguntas frecuentes</h2>
        {guia.faq.map((f) => (
          <details key={f.q}>
            <summary>{f.q}</summary>
            {f.a}
          </details>
        ))}
      </section>
      <section className="panel stack">
        <h2>¿Y en tu caso?</h2>
        <p>
          Contanos tu edad y tus aportes (podés dejar datos en blanco) y Anselmo te arma un mapa con lo que falta y los
          próximos pasos. Es gratis y no te pide nombre, DNI ni CUIL.
        </p>
        <div className="actions">
          <TrackLink className="btn" href={formHref} evento="cta_formulario" guia={guia.slug}>
            Empezar ahora
            <ArrowRight />
          </TrackLink>
          <ShareWhatsApp origen={'guia-' + guia.slug} />
        </div>
      </section>
      {!!relacionadas.length && (
        <section className="stack">
          <h2>Otras guías</h2>
          <ul>
            {relacionadas.map((g) => (
              <li key={g.slug}>
                <Link href={'/jubilacion/' + g.slug}>{g.nombreCorto}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="stack" aria-labelledby="fuentes">
        <h2 id="fuentes">Fuentes oficiales</h2>
        <ol>
          {guia.fuentes.map((f, i) => (
            <li key={f.url} id={'fuente-' + (i + 1)}>
              <a href={f.url} target="_blank" rel="noopener noreferrer">
                {f.titulo}
              </a>
            </li>
          ))}
        </ol>
      </section>
      <p className="muted">{limites}</p>
    </article>
  )
}
