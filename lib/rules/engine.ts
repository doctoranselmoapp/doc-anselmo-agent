// Motor de reglas determinístico (régimen general de la Ley 24.241 y
// alternativas verificadas). No usa IA: los números salen de lib/rules/data.ts.
import { anios, diferencia } from './format'
import { escenario } from './scenarios'
import type { Perfil } from '../profile'
import {
  FUENTES,
  MONTOS,
  MORATORIAS,
  PUAM,
  REGIMEN_GENERAL,
  REGIMENES_ESPECIALES,
  type Fuente,
} from '@/lib/rules/data'

export type EntradaReglas = Omit<Perfil, 'actividades'> & { actividades?: string[] }

export type Alternativa = { id: string; titulo: string; detalle: string; fuente: Fuente }

export type EvaluacionEspecial = {
  id: string
  nombre: string
  requisitos: string
  edadMinima: number | null
  cumpleEdad: boolean | null
  /** Solo si los años del perfil corresponden a la actividad (el motor no lo sabe). */
  nota: string
  fuente: Fuente
}

export type ResultadoReglas = {
  regimen: 'general'
  estado: 'cumple' | 'falta_edad' | 'faltan_aportes' | 'faltan_edad_y_aportes' | 'datos_insuficientes'
  resumen: string
  alcance: string
  aportesDeclarados: number | null
  diferenciaInicial: number | null
  escenarios: ReturnType<typeof escenario>[]
  datosFaltantes: string[]
  edadMinima: number | null
  aportesRequeridos: number
  faltanAniosEdad: number | null
  compensacionAnios: number | null
  faltanAniosAportes: number | null
  tareasDeCuidado: { aplica: boolean; aniosEstimados: number; nota: string } | null
  alternativas: Alternativa[]
  regimenesEspeciales: EvaluacionEspecial[]
  advertencias: string[]
  montos: typeof MONTOS
  fuentes: Fuente[]
}

export function montosDelMes(fecha = new Date()) {
  return (
    new Intl.DateTimeFormat('es-AR', {
      month: 'long',
      year: 'numeric',
      timeZone: 'America/Argentina/Buenos_Aires',
    }).format(fecha) === MONTOS.vigencia
  )
}

