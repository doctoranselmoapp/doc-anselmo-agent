import { useState } from 'react'
import { num, type Perfil } from '@/lib/profile'
import { anios } from '@/lib/rules/format'
import { evaluarRequisitosGenerales } from '@/lib/rules/engine'
import { desglose } from '@/lib/rules/scenarios'

export function ScenarioComparison({ p, confirmar }: { p: Perfil; confirmar: (p: Perfil) => void }) {
  const [edad, setEdad] = useState(String(p.edad ?? ''))
  const [aportes, setAportes] = useState(String(p.aniosAportes ?? '').replace('.', ','))
  const datos = { ...p, edad: num(edad, 16, 110, true), aniosAportes: num(aportes, 0, 60) }
  const r = evaluarRequisitosGenerales(datos)
  const error = !!((edad && datos.edad === undefined) || (aportes && datos.aniosAportes === undefined))
  return (
    <details className="no-print">
      <summary>Comparar opciones</summary>
      <div className="stack">
        <p>Cambiá los supuestos para simular otra situación. El perfil original se conserva hasta que confirmes.</p>
        <div className="grid2">
          <label>
            Edad supuesta
            <input
              aria-describedby="rangos"
              inputMode="numeric"
              value={edad}
              onChange={(e) => setEdad(e.target.value)}
            />
          </label>
          <label>
            Años de aportes supuestos
            <input
              aria-describedby="rangos"
              inputMode="decimal"
              value={aportes}
              onChange={(e) => setAportes(e.target.value)}
            />
          </label>
        </div>
        <p className={error ? 'error' : 'muted'} id="rangos">
          Usá una edad entera entre 16 y 110 y aportes entre 0 y 60 con hasta dos decimales.
        </p>
        <div className="notice" aria-live="polite">
          {error ? (
            'Revisá los valores.'
          ) : (
            <>
              <strong>Escenario hipotético · Edad pendiente de cubrir {anios(r.faltanAniosEdad)}</strong>
              {desglose(r).map((l) => (
                <p key={l}>{l}</p>
              ))}
            </>
          )}
        </div>
        <div className="actions">
          <button
            className="btn outline"
            onClick={() => {
              setEdad(String(p.edad ?? ''))
              setAportes(String(p.aniosAportes ?? '').replace('.', ','))
            }}
          >
            Restablecer
          </button>
          <button className="btn" disabled={error} onClick={() => confirmar(datos)}>
            {p.simulado ? 'Aplicar al caso simulado' : 'Confirmar y actualizar perfil'}
          </button>
        </div>
      </div>
    </details>
  )
}
