// Datos verificados (corpus knowledge/ del repo, PR #50, verificado el 2026-12-12).
// Si cambia una norma o un monto, se actualiza acá y en el corpus.

export type Fuente = { titulo: string; url: string }

export const FUENTES = {
  ley24241: {
    titulo: 'Ley 24.241, art. 19 (texto actualizado)',
    url: 'https://www.argentina.gob.ar/normativa/nacional/ley-24241-639/actualizacion',
  },
  tramiteDependencia: {
    titulo: 'Tramitar la jubilación como trabajador en relación de dependencia (argentina.gob.ar)',
    url: 'https://www.argentina.gob.ar/servicio/tramitar-la-jubilacion-como-trabajador-en-relacion-de-dependencia',
  },
  comoIniciar: {
    titulo: 'ANSES: cómo iniciar mi jubilación',
    url: 'https://www.anses.gob.ar/jubilaciones-y-pensiones/como-iniciar-mi-jubilacion',
  },
  puam: {
    titulo: 'Ley 27.260: PUAM (texto actualizado)',
    url: 'https://www.argentina.gob.ar/normativa/nacional/ley-27260-263691/actualizacion',
  },
  puamTramite: {
    titulo: 'Tramitar la PUAM (argentina.gob.ar)',
    url: 'https://www.argentina.gob.ar/servicio/tramitar-la-pension-universal-para-adulto-mayor-puam',
  },
  moratorias: {
    titulo: 'ANSES: moratorias previsionales',
    url: 'https://www.anses.gob.ar/jubilaciones-y-pensiones/regimenes-jubilatorios/moratorias-previsionales',
  },
  res76: {
    titulo: 'Res. ANSES 76/2023 (cierre de la moratoria Ley 27.705)',
    url: 'https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-76-2023-381881/texto',
  },
  tareasCuidado: {
    titulo: 'Reconocimiento de aportes por tareas de cuidado (argentina.gob.ar)',
    url: 'https://www.argentina.gob.ar/servicio/tramitar-el-reconocimiento-de-aportes-por-tareas-de-cuidado',
  },
  actividadesEspeciales: {
    titulo: 'Jubilación por actividades especiales (argentina.gob.ar)',
    url: 'https://www.argentina.gob.ar/servicio/obtener-una-jubilacion-por-actividades-especiales',
  },
  docente: { titulo: 'Ley 24.016, art. 3', url: 'https://www.argentina.gob.ar/normativa/nacional/ley-24016-415/texto' },
  decreto137: {
    titulo: 'Decreto 137/2005 (régimen especial docente)',
    url: 'https://www.argentina.gob.ar/normativa/nacional/decreto-137-2005-103976/texto',
  },
  montos: {
    titulo: 'Res. ANSES 327/2026 (Boletín Oficial, 01/12/2026)',
    url: 'https://www.boletinoficial.gob.ar/detalleAviso/primera/351086/20261201',
  },
} as const satisfies Record<string, Fuente>

export const REGIMEN_GENERAL = {
  edadMinima: { mujer: 60, varon: 65 },
  aniosAportes: 30,
  /** 2 años de edad excedente compensan 1 año de aportes faltante. */
  compensacionEdadPorAporte: 2,
} as const

export const PUAM = { edad: 65, porcentajeHaberMinimo: 80 } as const

export const MONTOS = {
  vigencia: 'diciembre de 2026',
  norma: 'Res. ANSES 327/2026',
  haberMinimo: 453796.7,
  haberMaximo: 3053622.04,
  pbu: 207591.27,
  puam: 363037.36,
} as const

export const MORATORIAS = {
  ley24476: { vigente: true, periodos: 'de 1955 a septiembre de 1993' },
  ley27705: { vigente: false, cierre: '23/03/2025' },
} as const

