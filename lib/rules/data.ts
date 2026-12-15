// Datos verificados (corpus knowledge/ del repo, PR #50, verificado el 2026-12-12).
// Si cambia una norma o un monto, se actualiza acá y en el corpus.

export type Fuente = { titulo: string; url: string }

export const FUENTES = {
  docente: { titulo: 'Ley 24.016, art. 3', url: 'https://www.argentina.gob.ar/normativa/nacional/ley-24016-415/texto' },
  certificacion: { titulo: 'Obtener la certificación de servicios', url: 'https://www.argentina.gob.ar/servicio/obtener-la-certificacion-de-servicios' },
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

/** Tabla de argentina.gob.ar "actividades especiales" (corpus regimenes/actividades-especiales.md). */

/**
 * REVISAR TIPO: en casos como la ley 24016 art.3 hay casos en que se computan anios dependiendo de la zona 
 * (por ejemplo, si fue en zona desfavorable, se computan 4 anios por cada tres de servicio). Mi propuesta:
 * 
 * {
    id: 'docente',
    nombre: 'Régimen docente',

    edad: {
      mujer: 57,
      varon: 60,
    },

    requisitos: {
      serviciosTotales: 25,
      serviciosAlFrenteDeAlumnos: 10,
      alternativaServiciosTotales: 30,
    },

    computoDiferencial: {
      aplicaA: [
        'escuelas de ubicación muy desfavorable',
        'escuelas de educación especial',
      ],
      aniosEfectivos: 3,
      aniosComputables: 4,
    },

    actividades: ['docente'],
    requiereRevisionHumana: true,
  }
 */

export type RegimenEspecial = {
  id: string
  nombre: string
  edad: { mujer: number | null; varon: number | null }
  servicios: string
  aniosServicios: number | null
  actividades: string[]
}

export const REGIMENES_ESPECIALES: RegimenEspecial[] = [
  {
    // TODO REVISIÓN HUMANA. Ley 24.016 art. 3 (FUENTES.docente).
    // 30/25 no se representa con un único número. Validar tiempo al frente y jurisdicción.
    id: 'docente',
    nombre: 'Régimen docente',
    edad: { mujer: 57, varon: 60 },
    servicios: '30 años de servicios (25 si 10 fueron al frente de alumnos)',
    aniosServicios: 30,
    actividades: ['docente'],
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