function pesos(n: number): string {
  return '$ ' + n.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function evaluarRequisitosGenerales(entrada: EntradaReglas): ResultadoReglas {
  const fuentes: Fuente[] = [FUENTES.ley24241]
  const addFuente = (f: Fuente) => {
    if (!fuentes.some((x) => x.url === f.url)) fuentes.push(f)
  }
  const datosFaltantes: string[] = []
  const advertencias: string[] = []
  const alternativas: Alternativa[] = []

  const sexo = entrada.sexo === 'mujer' || entrada.sexo === 'varon' ? entrada.sexo : undefined
  if (!sexo) {
    datosFaltantes.push(
      entrada.sexo === 'x'
        ? 'la edad mínima para quienes tienen "X" en el DNI no está cargada en el motor: hay que confirmarla en ANSES'
        : 'sexo registrado en el DNI (la edad mínima cambia: 60 mujeres, 65 varones)',
    )
  }
  if (entrada.edad === undefined) datosFaltantes.push('edad')
  if (entrada.aniosAportes === undefined)
    datosFaltantes.push('años de aportes aproximados (se ven en Mi ANSES, Historia Laboral)')

  const edadMinima = sexo ? REGIMEN_GENERAL.edadMinima[sexo] : null
  const aportesRequeridos = REGIMEN_GENERAL.aniosAportes

  const aportesDeclarados = entrada.aniosAportes ?? null
  const diferenciaInicial = aportesDeclarados === null ? null : diferencia(aportesRequeridos, aportesDeclarados)
  const escenarios: ResultadoReglas['escenarios'] = []
  let faltanAniosEdad: number | null = null
  let compensacionAnios: number | null = null
  let faltanAniosAportes: number | null = null
  let estado: ResultadoReglas['estado'] = 'datos_insuficientes'

  if (edadMinima !== null && entrada.edad !== undefined) {
    faltanAniosEdad = Math.max(0, edadMinima - entrada.edad)
    compensacionAnios = Math.max(0, entrada.edad - edadMinima) / REGIMEN_GENERAL.compensacionEdadPorAporte
  }
  if (diferenciaInicial !== null && compensacionAnios !== null) {
    faltanAniosAportes = diferencia(diferenciaInicial, compensacionAnios)
  }
  if (faltanAniosEdad !== null && faltanAniosAportes !== null) {
    if (faltanAniosEdad === 0 && faltanAniosAportes === 0) estado = 'cumple'
    else if (faltanAniosEdad > 0 && faltanAniosAportes > 0) estado = 'faltan_edad_y_aportes'
    else if (faltanAniosEdad > 0) estado = 'falta_edad'
    else estado = 'faltan_aportes'
  }

  // Tareas de cuidado (art. 22 bis Ley 24.241): mujeres de 60+ con hijos.
  let tareasDeCuidado: ResultadoReglas['tareasDeCuidado'] = null
  if (sexo === 'mujer' && entrada.hijos !== undefined && entrada.hijos > 0) {
    const aplica = (entrada.edad ?? 0) >= 60
    tareasDeCuidado = {
      aplica,
      aniosEstimados: entrada.hijos,
      nota:
        'Estimación mínima: 1 año por hijo nacido con vida. Son 2 por hijo adoptado, +1 por hijo con discapacidad y +2 si cobraste la AUH al menos 12 meses. ' +
        (aplica ? 'Se pide a partir de los 60 años.' : 'Se puede pedir recién a partir de los 60 años.'),
    }
    addFuente(FUENTES.tareasCuidado)
    if (aplica && faltanAniosAportes !== null && faltanAniosAportes > 0) {
      escenarios.push(escenario(faltanAniosAportes, entrada.hijos))
      alternativas.push({
        id: 'tareas_de_cuidado',
        titulo: 'Reconocimiento de aportes por tareas de cuidado',
        detalle:
          'Consultá si ANSES puede reconocer ' +
          anios(entrada.hijos) +
          ' por cuidados. El supuesto es un año por cada hijo nacido con vida. Hay que verificar los vínculos y las condiciones.',
        fuente: FUENTES.tareasCuidado,
      })
    }
  }

  // Moratoria vigente: solo Ley 24.476, si ya tiene la edad y le faltan aportes.
  if (faltanAniosEdad === 0 && faltanAniosAportes !== null && faltanAniosAportes > 0) {
    alternativas.push({
      id: 'moratoria_24476',
      titulo: 'Moratoria de la Ley 24.476',
      detalle:
        'Permite regularizar períodos ' +
        MORATORIAS.ley24476.periodos +
        '. Consultá en ANSES si corresponde según la historia laboral y la evaluación socioeconómica. ' +
        'La moratoria de la Ley 27.705 cerró el ' +
        MORATORIAS.ley27705.cierre +
        ' y ya no se puede usar.',
      fuente: FUENTES.moratorias,
    })
    addFuente(FUENTES.moratorias)
    addFuente(FUENTES.res76)
  }

  // PUAM: 65+, 80% del haber mínimo, incompatible con trabajar.
  if (entrada.edad !== undefined && entrada.edad >= PUAM.edad && estado !== 'cumple') {
    alternativas.push({
      id: 'puam',
      titulo: 'Pensión Universal para el Adulto Mayor (PUAM)',
      detalle:
        'Desde los 65 años, si no alcanzan los aportes. Verificá residencia, otras prestaciones y seguro de desempleo. Es el ' +
        PUAM.porcentajeHaberMinimo +
        '% de la jubilación mínima. La jubilación mínima es ' +
        pesos(MONTOS.haberMinimo) +
        ' en ' +
        MONTOS.vigencia +
        '; el ' +
        PUAM.porcentajeHaberMinimo +
        '% equivale a ' +
        pesos((MONTOS.haberMinimo * PUAM.porcentajeHaberMinimo) / 100) +
        (montosDelMes() ? '' : ' (dato histórico; verificá el importe actualizado)') +
        '. No deja pensión a la pareja y es incompatible con trabajar (salvo monotributo social). ANSES hace una evaluación socioeconómica.',
      fuente: FUENTES.puam,
    })
    addFuente(FUENTES.montos)
    addFuente(FUENTES.puam)
    addFuente(FUENTES.puamTramite)
    if (entrada.sigueTrabajando === 'si')
      advertencias.push('La PUAM es incompatible con seguir trabajando (salvo monotributo social).')
  }

  // Regímenes especiales según la actividad declarada.
  const actividades = new Set(entrada.actividades ?? [])
  if (
    [...actividades].some(
      (a) => a === 'relacion_dependencia' || a.startsWith('empleado_publico') || a === 'casas_particulares',
    )
  ) {
    addFuente(FUENTES.certificacion)
    addFuente(FUENTES.tramiteDependencia)
  }
  if (actividades.has('docente')) {
    advertencias.push(
      'Revisión humana pendiente del régimen docente. La tabla 30/25 requiere verificar la Ley 24.016, art. 3, los 10 años al frente de alumnos y la jurisdicción. No determina elegibilidad.',
    )
    addFuente(FUENTES.docente)
  }
  if (actividades.has('construccion') || actividades.has('diferencial'))
    advertencias.push(
      'La actividad puede tener requisitos diferenciales. Confirmá tareas y períodos certificados con el organismo.',
    )
  if (entrada.cajas?.includes('Otra')) datosFaltantes.push('nombre de la caja y condiciones propias')
  if (!entrada.cajas?.length) datosFaltantes.push('caja que recibió los aportes')
  if (!actividades.size) datosFaltantes.push('actividad laboral')
  if (entrada.cajas?.some((c) => c !== 'ANSES') && !entrada.jurisdicciones?.length)
    datosFaltantes.push('jurisdicción de cada caja')
  if ((entrada.cajas?.length ?? 0) > 1 || (entrada.jurisdicciones?.length ?? 0) > 1)
    advertencias.push('Confirmá reciprocidad y caja otorgante. No sumamos períodos simultáneos.')
  const regimenesEspeciales: EvaluacionEspecial[] = []
  for (const r of REGIMENES_ESPECIALES) {
    if (!r.actividades.some((a) => actividades.has(a))) continue
    const edadMin = sexo ? r.edad[sexo] : null
    regimenesEspeciales.push({
      id: r.id,
      nombre: r.nombre,
      requisitos: 'Edad: ' + r.edad.mujer + ' mujeres / ' + r.edad.varon + ' varones. ' + r.servicios + '.',
      edadMinima: edadMin,
      cumpleEdad: edadMin !== null && entrada.edad !== undefined ? entrada.edad >= edadMin : null,
      nota: 'Confirmá con la certificación qué años corresponden a esa actividad.',
      fuente: FUENTES.actividadesEspeciales,
    })
    addFuente(FUENTES.actividadesEspeciales)
  }

  const publicoLocal = ['empleado_publico_provincial', 'empleado_publico_municipal'].some((a) => actividades.has(a))
  const docenteProvincia =
    actividades.has('docente') || entrada.cajas?.some((c) => c === 'Provincial' || c === 'Municipal')
  if (publicoLocal || docenteProvincia) {
    advertencias.push(
      'Si hay aportes a una caja provincial o municipal, consultá su régimen y confirmá dónde corresponde tramitar.',
    )
    addFuente(FUENTES.comoIniciar)
  }
  if (entrada.cajas?.includes('Profesional') || [...actividades].some((a) => a.startsWith('profesional_'))) {
    advertencias.push(
      'Las cajas de profesionales (abogados, escribanos, médicos, ingenieros, contadores y otras) tienen requisitos propios que este motor no calcula. Consultá el reglamento de tu caja.',
    )
  }
  if (actividades.has('docente_universitario')) {
    advertencias.push(
      'Revisión humana pendiente. El régimen de docentes universitarios no está cargado en el motor: hay que confirmarlo con ANSES o con la universidad.',
    )
  }
  if (actividades.has('aportes_exterior') || entrada.exterior === 'si' || entrada.cajas?.includes('Exterior')) {
    advertencias.push(
      'El motor no evalúa aportes hechos en otros países. Consultá en ANSES si hay convenio con ese país.',
    )
  }
  if (actividades.has('fuerzas_seguridad')) {
    advertencias.push(
      'Las fuerzas armadas y de seguridad suelen tener cajas propias: confirmá en tu caja de retiro qué norma te corresponde.',
    )
  }
  const alcance =
    'Referencia del régimen general nacional. ANSES calcula con fechas exactas. Esta cuenta no determina derechos en otras cajas ni regímenes especiales.'
  let resumen =
    estado === 'cumple'
      ? 'La edad y los aportes alcanzarían en el régimen general.'
      : estado === 'datos_insuficientes'
        ? 'Todavía faltan datos para comparar ambos requisitos.'
        : [
            faltanAniosEdad ? 'Faltan ' + anios(faltanAniosEdad) + ' para la edad mínima.' : 'La edad alcanzaría.',
            faltanAniosAportes
              ? 'Quedan por cubrir ' +
                anios(faltanAniosAportes) +
                ' de aportes' +
                (compensacionAnios ? ' después de compensar por edad' : '') +
                '.'
              : 'Los aportes alcanzarían.',
          ].join(' ')
  addFuente(FUENTES.comoIniciar)

  if (estado === 'cumple' && (advertencias.length || !entrada.cajas?.length || !actividades.size)) {
    resumen = 'La comparación general no muestra faltantes. Hay que confirmar el régimen aplicable.'
  }
  return {
    regimen: 'general',
    estado,
    resumen,
    alcance,
    aportesDeclarados,
    diferenciaInicial,
    escenarios,
    datosFaltantes,
    edadMinima,
    aportesRequeridos,
    faltanAniosEdad,
    compensacionAnios,
    faltanAniosAportes,
    tareasDeCuidado,
    alternativas,
    regimenesEspeciales,
    advertencias,
    montos: MONTOS,
    fuentes,
  }
}

export { pesos as formatPesos }

export function prorrataOrdinaria(entrada: EntradaReglas, anses: number, ips: number) {
  const { sexo, actividades, jurisdicciones } = entrada
  if (sexo !== 'varon' && sexo !== 'mujer') return
  if (actividades?.some(a => !['relacion_dependencia', 'autonomo', 'monotributo'].includes(a)) ||
      jurisdicciones?.some(j => j !== 'Buenos Aires')) return
  if (![anses, ips].every(n => Number.isFinite(n) && n > 0)) return

  const total = anses + ips
  const nacional = REGIMEN_GENERAL
  const provincial = { edad: 60, servicios: 35 }
  const ponderar = (a: number, b: number) => (anses * a + ips * b) / total
  return {
    total, anses, ips,
    edadAnses: nacional.edadMinima[sexo],
    serviciosAnses: nacional.aniosAportes,
    provincial,
    edad: ponderar(nacional.edadMinima[sexo], provincial.edad),
    servicios: ponderar(nacional.aniosAportes, provincial.servicios),
  }
}
