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
  return (
    <>
      <ScrollStory />
      <section className="intents">
        <div className="wrap">
          <h2>¿En qué te podemos ayudar?</h2>
          <div className="tiles">
            {opciones.map(([label, id, Icon]) => (
              <a key={id} href={'/contratar/perfil?tema=' + id}>
                <span>
                  <Icon size={28} />
                </span>
                {label}
                <ArrowUpRight size={20} />
              </a>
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
          <a className="btn" href="/contratar/perfil">
            Revisar mi situación
          </a>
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