/** Regla de años de servicios con alternativa según el tiempo al frente de alumnos (Ley 24.016, art. 3 inc. b). */
export type ReglaServicios = {
  /** Años de servicios exigidos cuando se cumple alFrenteDeAlumnos. */
  totales: number
  /** Años mínimos al frente de alumnos (continuos o discontinuos). */
  alFrenteDeAlumnos: number
  /** Años de servicios exigidos si hubo menos tiempo al frente de alumnos. */
  totalesSiFrenteMenor: number
  /** Art. 3 párr. 3: servicios docentes por debajo de lo exigido, con mínimo de 10 años, mezclados con otros servicios: prorrateo. */
  prorrateo?: boolean
  /** Art. 3 párr. 4: se acumulan servicios docentes provinciales, municipales o privados reconocidos, con mínimo de 10 años. */
  acumulaServiciosDocentes?: boolean
}

/** Cómputo diferencial: cada aniosEfectivos años de servicio efectivo cuentan como aniosComputables. */
export type ComputoDiferencial = {
  aplicaA: string[]
  aniosEfectivos: number
  aniosComputables: number
}

/** Tabla de argentina.gob.ar "actividades especiales" (corpus regimenes/actividades-especiales.md). */
export type RegimenEspecial = {
  id: string
  nombre: string
  edad: { mujer: number | null; varon: number | null }
  servicios: string
  aniosServicios: number | null
  actividades: string[]
  /** Opcionales (PR #89): si faltan, el régimen se evalúa como antes. */
  regla?: ReglaServicios
  computoDiferencial?: ComputoDiferencial
  /** Si es true, el motor solo informa requisitos y no dictamina elegibilidad. Por defecto: false. */
  requiereRevisionHumana?: boolean
}

export const REGIMENES_ESPECIALES: RegimenEspecial[] = [
  {
    id: 'docente',
    nombre: 'Régimen docente',
    edad: { mujer: 57, varon: 60 },
    servicios: '30 años de servicios (25 si 10 fueron al frente de alumnos)',
    aniosServicios: 30,
    actividades: ['docente'],
    // Ley 24.016, art. 3 (propuesta de Leandro en el PR #89).
    regla: {
      totales: 25,
      alFrenteDeAlumnos: 10,
      totalesSiFrenteMenor: 30,
      prorrateo: true,
      acumulaServiciosDocentes: true,
    },
    computoDiferencial: {
      aplicaA: ['escuelas de ubicación muy desfavorable', 'escuelas de educación especial'],
      aniosEfectivos: 3,
      aniosComputables: 4,
    },
    requiereRevisionHumana: true,
  },
  {
    id: 'rural',
    nombre: 'Trabajadores agrarios',
    edad: { mujer: 57, varon: 57 },
    servicios: '25 años con aportes en la actividad',
    aniosServicios: 25,
    actividades: ['trabajador_rural'],
  },
  {
    id: 'casas_particulares',
    nombre: 'Personal de casas particulares',
    edad: { mujer: 60, varon: 65 },
    servicios: '30 años de aportes',
    aniosServicios: 30,
    actividades: ['casas_particulares'],
  },
  {
    id: 'investigador',
    nombre: 'Investigadores científicos',
    edad: { mujer: 60, varon: 65 },
    servicios: '30 años (15 continuos o 20 discontinuos en la actividad)',
    aniosServicios: 30,
    actividades: ['investigador'],
  },
  {
    id: 'fuerzas',
    nombre: 'Policía, militares, Prefectura, Gendarmería',
    edad: { mujer: 60, varon: 65 },
    servicios: '30 años de servicios',
    aniosServicios: 30,
    actividades: ['fuerzas_seguridad'],
  },
]

/**
 * Años computables a partir de años efectivos. Si se pasa un cómputo diferencial y el servicio
 * fue en una de las situaciones que lo habilitan, aplica la proporción (4 por cada 3 en el
 * régimen docente, Ley 24.016 art. 3). Si no, devuelve los años efectivos.
 */
export function computarServicios(
  aniosEfectivos: number,
  diferencial?: ComputoDiferencial,
  aplicaDiferencial = true,
): number {
  if (!diferencial || !aplicaDiferencial || diferencial.aniosEfectivos <= 0) return aniosEfectivos
  return Math.round(((aniosEfectivos * diferencial.aniosComputables) / diferencial.aniosEfectivos) * 100) / 100
}
