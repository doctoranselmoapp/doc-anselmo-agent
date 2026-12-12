'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import {
  ACTIVIDADES,
  OBJETIVOS,
  PROFILE_STORAGE_KEY,
  PROVINCIAS,
  SESSION_STORAGE_KEY,
  sanitizePerfil,
  type ActividadId,
  type ObjetivoId,
  type Perfil,
} from '@/lib/profile'

const field = 'h-14 w-full rounded-xl border-2 border-input bg-card px-4 text-lg text-foreground outline-none focus-visible:border-celeste focus-visible:ring-3 focus-visible:ring-ring/40'
const labelCls = 'text-lg font-medium'

export function loadPerfil(): Perfil {
  try {
    return sanitizePerfil(JSON.parse(localStorage.getItem(PROFILE_STORAGE_KEY) ?? 'null'))
  } catch {
    return {}
  }
}

export function ProfileForm() {
  const router = useRouter()
  const [perfil, setPerfil] = useState<Perfil>({})
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setPerfil(loadPerfil())
    const sessionId = new URLSearchParams(window.location.search).get('session_id')
    if (sessionId) sessionStorage.setItem(SESSION_STORAGE_KEY, sessionId)
  }, [])

  function update<K extends keyof Perfil>(key: K, value: Perfil[K]) {
    setPerfil(prev => ({ ...prev, [key]: value }))
  }

  function toggle<T extends string>(list: T[] | undefined, value: T): T[] {
    const set = new Set(list ?? [])
    if (set.has(value)) set.delete(value)
    else set.add(value)
    return [...set]
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const clean = sanitizePerfil(perfil)
    if (clean.edad === undefined || !clean.sexo) {
      setError('Necesito tu edad (en números) y el sexo que figura en tu DNI para calcular.')
      return
    }
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(clean))
    router.push('/consulta')
  }

  const grupos = Array.from(new Set(ACTIVIDADES.map(a => a.grupo)))

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-8 rounded-3xl border border-border bg-card p-6 md:p-9" noValidate>
      <div className="grid gap-6 md:grid-cols-2">
        <label className="flex flex-col gap-2">
          <span className={labelCls}>
            Edad <span className="text-muted-foreground">(obligatorio)</span>
          </span>
          <input
            className={field}
            inputMode="numeric"
            name="edad"
            placeholder="Ej.: 61"
            value={perfil.edad ?? ''}
            onChange={e => update('edad', e.target.value === '' ? undefined : Number(e.target.value.replace(/\D/g, '')))}
          />
        </label>
        <fieldset className="flex flex-col gap-2">
          <legend className={labelCls + ' mb-2'}>
            Sexo en el DNI <span className="text-muted-foreground">(obligatorio)</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['mujer', 'Mujer'],
                ['varon', 'Varón'],
                ['x', 'X'],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className={'flex h-14 min-w-24 flex-1 cursor-pointer items-center justify-center rounded-xl border-2 px-4 text-lg ' + (perfil.sexo === value ? 'border-foreground bg-foreground text-background' : 'border-input bg-card')}>
                <input type="radio" name="sexo" value={value} className="sr-only" checked={perfil.sexo === value} onChange={() => update('sexo', value)} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <label className="flex flex-col gap-2">
          <span className={labelCls}>Provincia donde vivís</span>
          <select className={field} value={perfil.provincia ?? ''} onChange={e => update('provincia', e.target.value || undefined)}>
            <option value="">Elegí una provincia</option>
            {PROVINCIAS.map(p => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-2">
          <span className={labelCls}>Años de aportes (aproximado)</span>
          <input
            className={field}
            inputMode="numeric"
            placeholder="Ej.: 27"
            value={perfil.aniosAportes ?? ''}
            onChange={e => update('aniosAportes', e.target.value === '' ? undefined : Number(e.target.value.replace(/[^\d]/g, '')))}
          />
        </label>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <fieldset className="flex flex-col gap-2">
          <legend className={labelCls + ' mb-2'}>¿Seguís trabajando?</legend>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['si', 'Sí'],
                ['no', 'No'],
                ['nose', 'No sé'],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className={'flex h-14 min-w-20 flex-1 cursor-pointer items-center justify-center rounded-xl border-2 px-3 text-lg ' + (perfil.sigueTrabajando === value ? 'border-foreground bg-foreground text-background' : 'border-input bg-card')}>
                <input type="radio" name="trabaja" value={value} className="sr-only" checked={perfil.sigueTrabajando === value} onChange={() => update('sigueTrabajando', value)} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex flex-col gap-2">
          <span className={labelCls}>Cantidad de hijos (cuenta para tareas de cuidado)</span>
          <input
            className={field}
            inputMode="numeric"
            placeholder="Ej.: 2"
            value={perfil.hijos ?? ''}
            onChange={e => update('hijos', e.target.value === '' ? undefined : Number(e.target.value.replace(/\D/g, '')))}
          />
        </label>
      </div>

      <fieldset className="flex flex-col gap-4">
        <legend className={labelCls + ' mb-1'}>¿En qué trabajaste? Marcá todo lo que corresponda</legend>
        {grupos.map(grupo => (
          <div key={grupo} className="flex flex-col gap-2">
            <p className="text-base font-medium text-muted-foreground">{grupo}</p>
            <div className="grid gap-2 md:grid-cols-2">
              {ACTIVIDADES.filter(a => a.grupo === grupo).map(a => {
                const checked = perfil.actividades?.includes(a.id) ?? false
                return (
                  <label key={a.id} className={'flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-3 text-lg leading-snug ' + (checked ? 'border-foreground bg-secondary' : 'border-input bg-card')}>
                    <input
                      type="checkbox"
                      className="size-6 shrink-0 accent-foreground"
                      checked={checked}
                      onChange={() => update('actividades', toggle<ActividadId>(perfil.actividades, a.id))}
                    />
                    {a.label}
                  </label>
                )
              })}
            </div>
          </div>
        ))}
      </fieldset>

      <label className="flex flex-col gap-2">
        <span className={labelCls}>Algo más que quieras contar (opcional)</span>
        <textarea
          className={field + ' h-auto min-h-28 py-3'}
          placeholder="Ej.: 22 años frente a curso en escuelas de la provincia y 5 años en comercio."
          value={perfil.detalle ?? ''}
          onChange={e => update('detalle', e.target.value || undefined)}
        />
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className={labelCls + ' mb-2'}>¿Qué querés resolver?</legend>
        <div className="grid gap-2 md:grid-cols-2">
          {OBJETIVOS.map(o => {
            const checked = perfil.objetivos?.includes(o.id) ?? false
            return (
              <label key={o.id} className={'flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-3 text-lg ' + (checked ? 'border-foreground bg-secondary' : 'border-input bg-card')}>
                <input type="checkbox" className="size-6 shrink-0 accent-foreground" checked={checked} onChange={() => update('objetivos', toggle<ObjetivoId>(perfil.objetivos, o.id))} />
                {o.label}
              </label>
            )
          })}
        </div>
      </fieldset>

      {error ? (
        <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-lg text-destructive">
          {error}
        </p>
      ) : null}

      <Button type="submit" size="lg" className="h-14 w-full text-lg">
        Empezar la consulta
      </Button>
      <p className="text-base text-muted-foreground">Tus datos quedan guardados solo en este dispositivo. No pedimos DNI, CUIL ni claves.</p>
    </form>
  )
}
