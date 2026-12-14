// Perfil que la persona completa para la orientación. Se guarda solo en
// el navegador (localStorage) y viaja con cada consulta. No hay base de datos.

export const PROFILE_STORAGE_KEY = 'anselmo:perfil:v1'
export const SESSION_STORAGE_KEY = 'anselmo:session:v1'

export type Sexo = 'mujer' | 'varon' | 'x'

export const ACTIVIDADES = [
  { id: 'relacion_dependencia', label: 'Empleado/a en relación de dependencia (sector privado)', grupo: 'Trabajo' },
  { id: 'autonomo', label: 'Autónomo/a', grupo: 'Trabajo' },
  { id: 'monotributo', label: 'Monotributista', grupo: 'Trabajo' },
  { id: 'casas_particulares', label: 'Personal de casas particulares', grupo: 'Trabajo' },
  { id: 'trabajador_rural', label: 'Trabajador/a rural', grupo: 'Trabajo' },
  { id: 'construccion', label: 'Construcción', grupo: 'Trabajo' },
  { id: 'diferencial', label: 'Tareas diferenciales, penosas o insalubres', grupo: 'Trabajo' },
  { id: 'docente', label: 'Docente (inicial, primaria o secundaria)', grupo: 'Educación y ciencia' },
  { id: 'docente_universitario', label: 'Docente universitario/a', grupo: 'Educación y ciencia' },
  { id: 'investigador', label: 'Investigador/a científico/a', grupo: 'Educación y ciencia' },
  { id: 'empleado_publico_nacional', label: 'Empleado/a público/a nacional', grupo: 'Sector público' },
  { id: 'empleado_publico_provincial', label: 'Empleado/a público/a provincial', grupo: 'Sector público' },
  { id: 'empleado_publico_municipal', label: 'Empleado/a público/a municipal', grupo: 'Sector público' },
  { id: 'fuerzas_seguridad', label: 'Fuerzas armadas o de seguridad', grupo: 'Sector público' },
  { id: 'profesional_abogado', label: 'Abogado/a (con caja profesional)', grupo: 'Profesionales con caja' },
  { id: 'profesional_escribano', label: 'Escribano/a (con caja profesional)', grupo: 'Profesionales con caja' },
  { id: 'profesional_medico', label: 'Médico/a (con caja profesional)', grupo: 'Profesionales con caja' },
  {
    id: 'profesional_ingeniero_arquitecto',
    label: 'Ingeniero/a o arquitecto/a (con caja profesional)',
    grupo: 'Profesionales con caja',
  },
  { id: 'profesional_contador', label: 'Contador/a (con caja profesional)', grupo: 'Profesionales con caja' },
  { id: 'profesional_otro', label: 'Otra profesión con caja o colegio', grupo: 'Profesionales con caja' },
  { id: 'aportes_exterior', label: 'Aportes en el exterior', grupo: 'Otros' },
  { id: 'otro', label: 'Otra actividad', grupo: 'Otros' },
] as const

export type ActividadId = (typeof ACTIVIDADES)[number]['id']

export const PROVINCIAS = [
  'Ciudad Autónoma de Buenos Aires',
  'Buenos Aires',
  'Catamarca',
  'Chaco',
  'Chubut',
  'Córdoba',
  'Corrientes',
  'Entre Ríos',
  'Formosa',
  'Jujuy',
  'La Pampa',
  'La Rioja',
  'Mendoza',
  'Misiones',
  'Neuquén',
  'Río Negro',
  'Salta',
  'San Juan',
  'San Luis',
  'Santa Cruz',
  'Santa Fe',
  'Santiago del Estero',
  'Tierra del Fuego',
  'Tucumán',
] as const

