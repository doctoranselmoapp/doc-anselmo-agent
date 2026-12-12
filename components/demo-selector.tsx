'use client'
import { useRef } from 'react'
import { FileText, ArrowRight, X } from 'lucide-react'
import { casos } from '@/lib/demo-cases'
export function DemoSelector() {
  const ref = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button type="button" className="btn outline" onClick={() => ref.current?.showModal()}>
        <FileText size={21} />
        Ver un ejemplo simulado
      </button>
      <dialog ref={ref} aria-labelledby="ejemplos">
        <div className="stack">
          <div className="between">
            <h2 id="ejemplos">Elegí un caso simulado</h2>
            <button className="letter" aria-label="Cerrar" onClick={() => ref.current?.close()}>
              <X />
            </button>
          </div>
          <p>Podés volver a tu caso sin perder los datos guardados.</p>
          {Object.entries(casos).map(([id, c]) => (
            <a className="btn outline" key={id} href={'/consulta?ejemplo=' + id}>
              {c.titulo}
              <ArrowRight />
            </a>
          ))}
        </div>
      </dialog>
    </>
  )
}
