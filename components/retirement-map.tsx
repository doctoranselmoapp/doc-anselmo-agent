import { useState } from 'react'
import { FolderOpen, Printer, Copy, MessageCircle } from 'lucide-react'
import { borrador, etiqueta, exportar, limites, referencia, type Plan } from '@/lib/plan'
import { anios } from '@/lib/rules/format'
import type { Perfil } from '@/lib/profile'
import { ScenarioComparison } from './scenario-comparison'
import { SourceList } from './source-list'

function Indicador({ label, n, max }: { label: string; n?: number | null; max: number | null }) {
  return (
    <div className="stack">
      <div>
        <h3>{label}</h3>
        <strong>{anios(n)}</strong> de {anios(max)}
      </div>
      {n != null && max !== null && (
        <progress
          aria-label={label}
          max={max}
          value={Math.min(n, max)}
          aria-valuetext={anios(n) + ' de ' + anios(max)}
        />
      )}
    </div>
  )
}
function Lista({ items, orden = false }: { items: string[]; orden?: boolean }) {
  const Tag = orden ? 'ol' : 'ul'
  return items.length ? (
    <Tag>
      {items.map((x) => (
        <li key={x}>{x}</li>
      ))}
    </Tag>
  ) : (
    <p>Validá los datos con el organismo correspondiente.</p>
  )
}
export function RetirementMap({ plan, confirmar }: { plan: Plan; confirmar: (p: Perfil) => void }) {
  const { p, r } = plan
  const [listos, marcar] = useState<string[]>([])
  const [mensaje, avisar] = useState('')
  const [carta, editar] = useState(borrador)
  const texto = exportar(plan, listos)
  async function copiar(s: string) {
    try {
      await navigator.clipboard.writeText(s)
      avisar('Texto copiado.')
    } catch {
      avisar('No se pudo copiar. Usá la opción de impresión.')
    }
  }
  return (
    <section className="stack">
      <div className="between">
        <h1>Tu mapa jubilatorio</h1>
        {!p.simulado && <a href="/contratar/perfil">Editar mis datos</a>}
      </div>
      <p>
        {p.rol === 'familiar'
          ? 'Para tu familiar · '
          : p.rol === 'profesional'
            ? 'Para la persona que asesorás · '
            : ''}
        Régimen general · Ley 24.241
      </p>
      <div className="panel stack">
        <h2>{r.resumen}</h2>
        <div className="grid2">
          <Indicador label="Edad" n={p.edad} max={r.edadMinima} />
          <Indicador label="Aportes" n={r.aportesDeclarados} max={r.aportesRequeridos} />
        </div>
        <p className="notice">
          <strong>Diferencia inicial de aportes · {anios(r.diferenciaInicial)}</strong>
          <br />
          Antes de compensaciones y reconocimientos.
        </p>
        <p>{r.alcance}</p>
        {r.advertencias.map((a) => (
          <p key={a} className="warn">
            {a}
          </p>
        ))}
        <details>
          <summary>Cómo hicimos la cuenta</summary>
          <Lista items={plan.cuenta} />
        </details>
        <ScenarioComparison p={p} confirmar={confirmar} />
      </div>
      <div className="next">
        <strong>Próximo paso</strong>
        <p>{plan.acciones[0]}</p>
      </div>
      <div className="actions">
        <a className="btn" href="#carpeta">
          <FolderOpen />
          Mi carpeta previsional
        </a>
        <a className="btn outline" href="#chat">
          <MessageCircle />
          Preguntarle a Anselmo
        </a>
      </div>
      <article id="carpeta" className="panel stack">
        <h2>Mi carpeta previsional</h2>
        <p>
          {etiqueta(p)}Preparada el {plan.fecha}
        </p>
        <div className="actions">
          <button className="btn" onClick={() => window.print()}>
            <Printer />
            Imprimir o guardar en PDF
          </button>
          <button className="btn outline" onClick={() => copiar(texto)}>
            <Copy />
            Copiar para compartir
          </button>
        </div>
        <p role="status">{mensaje}</p>
        {p.rol === 'familiar' && (
          <details>
            <summary>Resumen para tu familiar</summary>
            <p>{plan.resumen}</p>
            <button className="link" onClick={() => copiar(plan.resumen)}>
              Copiar resumen
            </button>
          </details>
        )}
        <h3>Datos declarados</h3>
        <p>{plan.datos}</p>
        <h3>Resultado del régimen general</h3>
        <p>{r.resumen}</p>
        <Lista items={plan.cuenta} />
        <h3>Qué falta confirmar</h3>
        <Lista items={plan.pendientes} />
        <h3>Alternativas y condiciones</h3>
        <Lista items={plan.opciones} />
        <h3>Próximos pasos</h3>
        <Lista items={plan.acciones} orden />
        <fieldset>
          <legend>
            Documentación · {listos.length} de {plan.documentos.length}
          </legend>
          {plan.documentos.map((d) => (
            <label key={d} className="choice">
              <input
                type="checkbox"
                checked={listos.includes(d)}
                onChange={(e) => marcar(e.target.checked ? [...listos, d] : listos.filter((x) => x !== d))}
              />
              {d}
            </label>
          ))}
        </fieldset>
        {plan.empleado && (
          <details>
            <summary>Solicitar certificación de servicios</summary>
            <p>Completá los datos personales fuera del sitio. Este texto no se guarda ni se envía.</p>
            <label>
              {etiqueta(p)}Borrador editable
              <textarea rows={8} value={carta} onChange={(e) => editar(e.target.value)} />
            </label>
            <button className="link" onClick={() => copiar(etiqueta(p) + carta)}>
              Copiar borrador
            </button>
            <p role="status">{mensaje}</p>
          </details>
        )}
        <h3>Preguntas para ANSES, la caja o el profesional</h3>
        <Lista items={plan.preguntas} />
        <SourceList fuentes={plan.fuentes} />
        {p.rol === 'profesional' && (
          <details>
            <summary>Detalle técnico para profesionales</summary>
            <p>
              Se toma el total declarado sin sumar cajas ni validar simultaneidad. No se prorratean servicios
              especiales. Residencia y jurisdicciones se tratan por separado.
            </p>
            <p className="pre">{texto}</p>
          </details>
        )}
        <p className="muted">{limites}</p>
      </article>
      <div className="print-only">
        <h1>{etiqueta(p)}Dr Anselmo</h1>
        <h2>Mi carpeta previsional · {plan.fecha}</h2>
        <p>{plan.datos}</p>
        <p>{r.alcance}</p>
        <h3>Régimen general</h3>
        <p>{r.resumen}</p>
        <p>
          Edad declarada y mínima · {anios(p.edad)} / {anios(r.edadMinima)}
        </p>
        <p>
          Aportes declarados y requisito · {anios(r.aportesDeclarados)} / {anios(r.aportesRequeridos)}
        </p>
        <Lista items={plan.cuenta} />
        <h3>Qué falta confirmar</h3>
        <Lista items={[...plan.pendientes, ...r.advertencias]} />
        <h3>Alternativas y condiciones</h3>
        <Lista items={plan.opciones} />
        <h3>Próximos pasos</h3>
        <Lista items={plan.acciones} orden />
        <h3>Documentación</h3>
        {plan.documentos.map((d) => (
          <p key={d}>
            {listos.includes(d) ? '[x] ' : '[ ] '}
            {d}
          </p>
        ))}
        <h3>Preguntas para la consulta</h3>
        <Lista items={plan.preguntas} />
        <h3>Fuentes del corpus</h3>
        {plan.fuentes.map((f) => (
          <p key={f.url}>
            <strong>{f.titulo}</strong> · {referencia(f)}
            <br />
            {f.url}
          </p>
        ))}
        <p>{limites}</p>
        <div className="pre">{plan.empleado ? '\n\n' + etiqueta(p) + 'Borrador de certificación\n' + carta : ''}</div>
      </div>
    </section>
  )
}