export const OBJETIVOS = [
  { id: 'saber_si_puedo', label: 'Saber si ya se cumple la edad' },
  { id: 'cuanto_falta', label: 'Saber cuánto falta' },
  { id: 'completar_aportes', label: 'Completar aportes faltantes' },
  { id: 'caja_profesional', label: 'Entender la caja o régimen especial' },
  { id: 'seguir_trabajando', label: 'Jubilarse y seguir trabajando' },
  { id: 'puam', label: 'Saber si corresponde la PUAM' },
  { id: 'papeles', label: 'Saber qué papeles juntar y dónde ir' },
] as const

export type ObjetivoId = (typeof OBJETIVOS)[number]['id']

export const CAJAS = ['ANSES', 'Provincial', 'Municipal', 'Profesional', 'Exterior', 'Otra'] as const
export const ROLES = { propio: 'Para mí', tercero: 'Para un tercero/familiar' }
export type Perfil = {
  rol?: keyof typeof ROLES
  cajas?: (typeof CAJAS)[number][]
  jurisdicciones?: (typeof PROVINCIAS)[number][]
  pendientes?: 'si' | 'no' | 'nose'
  exterior?: 'si' | 'no' | 'nose'
  simulado?: boolean
  edad?: number
  sexo?: Sexo
  provincia?: string
  actividades?: ActividadId[]
  aniosAportes?: number
  sigueTrabajando?: 'si' | 'no' | 'nose'
  hijos?: number
  objetivos?: ObjetivoId[]
  /** Detalle opcional. No modifica el cálculo. */
  detalle?: string
}

const ACTIVIDAD_IDS = new Set<string>(ACTIVIDADES.map((a) => a.id))
const OBJETIVO_IDS = new Set<string>(OBJETIVOS.map((o) => o.id))

export function num(value: unknown, min: number, max: number, entero = false): number | undefined {
  if (typeof value === 'string' && !/^\d+(?:[.,]\d{1,2})?$/.test(value.trim())) return undefined
  const n = typeof value === 'string' ? Number(value.replace(',', '.')) : value
  if (typeof n !== 'number' || !Number.isFinite(n)) return undefined
  if (n < min || n > max) return undefined
  return entero && !Number.isInteger(n) ? undefined : n
}

/** Valida y limpia un perfil que viene del navegador. Nunca tira error. */
export function sanitizePerfil(raw: unknown): Perfil {
  if (!raw || typeof raw !== 'object') return {}
  const r = raw as Record<string, unknown>
  const perfil: Perfil = {}
  if (r.rol === 'propio') perfil.rol = 'propio'
  if (r.rol === 'tercero' || r.rol === 'familiar' || r.rol === 'profesional') perfil.rol = 'tercero'
  if (r.simulado === true) perfil.simulado = true
  for (const k of ['pendientes', 'exterior'] as const) {
    if (r[k] === 'si' || r[k] === 'no' || r[k] === 'nose') perfil[k] = r[k]
  }
  if (Array.isArray(r.cajas)) perfil.cajas = CAJAS.filter((c) => (r.cajas as unknown[]).includes(c))
  if (Array.isArray(r.jurisdicciones))
    perfil.jurisdicciones = PROVINCIAS.filter((c) => (r.jurisdicciones as unknown[]).includes(c))
  const edad = num(r.edad, 16, 110, true)
  if (edad !== undefined) perfil.edad = Math.floor(edad)
  if (r.sexo === 'mujer' || r.sexo === 'varon' || r.sexo === 'x') perfil.sexo = r.sexo
  if (typeof r.provincia === 'string' && (PROVINCIAS as readonly string[]).includes(r.provincia))
    perfil.provincia = r.provincia
  if (Array.isArray(r.actividades)) {
    perfil.actividades = Array.from(
      new Set(r.actividades.filter((a): a is ActividadId => typeof a === 'string' && ACTIVIDAD_IDS.has(a))),
    )
  }
  const aportes = num(r.aniosAportes, 0, 60)
  if (aportes !== undefined) perfil.aniosAportes = aportes
  if (r.sigueTrabajando === 'si' || r.sigueTrabajando === 'no' || r.sigueTrabajando === 'nose')
    perfil.sigueTrabajando = r.sigueTrabajando
  const hijos = num(r.hijos, 0, 20, true)
  if (hijos !== undefined) perfil.hijos = Math.floor(hijos)
  if (Array.isArray(r.objetivos)) {
    perfil.objetivos = Array.from(
      new Set(r.objetivos.filter((o): o is ObjetivoId => typeof o === 'string' && OBJETIVO_IDS.has(o))),
    )
  }
  if (perfil.cajas?.includes('Exterior') || perfil.actividades?.includes('aportes_exterior')) perfil.exterior = 'si'
  if (typeof r.detalle === 'string' && r.detalle.trim()) perfil.detalle = r.detalle.trim().slice(0, 500)
  return perfil
}

