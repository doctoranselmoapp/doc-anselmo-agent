'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Printer } from 'lucide-react'
import { preparar, limites, referencia, etiqueta, type Plan } from '@/lib/plan'
import { anios } from '@/lib/rules/format'
import { cargarCaso } from '@/lib/storage'
import { pasosDelPlan, opcionesParaCompletar } from '@/lib/informe'

function Lista({ items, orden = false }: { items: string[]; orden?: boolean }) {
  const Tag = orden ? 'ol' : 'ul'
  return (
    <Tag>
      {items.map((x) => (
        <li key={x}>{x}</li>
      ))}
    </Tag>
  )
}

export function InformeCompleto({ vence }: { vence: string }) {
  const [plan, setPlan] = useState<Plan | null>(null)
  useEffect(() => setPlan(preparar(cargarCaso())), [])
  if (!plan) return <p role="status">Preparando tu informe…</p>
  const { p, r } = plan
  if (!Object.keys(p).length)
    return (
      <section className="panel stack">
        <h1>Tu informe completo</h1>
        <p>Para armarlo necesitamos tus datos. Completá el chequeo (son 2 minutos) y volvé a esta página.</p>
        <Link className="btn" href="/contratar/perfil">
          Completar mis datos
        </Link>
      </section>
    )
  const pasos = pasosDelPlan(plan)
  const opciones = opcionesParaCompletar(plan)
  return (
    <article className="stack informe">
      <div className="between no-print">
        <p className="muted">Acceso activo hasta el {new Date(vence).toLocaleDateString('es-AR')}</p>
        <button className="btn" onClick={() => window.print()}>
          <Printer />
          Imprimir o guardar en PDF
        </button>
      </div>
      <h1>{etiqueta(p)}Informe previsional completo</h1>
      <p>
        Dr Anselmo · {plan.fecha} · {plan.datos}
      </p>
      <section className="panel stack">
        <h2>1. Tu situación hoy</h2>
        <p>
          <strong>{r.resumen}</strong>
        </p>
        <p>
          Edad: {anios(p.edad)} (mínima {anios(r.edadMinima)}) · Aportes declarados: {anios(r.aportesDeclarados)} de{' '}
          {anios(r.aportesRequeridos)}
        </p>
        <p>{r.alcance}</p>
        <Lista items={plan.cuenta} />
      </section>
      <section className="panel stack">
        <h2>2. Aportes que faltan</h2>
        {r.faltanAniosAportes ? (
          <p>
            Con los datos que cargaste te faltarían unos <strong>{anios(r.faltanAniosAportes)}</strong> de aportes
            (aproximadamente {Math.round(r.faltanAniosAportes * 12)} meses), después de las compensaciones que el motor
            pudo calcular.
          </p>
        ) : r.faltanAniosAportes === 0 ? (
          <p>Con los datos declarados, los aportes alcanzarían. Confirmalo mes por mes en tu Historia Laboral.</p>
        ) : (
          <p>Faltan datos para calcularlo: cargá tus años de aportes aproximados.</p>
        )}
        {!!plan.pendientes.length && (
          <>
            <h3>Qué hay que confirmar</h3>
            <Lista items={plan.pendientes} />
          </>
        )}
        {!!r.advertencias.length && (
          <>
            <h3>Observaciones importantes</h3>
            <Lista items={r.advertencias} />
          </>
        )}
      </section>
      <section className="panel stack">
        <h2>3. Opciones para tu caso</h2>
        {opciones.map((o) => (
          <div key={o.titulo}>
            <h3>{o.titulo}</h3>
            <p>{o.detalle}</p>
          </div>
        ))}
      </section>
      <section className="panel stack">
        <h2>4. Plan paso a paso</h2>
        {pasos.map((etapa) => (
          <div key={etapa.cuando}>
            <h3>{etapa.cuando}</h3>
            <Lista items={etapa.pasos} orden />
          </div>
        ))}
      </section>
      <section className="panel stack">
        <h2>5. Documentación para reunir</h2>
        {plan.documentos.map((d) => (
          <p key={d}>[ ] {d}</p>
        ))}
        <h3>Preguntas para ANSES, tu caja o un profesional</h3>
        <Lista items={plan.preguntas} />
      </section>
      <section className="panel stack">
        <h2>Fuentes</h2>
        {plan.fuentes.map((f) => (
          <p key={f.url}>
            <strong>{f.titulo}</strong> · {referencia(f)}
            <br />
            <a href={f.url}>{f.url}</a>
          </p>
        ))}
        <p className="muted">{limites}</p>
      </section>
      <div className="actions no-print">
        <Link className="btn outline" href="/consulta#chat">
          Seguir con el chat ampliado
        </Link>
        <Link className="btn outline" href="/contratar/perfil">
          Corregir mis datos
        </Link>
      </div>
    </article>
  )
}
