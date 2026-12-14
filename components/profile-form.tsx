'use client'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { ACTIVIDADES, CAJAS, OBJETIVOS, PROVINCIAS, ROLES, num, sanitizePerfil, type Perfil } from '@/lib/profile'
import { cargarCaso, guardarCaso } from '@/lib/storage'

function toggle<T>(xs: T[] = [], v: T) {
  return xs.includes(v) ? xs.filter((x) => x !== v) : [...xs, v]
}
const grupos = [...new Set(ACTIVIDADES.map((a) => a.grupo))]
const campos = { edad: [16, 110], aniosAportes: [0, 60], hijos: [0, 20] } as const
type Campo = keyof typeof campos
export function ProfileForm() {
  const router = useRouter()
  const [p, set] = useState<Perfil>({})
  const [paso, ir] = useState(1)
  const [val, values] = useState({ edad: '', aniosAportes: '', hijos: '' })
  const [unknown, noSe] = useState(false)
  const [error, invalid] = useState<Campo | null>(null)
  const [ready, listo] = useState(false)
  const [existente, anterior] = useState(false)
  const reemplazo = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const propio = !p.rol || p.rol === 'propio'
  const persona = propio ? 'tus' : 'sus'
  useEffect(() => {
    const tema = new URLSearchParams(location.search).get('tema')
    const original = cargarCaso()
    anterior(Object.keys(original).length > 0)
    const rolTema = tema === 'familiar' || tema === 'profesional' || tema === 'tercero' ? 'tercero' : undefined
    const cambia = !!rolTema && rolTema !== (original.rol ?? 'propio')
    const data: Perfil = cambia ? {} : original
    if (rolTema) data.rol = rolTema
    data.rol ??= 'propio'
    if (tema === 'aportes' || tema === 'especial' || tema === 'cajas')
      data.objetivos = [
        ...new Set([
          ...(data.objetivos ?? []),
          tema === 'aportes' ? ('completar_aportes' as const) : ('caja_profesional' as const),
        ]),
      ]
    set(data)
    values({
      edad: String(data.edad ?? ''),
      aniosAportes: String(data.aniosAportes ?? '').replace('.', ','),
      hijos: String(data.hijos ?? ''),
    })
    listo(true)
  }, [])
  function change(delta: number) {
    invalid(null)
    ir(paso + delta)
    requestAnimationFrame(() => title.current?.focus())
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    const next = { ...p }
    for (const k of Object.keys(campos) as Campo[]) {
      if (paso === 2 || (paso === 1) === (k === 'hijos')) continue
      const raw = unknown && k === 'aniosAportes' ? '' : val[k].trim()
      const n = num(raw, campos[k][0], campos[k][1], k !== 'aniosAportes')
      if (raw && n === undefined) {
        invalid(k)
        document.getElementById(k)?.focus()
        return
      }
      next[k] = n
    }
    set(next)
    if (paso < 3) return change(1)
    if (existente) reemplazo.current?.showModal()
    else guardar(next)
  }
  function guardar(next: Perfil) {
    reemplazo.current?.close()
    const saved = guardarCaso(sanitizePerfil(next))
    router.push(saved ? '/consulta' : '/consulta?temporal=1')
  }
  function field(k: Campo, label: string) {
    const [min, max] = campos[k]
    return (
      <div>
        <label htmlFor={k}>{label}</label>
        <input
          id={k}
          inputMode={k === 'aniosAportes' ? 'decimal' : 'numeric'}
          value={val[k]}
          disabled={k === 'aniosAportes' && unknown}
          aria-invalid={error === k}
          aria-describedby={error === k ? 'error-' + k : undefined}
          onChange={(e) => {
            values({ ...val, [k]: e.target.value })
            invalid(null)
          }}
        />
        {error === k && (
          <p className="error" id={'error-' + k} role="alert">
            Ingresá {k === 'aniosAportes' ? 'un número con hasta dos decimales' : 'un número entero'} entre {min} y{' '}
            {max}, o dejá el campo vacío.
          </p>
        )}
      </div>
    )
  }
  function check(label: string, id: string, checked: boolean, onChange: () => void) {
    return (
      <label key={id} className="choice">
        <input type="checkbox" checked={checked} onChange={onChange} />
        {label}
      </label>
    )
  }
  function situacion(k: 'pendientes' | 'sigueTrabajando' | 'exterior', label: string) {
    return (
      <label>
        {label}
        <select value={p[k] ?? 'nose'} onChange={(e) => set({ ...p, [k]: e.target.value })}>
          <option value="nose">No sé</option>
          <option value="si">Sí</option>
          <option value="no">No</option>
        </select>
      </label>
    )
  }
  if (!ready) return <p role="status">Preparando el formulario…</p>
  return (
    <form onSubmit={submit} className="stack" noValidate>
      <div className="between">
        <strong aria-live="polite">Paso {paso} de 3</strong>
        <a href="/consulta#chat">Ir al chat</a>
      </div>
      <progress aria-label="Avance del formulario" value={paso} max="3" />
      <h1 ref={title} tabIndex={-1}>
        {['Edad y aportes', 'Trabajo y cajas', 'Otros datos útiles'][paso - 1]}
      </h1>
      <p>
        Si no sabés un dato, dejalo en blanco.{' '}
        {propio
          ? 'Completá tu situación.'
          : 'Completá los datos de la persona por la que consultás.'}
      </p>
      {existente && paso === 1 && (
        <p className="notice">
          Hay un perfil guardado. Podés <a href="/consulta">volver al caso</a> o{' '}
          <button
            className="link"
            type="button"
            onClick={() => {
              set({ rol: p.rol })
              values({ edad: '', aniosAportes: '', hijos: '' })
              noSe(false)
              invalid(null)
            }}
          >
            completar desde cero
          </button>
          . Antes de reemplazarlo te vamos a pedir confirmación.
        </p>
      )}
      <div className="panel stack">
        {paso === 1 && (
          <>
            <fieldset>
              <legend>¿Para quién es la consulta?</legend>
              <div className="choices">
                {Object.entries(ROLES).map(([k, v]) => (
                  <label key={k} className="choice">
                    <input
                      type="radio"
                      name="rol"
                      checked={p.rol === k}
                      onChange={() => set({ ...p, rol: k as Perfil['rol'] })}
                    />
                    {v}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid3 profile-basics">
              {field('edad', propio ? '¿Cuántos años tenés?' : '¿Cuántos años tiene?')}
              <label>
                Sexo registrado
                <select value={p.sexo ?? ''} onChange={(e) => set({ ...p, sexo: e.target.value as Perfil['sexo'] })}>
                  <option value="">A confirmar</option>
                  <option value="mujer">Mujer</option>
                  <option value="varon">Varón</option>
                  <option value="x">X</option>
                </select>
              </label>
              {field('aniosAportes', 'Años de aportes aproximados')}
            </div>
            <p className="muted">
              Podés usar coma para los decimales. Si hubo trabajos simultáneos, contá esos meses una sola vez.
            </p>
            {check(propio ? 'No sé cuántos aportes tengo' : 'No sé cuántos aportes tiene', 'nose', unknown, () =>
              noSe(!unknown),
            )}
          </>
        )}
        {paso === 2 && (
          <>
            <fieldset className="stack">
              <legend>¿Cuáles fueron {persona} actividades?</legend>
              {grupos.map((g) => {
                const acts = ACTIVIDADES.filter((a) => a.grupo === g)
                const selected = acts.filter((a) => p.actividades?.includes(a.id))
                return (
                  <details key={g}>
                    <summary>
                      {g}
                      {selected.length ? ' (' + selected.length + ')' : ''}
                    </summary>
                    {acts.map((a) =>
                      check(a.label, a.id, !!p.actividades?.includes(a.id), () =>
                        set({ ...p, actividades: toggle(p.actividades, a.id) }),
                      ),
                    )}
                  </details>
                )
              })}
            </fieldset>
            <fieldset>
              <legend>¿Qué cajas recibieron aportes?</legend>
              <div className="choices">
                {CAJAS.map((c) =>
                  check(c, c, !!p.cajas?.includes(c), () => set({ ...p, cajas: toggle(p.cajas, c) })),
                )}
              </div>
            </fieldset>
            <p className="muted">Podés marcar varias. No sumamos los períodos por caja.</p>
            <details>
              <summary>Agregar jurisdicciones de los aportes</summary>
              {PROVINCIAS.map((c) =>
                check(c, c, !!p.jurisdicciones?.includes(c), () =>
                  set({ ...p, jurisdicciones: toggle(p.jurisdicciones, c) }),
                ),
              )}
            </details>
            {!!p.jurisdicciones?.length && (
              <div className="selected-jurisdictions" aria-label="Jurisdicciones seleccionadas">
                {p.jurisdicciones.map((c) => (
                  <span className="chip" key={c}>
                    {c}
                    <button
                      type="button"
                      aria-label={'Eliminar ' + c}
                      onClick={() => set({ ...p, jurisdicciones: p.jurisdicciones?.filter((x) => x !== c) })}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
            <label>
              Residencia actual
              <select value={p.provincia ?? ''} onChange={(e) => set({ ...p, provincia: e.target.value })}>
                <option value="">A confirmar</option>
                {PROVINCIAS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          </>
        )}
        {paso === 3 && (
          <>
            {(p.sexo !== 'varon' || val.hijos !== '') &&
              field('hijos', propio ? '¿Cuántos hijos tenés?' : '¿Cuántos hijos tiene?')}
            {situacion('pendientes', '¿Hay períodos pendientes de acreditar?')}
            {!p.cajas?.includes('Exterior') &&
              !p.actividades?.includes('aportes_exterior') &&
              situacion('exterior', '¿Hay aportes en el exterior?')}
            {situacion('sigueTrabajando', propio ? '¿Seguís trabajando?' : '¿Sigue trabajando?')}
            <fieldset>
              <legend>¿Qué querés resolver?</legend>
              {OBJETIVOS.map((o) =>
                check(o.label, o.id, !!p.objetivos?.includes(o.id), () =>
                  set({ ...p, objetivos: toggle(p.objetivos, o.id) }),
                ),
              )}
            </fieldset>
            <label>
              Detalle opcional para el chat
              <textarea
                rows={3}
                maxLength={500}
                value={p.detalle ?? ''}
                onChange={(e) => set({ ...p, detalle: e.target.value })}
              />
            </label>
          </>
        )}
      </div>
      <p className="muted">
        No incluyas nombres, DNI, CUIL ni claves. Al terminar guardamos el perfil en este navegador. Solo se comparte
        con el servidor y, si está activo, el proveedor de IA cuando enviás un mensaje.
      </p>
      <div className="between">
        {paso === 1 ? (
          <a href="/">Volver al inicio</a>
        ) : (
          <button type="button" className="btn outline" onClick={() => change(-1)}>
            <ArrowLeft />
            Volver
          </button>
        )}
        <button className="btn" type="submit">
          {paso === 3 ? (p.rol === 'tercero' ? 'Ver el mapa jubilatorio' : 'Ver mi mapa jubilatorio') : 'Continuar'}
          <ArrowRight />
        </button>
      </div>
      <dialog ref={reemplazo} aria-labelledby="sustituir">
        <div className="stack">
          <h2 id="sustituir">¿Guardar estos datos?</h2>
          <p>Van a reemplazar el perfil que está guardado en este navegador.</p>
          <div className="actions">
            <button className="btn outline" type="button" onClick={() => reemplazo.current?.close()}>
              Cancelar
            </button>
            <button className="btn" type="button" onClick={() => guardar(p)}>
              Guardar y ver el mapa
            </button>
          </div>
        </div>
      </dialog>
    </form>
  )
}
