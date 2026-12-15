// Motor de reglas determinístico (régimen general de la Ley 24.241 y
// alternativas verificadas). No usa IA: los números salen de lib/rules/data.ts.
import {
  FUENTES,
  MONTOS,
  MORATORIAS,
  PUAM,
  REGIMEN_GENERAL,
  REGIMENES_ESPECIALES,
  type Fuente,
  type RegimenEspecial,
} from '@/lib/rules/data'

export type EntradaReglas = {
  sexo?: 'mujer' | 'varon' | 'x'
  edad?: number
  aniosAportes?: number
  hijos?: number
  sigueTrabajando?: 'si' | 'no' | 'nose'
  actividades?: string[]
  provincia?: string
}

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

function round1(n: number): number {
  return Math.round(n * 10) / 10
}

function pesos(n: number): string {
  return '$ ' + n.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/**
 * Notas informativas de un régimen especial a partir de los campos opcionales (Ley 24.016, art. 3
 * para docentes). Solo describen requisitos: no dictaminan elegibilidad, porque el perfil no
 * registra los años al frente de alumnos ni la zona de la escuela.
 */
export function notasRegimenEspecial(r: RegimenEspecial): string[] {
  const notas: string[] = []
  const regla = r.regla
  if (regla) {
    notas.push(
      'Según la Ley 24.016, art. 3: ' + regla.totales + ' años de servicios, de los cuales al menos ' +
        regla.alFrenteDeAlumnos + ' (continuos o discontinuos) al frente de alumnos. Si estuvo menos de ' +
        regla.alFrenteDeAlumnos + ' años al frente de alumnos, necesita ' + regla.totalesSiFrenteMenor + ' años de servicios.',
    )
    if (regla.prorrateo) {
      notas.push(
        'Si los servicios docentes no llegan a lo exigido, con un mínimo de 10 años, y se alternan con servicios de otra naturaleza, la ley prevé un prorrateo de antigüedad y edad según cada clase de servicios. El cálculo exacto lo hace ANSES.',
      )
    }
    if (regla.acumulaServiciosDocentes) {
      notas.push(
        'Los servicios docentes provinciales, municipales o en la enseñanza privada, debidamente reconocidos, se acumulan si hay al menos 10 años de servicios docentes de los indicados en el art. 3.',
      )
    }
  }
  const cd = r.computoDiferencial
  if (cd) {
    notas.push(
      'Los servicios en ' + cd.aplicaA.join(' o ') + ' se computan a razón de ' + cd.aniosComputables +
        ' años por cada ' + cd.aniosEfectivos + ' de servicios efectivos.',
    )
  }
  if (r.requiereRevisionHumana) {
    if (r.id === 'docente') {
      notas.push(
        'Vigencia: según el Decreto 137/2005, el régimen de la Ley 24.016 se aplica a través del suplemento "Régimen Especial para Docentes", que toma los requisitos de edad y años de servicios del art. 3. Confirmá tu caso en ANSES o en la caja que corresponda.',
      )
    }
    notas.push(
      'El perfil no registra cuántos años fueron al frente de alumnos, así que esta cuenta no determina si cumplís el régimen: es orientativa y requiere revisión.',
    )
  }
  return notas
}

export function evaluarRequisitosGenerales(entrada: EntradaReglas): ResultadoReglas {
  const fuentes: Fuente[] = [FUENTES.ley24241, FUENTES.tramiteDependencia]
  const addFuente = (f: Fuente) => {
    if (!fuentes.some(x => x.url === f.url)) fuentes.push(f)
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
  if (entrada.aniosAportes === undefined) datosFaltantes.push('años de aportes aproximados (se ven en Mi ANSES, Historia Laboral)')

  const edadMinima = sexo ? REGIMEN_GENERAL.edadMinima[sexo] : null
  const aportesRequeridos = REGIMEN_GENERAL.aniosAportes

  let faltanAniosEdad: number | null = null
  let compensacionAnios: number | null = null
  let faltanAniosAportes: number | null = null
  let estado: ResultadoReglas['estado'] = 'datos_insuficientes'

  if (edadMinima !== null && entrada.edad !== undefined) {
    faltanAniosEdad = Math.max(0, edadMinima - entrada.edad)
    compensacionAnios = round1(Math.max(0, entrada.edad - edadMinima) / REGIMEN_GENERAL.compensacionEdadPorAporte)
  }
  if (entrada.aniosAportes !== undefined) {
    faltanAniosAportes = round1(Math.max(0, aportesRequeridos - entrada.aniosAportes - (compensacionAnios ?? 0)))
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
      const restantes = round1(Math.max(0, faltanAniosAportes - entrada.hijos))
      alternativas.push({
        id: 'tareas_de_cuidado',
        titulo: 'Reconocimiento de aportes por tareas de cuidado',
        detalle:
          'Con ' + entrada.hijos + ' hijo(s) te podrían reconocer al menos ' + entrada.hijos + ' año(s) de aportes. ' +
          (restantes === 0
            ? 'Con eso podrías cubrir lo que te falta (estimado).'
            : 'Aun así te faltarían unos ' + restantes + ' año(s) (estimado).') +
          ' Se puede combinar con la moratoria de la Ley 24.476.',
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
        'Permite regularizar períodos ' + MORATORIAS.ley24476.periodos + '. ANSES evalúa si te sirve según tu historia laboral. ' +
        'La moratoria de la Ley 27.705 cerró el ' + MORATORIAS.ley27705.cierre + ' y ya no se puede usar.',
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
        'Desde los 65 años, si no te alcanzan los aportes. Es el ' + PUAM.porcentajeHaberMinimo + '% de la jubilación mínima (' +
        pesos(MONTOS.puam) + ' en ' + MONTOS.vigencia + '). No deja pensión a tu pareja y es incompatible con trabajar (salvo monotributo social). ANSES hace una evaluación socioeconómica.',
      fuente: FUENTES.puam,
    })
    addFuente(FUENTES.puam)
    addFuente(FUENTES.puamTramite)
    if (entrada.sigueTrabajando === 'si') advertencias.push('La PUAM es incompatible con seguir trabajando (salvo monotributo social).')
  }

  // Regímenes especiales según la actividad declarada.
  const actividades = new Set(entrada.actividades ?? [])
  const regimenesEspeciales: EvaluacionEspecial[] = []
  for (const r of REGIMENES_ESPECIALES) {
    if (!r.actividades.some(a => actividades.has(a))) continue
    const edadMin = sexo ? r.edad[sexo] : null
    const notaBase =
      'Los años tienen que ser en esa actividad. El motor no sabe cuántos de tus años de aportes corresponden a ella: confirmalo con tu certificación de servicios.'
    const notasExtra = notasRegimenEspecial(r)
    regimenesEspeciales.push({
      id: r.id,
      nombre: r.nombre,
      requisitos: 'Edad: ' + r.edad.mujer + ' mujeres / ' + r.edad.varon + ' varones. ' + r.servicios + '.',
      edadMinima: edadMin,
      cumpleEdad: edadMin !== null && entrada.edad !== undefined ? entrada.edad >= edadMin : null,
      nota: [notaBase, ...notasExtra].join(' '),
      fuente: r.regla && r.id === 'docente' ? FUENTES.docente : FUENTES.actividadesEspeciales,
    })
    if (r.regla && r.id === 'docente') addFuente(FUENTES.docente)
    if (r.requiereRevisionHumana && r.id === 'docente') addFuente(FUENTES.decreto137)
    addFuente(FUENTES.actividadesEspeciales)
  }

  const publicoLocal = ['empleado_publico_provincial', 'empleado_publico_municipal'].some(a => actividades.has(a))
  const docenteProvincia = actividades.has('docente') && entrada.provincia && entrada.provincia !== 'Ciudad Autónoma de Buenos Aires'
  if (publicoLocal || docenteProvincia) {
    advertencias.push(
      'Si tus aportes fueron a una caja provincial o municipal, rigen las reglas de esa caja (el motor solo calcula ANSES). Si aportaste a varias cajas, el trámite se hace donde tengas más años de aportes.',
    )
    addFuente(FUENTES.comoIniciar)
  }
  if ([...actividades].some(a => a.startsWith('profesional_'))) {
    advertencias.push(
      'Las cajas de profesionales (abogados, escribanos, médicos, ingenieros, contadores y otras) tienen requisitos propios que este motor no calcula. Consultá el reglamento de tu caja.',
    )
  }
  if (actividades.has('docente_universitario')) {
    advertencias.push('El régimen de docentes universitarios no está cargado en el motor: hay que confirmarlo con ANSES o con la universidad.')
  }
  if (actividades.has('aportes_exterior')) {
    advertencias.push('El motor no evalúa aportes hechos en otros países. Consultá en ANSES si hay convenio con ese país.')
  }
  if (actividades.has('fuerzas_seguridad')) {
    advertencias.push('Las fuerzas armadas y de seguridad suelen tener cajas propias: confirmá en tu caja de retiro qué norma te corresponde.')
  }
  advertencias.push('El cálculo usa años enteros y es orientativo: ANSES calcula con fechas exactas.')

  let resumen: string
  switch (estado) {
    case 'cumple':
      resumen = 'Con los datos que diste, cumplirías la edad y los años de aportes del régimen general.'
      break
    case 'falta_edad':
      resumen = 'Te faltarían ' + faltanAniosEdad + ' año(s) de edad; los aportes alcanzarían.'
      break
    case 'faltan_aportes':
      resumen = 'Ya tenés la edad, pero te faltarían unos ' + faltanAniosAportes + ' año(s) de aportes.'
      break
    case 'faltan_edad_y_aportes':
      resumen = 'Te faltarían ' + faltanAniosEdad + ' año(s) de edad y unos ' + faltanAniosAportes + ' año(s) de aportes.'
      break
    default:
      resumen = 'Faltan datos para calcular: ' + datosFaltantes.join('; ') + '.'
  }
  addFuente(FUENTES.comoIniciar)

  return {
    regimen: 'general',
    estado,
    resumen,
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
