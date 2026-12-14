import Image from 'next/image'
import { ArrowRight, CircleCheck, FolderOpen, ShieldCheck, Check } from 'lucide-react'
import { DemoSelector } from './demo-selector'

export function ScrollStory({ formHref, highlight }: { formHref: string; highlight: boolean }) {
  return (
    <section className="wrap hero">
      <div className="intro">
        <span className="tag">
          <span className="dot" />
          Beta gratuita
        </span>
        <h1>
          ¿Ya te podés jubilar?
          <br />
          <em>
            Averiguá qué te <span>falta.</span>
          </em>
        </h1>
        <p>Revisamos tu edad, tus aportes y tu actividad. Te llevás un plan con los pasos que podés dar.</p>
        <div className="actions">
          <a id="inicio-formulario" className={`btn entry-cta${highlight ? ' highlight' : ''}`} href={formHref}>
            Revisar mi situación <ArrowRight size={22} />
          </a>
          <DemoSelector />
        </div>
        <div className="assurances">
          <span>
            <CircleCheck />
            Sin registrarte
          </span>
          <span>
            <ShieldCheck />
            Sin claves
          </span>
        </div>
      </div>
      <div className="portrait" aria-hidden="true">
        <div className="sky" />
        <svg
          className="sun"
          viewBox="0 0 132 132"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        >
          {Array.from({ length: 24 }, (_, i) => (
            <path key={i} d={'M66 32V' + (i % 2 ? 18 : 5)} transform={'rotate(' + 15 * i + ' 66 66)'} />
          ))}
          <circle cx="66" cy="66" r="25" strokeWidth="3.5" />
        </svg>
        <div className="crop">
          <Image src="/images/dr-anselmo.png" alt="" width={864} height={1152} priority />
        </div>
        <svg className="sprig" viewBox="0 0 110 190" fill="#528875">
          <path
            d="M4 186Q76 120 76 26M43 141L97 98M54 122L42 72M12 174L88 145"
            fill="none"
            stroke="#37695d"
            strokeWidth="3"
          />
          <path d="M76 60Q61 28 87 2Q97 42 76 60M66 92Q21 72 36 36Q57 47 66 92M59 121Q66 70 108 65Q109 96 59 121M36 153Q0 130 13 95Q43 111 36 153M25 171Q55 124 103 135Q75 169 25 171" />
        </svg>
        <div className="preview">
          <strong>
            <FolderOpen size={26} fill="#ffdb91" color="#885714" />
            Tu carpeta previsional
          </strong>
          {['Cálculo de aportes', 'Documentación', 'Próximos pasos'].map((t) => (
            <span key={t}>
              <Check />
              {t}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
