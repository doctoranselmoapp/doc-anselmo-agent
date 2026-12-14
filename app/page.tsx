'use client'
import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { ArrowUpRight, CalendarSearch, Landmark, BriefcaseBusiness, UsersRound, GraduationCap } from 'lucide-react'
import { ScrollStory } from '@/components/scroll-story'
const opciones = [
  ['Me faltan aportes', 'aportes', CalendarSearch],
  ['Regímenes especiales', 'especial', GraduationCap],
  ['Aporté a varias cajas', 'cajas', Landmark],
  ['Ayudo a un familiar', 'familiar', UsersRound],
  ['Soy profesional', 'profesional', BriefcaseBusiness],
] as const
export default function Page() {
  const [tema, setTema] = useState<string>()
  const [highlight, setHighlight] = useState(false)
  const frame = useRef<number | null>(null)
  const highlightTimer = useRef<number | null>(null)
  function cancelHighlightWork() {
    if (frame.current !== null) window.cancelAnimationFrame(frame.current)
    if (highlightTimer.current !== null) window.clearTimeout(highlightTimer.current)
    frame.current = null
    highlightTimer.current = null
  }
  useEffect(() => cancelHighlightWork, [])
  function focusEntry(id?: string) {
    cancelHighlightWork()
    setTema(id === 'familiar' || id === 'profesional' ? 'tercero' : id)
    setHighlight(false)
    frame.current = requestAnimationFrame(() => {
      frame.current = null
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      document
        .getElementById('inicio-formulario')
        ?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' })
      if (!reducedMotion) {
        setHighlight(true)
        highlightTimer.current = window.setTimeout(() => {
          highlightTimer.current = null
          setHighlight(false)
        }, 1600)
      }
    })
  }
  const formHref = '/contratar/perfil' + (tema ? '?tema=' + tema : '')
  return (
    <>
      <ScrollStory formHref={formHref} highlight={highlight} />
      <section className="intents">
        <div className="wrap">
          <h2>¿En qué te podemos ayudar?</h2>
          <div className="tiles">
            {opciones.map(([label, id, Icon]) => (
              <button key={id} type="button" className="entry-link" onClick={() => focusEntry(id)}>
                <span>
                  <Icon size={28} />
                </span>
                {label}
                <ArrowUpRight size={20} />
              </button>
            ))}
          </div>
        </div>
      </section>
      <section className="wrap info" id="como">
        <Image width={800} height={450} src="/images/escritorio.webp" alt="" />
        <div className="stack">
          <h2>Cómo funciona</h2>
          <ol>
            <li>Contanos lo que sabés. Podés dejar datos en blanco.</li>
            <li>Revisá el cálculo y probá distintos escenarios.</li>
            <li>Prepará tu carpeta, imprimila o compartila.</li>
          </ol>
          <button className="btn" type="button" onClick={() => focusEntry()}>
            Revisar mi situación
          </button>
        </div>
      </section>
      <section className="narrow stack" id="preguntas">
        <h2>Preguntas frecuentes</h2>
        <details>
          <summary>¿Esto es un trámite oficial?</summary>Es una orientación independiente. Confirmá las condiciones
          con ANSES, tu caja o un profesional.
        </details>
        <details>
          <summary>¿Dónde quedan mis datos?</summary>El perfil se guarda en este navegador. Solo cuando enviás un
          mensaje se procesan la conversación y el perfil en el servidor y, si está activo, el proveedor de IA. No
          compartas datos identificatorios ni claves.
        </details>
        <details>
          <summary>¿Puedo preguntar sin completar el formulario?</summary>Sí, podés{' '}
          <a href="/consulta#chat">hablar con Anselmo</a> directamente.
        </details>
      </section>
    </>
  )
}