export function actividadLabel(id: ActividadId): string {
  return ACTIVIDADES.find((a) => a.id === id)?.label ?? id
}

export function sexoLabel(sexo: Sexo | undefined): string | undefined {
  if (sexo === 'mujer') return 'mujer'
  if (sexo === 'varon') return 'varón'
  if (sexo === 'x') return 'X (no binario en el DNI)'
  return undefined
}

/** Resumen corto del perfil, en texto, para el modelo y la pantalla. */
export function describePerfil(perfil: Perfil): string {
  const parts: string[] = []
  if (perfil.simulado) parts.push('Caso simulado')
  if (perfil.rol) parts.push(ROLES[perfil.rol])
  if (perfil.cajas?.length) parts.push('Cajas ' + perfil.cajas.join(', '))
  if (perfil.jurisdicciones?.length) parts.push('Aportes en ' + perfil.jurisdicciones.join(', '))
  for (const k of ['pendientes', 'exterior'] as const)
    if (perfil[k])
      parts.push(
        (k === 'pendientes' ? 'Períodos pendientes' : 'Exterior') +
          ' (' +
          (perfil[k] === 'si' ? 'sí' : perfil[k] === 'no' ? 'no' : 'a confirmar') +
          ')',
      )
  if (perfil.edad !== undefined) parts.push(perfil.edad + ' años')
  const sexo = sexoLabel(perfil.sexo)
  if (sexo) parts.push('sexo registrado: ' + sexo)
  if (perfil.provincia) parts.push('vive en ' + perfil.provincia)
  if (perfil.actividades?.length) parts.push('actividad: ' + perfil.actividades.map(actividadLabel).join(', '))
  if (perfil.aniosAportes !== undefined)
    parts.push('unos ' + perfil.aniosAportes.toLocaleString('es-AR') + ' años de aportes (aproximado)')
  if (perfil.sigueTrabajando)
    parts.push(
      perfil.sigueTrabajando === 'si'
        ? 'sigue trabajando'
        : perfil.sigueTrabajando === 'no'
          ? 'no trabaja ahora'
          : 'no sabe si sigue trabajando',
    )
  if (perfil.hijos !== undefined)
    parts.push(perfil.hijos === 0 ? 'sin hijos' : perfil.hijos + (perfil.hijos === 1 ? ' hijo' : ' hijos'))
  if (perfil.objetivos?.length)
    parts.push('quiere: ' + perfil.objetivos.map((o) => OBJETIVOS.find((x) => x.id === o)?.label ?? o).join(', '))
  if (perfil.detalle) parts.push('detalle: ' + perfil.detalle)
  return parts.join(' · ')
}

/** Palabras del perfil para priorizar documentos en la búsqueda. */
export function perfilKeywords(perfil: Perfil): string[] {
  const words: string[] = []
  for (const a of perfil.actividades ?? []) {
    words.push(a.replace(/_/g, ' '))
    if (a.startsWith('profesional_')) words.push('caja profesional', a.replace('profesional_', ''))
    if (a.startsWith('empleado_publico')) words.push('empleado publico', 'caja provincial')
    if (a === 'docente' || a === 'docente_universitario') words.push('docente')
  }
  return words
}
