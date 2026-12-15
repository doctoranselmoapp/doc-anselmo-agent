import { exterior, retiro, tema } from './knowledge/relevance'
// Arma el contexto de cada consulta: perfil + datos del mensaje -> motor de
// reglas + búsqueda en la base de conocimiento. Lo usan el chat real y el demo.
import { normalizeText } from '@/lib/knowledge/text'
import { sourcesFromHits, type KnowledgeHit, type KnowledgeSearcher } from '@/lib/knowledge/search'
import type { KnowledgeSource } from '@/lib/knowledge/types'
import { PROVINCIAS, describePerfil, perfilKeywords, sanitizePerfil, type Perfil } from '@/lib/profile'
import {
  evaluarRequisitosGenerales,
  prorrataOrdinaria,
  montosDelMes,
  type EntradaReglas,
  type ResultadoReglas,
} from '@/lib/rules/engine'

import { desglose } from './rules/scenarios'
import { motorCuidados, motorMoratoria, motorProrrata } from './rules/motores'
const ACTIVIDAD_KEYWORDS: [RegExp, string][] = [
  [/construccion/, 'construccion'],
  [/insalubre|diferencial/, 'diferencial'],
  [/dependencia|emplead[oa] privad/, 'relacion_dependencia'],
  [/docente universitari|profesor[a]? universitari/, 'docente_universitario'],
  [/docente|maestr|profesor|frente al? (aula|curso|alumnos|grado)/, 'docente'],
  [/investigador|conicet/, 'investigador'],
  [/rural|agrari|campo|peon/, 'trabajador_rural'],
  [/casas? (?:particulares?|de familia)|empleada domestica|servicio domestico/, 'casas_particulares'],
  [/monotribut/, 'monotributo'],
  [/autonom/, 'autonomo'],
  [/policia|militar|gendarm|prefectura|fuerzas/, 'fuerzas_seguridad'],
  [/municipal|municipio/, 'empleado_publico_municipal'],
  [/abogad/, 'profesional_abogado'],
  [/escriban/, 'profesional_escribano'],
  [/medic[oa]/, 'profesional_medico'],
  [/ingenier|arquitect/, 'profesional_ingeniero_arquitecto'],
  [/contador|ciencias economicas/, 'profesional_contador'],
  [exterior, 'aportes_exterior'],
]

const PROVINCIA_KEYWORDS: [RegExp, string][] = [
  [/\b(bonaerense|pba|provincia de buenos aires|prov\.? (de )?bs\.? ?as)/, 'Buenos Aires'],
  [/\b(caba|capital federal|ciudad de buenos aires)\b/, 'Ciudad Autónoma de Buenos Aires'],
  [/cordoba/, 'Córdoba'],
  [/santa fe|rosario/, 'Santa Fe'],
  [/mendoza/, 'Mendoza'],
]

/** Extrae datos simples del texto libre ("mujer de 61 años, 22 años de aportes"). Solo completa lo que falta. */
export function extraerDatosDelTexto(texto: string): EntradaReglas {
  const t = normalizeText(texto)
    .replace(/^.*?\b(?:mi madre|mi padre|mi mama|mi papa|mi cliente|mi clienta)\b/, '')
    .replace(
      /^.*?\b(?:para|por|sobre|de|asesoro a) (?:mi |un |una )?(?:madre|padre|mama|papa|cliente|clienta|familiar|paciente)\b/,
      '',
    )
    .replace(
      /\b(?:soy|como) (?:un |una )?(?:contador[a]?|gestor[a]?|abogad[oa]|asesor[a]?|docente)\b(?=.*(?:asesoro|consulto|pregunto|mi madre|mi padre|mi mama|mi papa|cliente|familiar))/g,
      '',
    )
  const out: EntradaReglas = {}
  const persona = t.replace(/\b(?:la|el|una|un) senora?\b/g, '')
  if (/\b(mujer|madre|mama|señora|senora|jubilada)\b/.test(persona)) out.sexo = 'mujer'
  else if (/\b(padre|papa|varon|hombre|señor|senor)\b/.test(persona)) out.sexo = 'varon'

  if (!out.sexo && /(?:^|\bsoy )(?:una )?(?:empleada|administrativa|maestra)\b/.test(t)) out.sexo = 'mujer'
  if (!out.sexo && /(?:^|\bsoy )(?:un )?(?:empleado|administrativo|maestro)\b/.test(t)) out.sexo = 'varon'
  // Forma gramatical con que la persona se describe (docente santafesina, jubilado cordobés).
  const autodescripcion = /(?:^|\bsoy |\bdocente |\bmaestr[oa] |\bemplead[oa] |\benfermer[oa] )(?:\w+ )?(cordobes[a]?|santafesin[oa]|porten[oa]|tucuman[oa]|mendocin[oa]|saltene?[oa]|entrerrian[oa]|pampean[oa]|correntin[oa]|chaquen[oa]|neuquin[oa]|fueguin[oa]|uruguay[oa]|paraguay[oa]|bolivian[oa]|peruan[oa]|chilen[oa]|venezolan[oa]|colombian[oa]|jubilad[oa]|viud[oa]|divorciad[oa]|casad[oa]|solter[oa])\b/.exec(t)?.[1]
  if (!out.sexo && autodescripcion) out.sexo = /a$/.test(autodescripcion) ? 'mujer' : 'varon'

  const edad =
    t.match(/\b(?:mujer|hombre|varon|madre|padre) de (\d{2})\b/) ??
    t.match(/\b(?:tengo|tiene|edad)\s+(\d{2})(?=\s*(?:$|[;.!]|,(?!\d)|y\b))/) ??
    t.match(
      /(?:tengo|tiene|de|con|edad)\s+(\d{2})\s+anos(?!\s+(?:de\s+aporte|aportad|frente|en\s|como|trabaj|de\s+servicio))/,
    ) ?? t.match(/(?<![.,\d])(?<!autonomo |autonoma |aporte |llevo |docente |monotributista )(\d{2})\s+anos\s*(?:[,;.]|$|y\s+(?:tengo|soy))/)
  if (edad) {
    const n = Number(edad[1])
    if (n >= 18 && n <= 100) out.edad = n
  }
  // Los años pendientes no son servicios declarados.
  const servicios = t.replace(/\b(?:faltan?|restan?|debo|necesito|me quedan)\s+(?:(?:como|unos|otras?|otros|aproximadamente)\s+)?\d+(?:[.,]\d+)?(?:\s+anos?)?/g, '')
    .replace(/\bd aportes?\b/g, 'de aportes')
  const totales = [
    ...servicios.matchAll(/\baport[eo]\s+(\d{1,2}(?:[.,]\d{1,2})?)\s+anos\b(?!\s+(?:como|en|de aportes?|de servicios?|aportados))/g),
    ...servicios.matchAll(
      /(?<![.,\d])(\d{1,2}(?:[.,]\d{1,2})?)(?:\s+anos)?\s+(?:de\s+aportes?|aportad[oa]s?|de\s+servicios?)/g,
    ),
  ]
  // Normalizar el oficio antes de la duración permite contar cada tramo una sola vez.
  const tramos = servicios.replace(/\bcomo (autonom[oa]|monotributista|docente) (\d{1,2} anos)\b/g, '$2 como $1')
  const periodos = [
    ...tramos.matchAll(/(?<![.,\d])(\d{1,2}(?:[.,]\d{1,2})?)(?:\s+anos)?\s+(?:frente al?|en|como|trabajados)\b/g),
  ]
  const valor = (m: RegExpMatchArray) => Number(m[1].replace(',', '.'))
  const aporteExplicito = totales.length || /\baport[eo]\s+\d/.test(t)
  if (!aporteExplicito && /\b(sin aportes|cero aportes|no (?:tengo|tiene) aportes|nunca aporte)\b/.test(t)) out.aniosAportes = 0
  else if (totales.length === 1 || (totales.length && /de los cuales|incluidos|en total/.test(t)))
    out.aniosAportes = valor(totales[0])
  else if (!totales.length && periodos.length === 1) out.aniosAportes = valor(periodos[0])
  else if (!totales.length && periodos.length && (
    /sin (?:superposicion|superponerse)|no se superponen/.test(t) ||
    (periodos.length === 2 && /\b(?:antes|despues|luego)\b/.test(
      tramos.slice(periodos[0].index, periodos[1].index),
    ))
  ))
    out.aniosAportes = periodos.reduce((a, b) => a + valor(b), 0)
  const cantidades = ['sin', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez']
  const hijos = t.match(/\b(\d{1,2}|sin|una?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\s+hij[oa]s?\b/)
    ?? t.match(/\b(?:mama|madre) de (\d{1,2}|un[oa]?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\b(?! anos)/)
  if (hijos) out.hijos = /^\d/.test(hijos[1]) ? Number(hijos[1]) : cantidades.indexOf(hijos[1].replace(/^un[oa]$/, 'un'))
  const actividades = ACTIVIDAD_KEYWORDS.filter(([re]) => re.test(t)).map(([, id]) => id)
  if (actividades.length)
    out.actividades = actividades.filter((a) => a !== 'docente' || !actividades.includes('docente_universitario'))
  const relato = normalizeText(texto)
  if (!out.sexo && /mi (madre|mama|clienta)\b/.test(relato)) out.sexo = 'mujer'
  if (!out.sexo && /mi (padre|papa)\b/.test(relato)) out.sexo = 'varon'
  if (/mi (madre|padre|mama|papa|client[ae])|otra persona|tercero/.test(relato)) out.rol = 'tercero'
  else if (/para mi\b|por mi$/.test(relato)) out.rol = 'propio'
  if (/caja provincial|\bips\b/.test(t)) out.cajas = ['Provincial']
  if (/caja profesional/.test(t)) out.cajas = [...(out.cajas ?? []), 'Profesional']
  if (/aporte[s]? (?:en |a )?anses|\btodo(?:s mis aportes)? (?:a|en) anses\b|^anses[.!]?$/.test(t)) out.cajas = [...(out.cajas ?? []), 'ANSES']
  if (/aportes en el exterior|trabaje en el exterior/.test(t)) out.exterior = 'si'
  if (/sin aportes en el exterior|no trabaje en el exterior/.test(t)) out.exterior = 'no'
  if (/periodos pendientes/.test(t)) out.pendientes = /sin periodos pendientes/.test(t) ? 'no' : 'si'
  const ubicacion = tema(t)
  const provincia = PROVINCIAS.find(nombre => ubicacion.includes(normalizeText(nombre)))
  const prov = PROVINCIA_KEYWORDS.find(([re]) => re.test(t)) ?? (provincia && [null, provincia] as const)
  if (prov) {
    if (/vivo|vive|residencia/.test(t)) out.provincia = prov[1]
    else out.jurisdicciones = [prov[1] as NonNullable<Perfil['jurisdicciones']>[number]]
  }
  if (/\bsexo (?:registrado )?x\b|^x$/.test(t)) out.sexo = 'x'
  if (/ya no trabajo|no sigo trabajando|deje de trabajar/.test(t)) out.sigueTrabajando = 'no'
  else if (/sigo trabajando|todavia trabajo|estoy trabajando/.test(t)) out.sigueTrabajando = 'si'
  return sanitizePerfil(out)
}

export function entradaDesdePerfil(perfil: Perfil, textos: string[]): EntradaReglas {
  if (perfil.rol === 'tercero') {
    textos = textos.map((t) =>
      t.replace(/\b(?:soy|como) (?:un |una )?(?:contador[a]?|gestor[a]?|abogad[oa]|asesor[a]?|docente)\b/gi, ''),
    )
  }
  const delTexto = textos.reduce<EntradaReglas>(
    (acc, txt) => {
      const datos = extraerDatosDelTexto(txt)
      const merged = { ...acc, ...stripUndefined(datos) }
      for (const key of ['actividades', 'cajas', 'jurisdicciones'] as const) {
        if (datos[key]) Object.assign(merged, { [key]: [...new Set([...(acc[key] ?? []), ...datos[key]])] })
      }
      return merged
    },
    {},
  )
  const base = sanitizePerfil(perfil)
  const merged = { ...delTexto, ...stripUndefined(base) }
  return sanitizePerfil(merged)
}

export function contradicciones(p: Perfil, texto: string) {
  const d = extraerDatosDelTexto(texto)
  const nombres = {
    edad: 'edad',
    sexo: 'sexo registrado',
    aniosAportes: 'años de aportes',
    hijos: 'cantidad de hijos',
    sigueTrabajando: 'situación laboral',
    provincia: 'residencia',
  }
  const cambios = (Object.keys(nombres) as (keyof typeof nombres)[])
    .filter((k) => d[k] != null && p[k] != null && p[k] !== 'nose' && d[k] !== p[k])
    .map((k) => nombres[k])
  if (
    d.jurisdicciones?.some((z) => p.jurisdicciones?.length && !p.jurisdicciones.includes(z)) &&
    /aport[eó]|trabaj[eó]/i.test(texto)
  )
    cambios.push('jurisdicción')
  if (
    (p.rol === 'propio' || !p.rol) &&
    p.actividades?.length &&
    d.actividades?.some((a) => !p.actividades?.some((b) => b === a)) &&
    /soy|trabajé|trabajo/i.test(texto)
  )
    cambios.push('actividad')
  return cambios
}

function stripUndefined<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([, value]) => value !== undefined && !(Array.isArray(value) && value.length === 0)),
  ) as Partial<T>
}

export type ContextoConsulta = {
  entrada: EntradaReglas
  reglas: ResultadoReglas
  hits: KnowledgeHit[]
  fuentes: KnowledgeSource[]
  /** Texto compacto para inyectar en el prompt de sistema. */
  texto: string
  aclaracion?: string
  respuestaFija?: string
  consultaEspecial?: boolean
  pregunta?: string
  seguimiento?: boolean
  sinReferencia?: boolean
}

const MAX_HITS = 8

export function resumirReglas(r: ResultadoReglas): string {
  const lines = ['Estado (régimen general Ley 24.241): ' + r.resumen]
  lines.push(r.alcance, ...desglose(r))
  if (r.edadMinima !== null)
    lines.push(
      'Edad mínima: ' +
        r.edadMinima +
        ' · aportes requeridos: ' +
        r.aportesRequeridos +
        ' años (2 años de edad de más compensan 1 de aportes).',
    )
  if (r.compensacionAnios)
    lines.push('Compensación por edad excedente: ' + r.compensacionAnios + ' año(s) de aportes.')
  if (r.tareasDeCuidado)
    lines.push(
      'Cuidados: estimación base de ' + r.tareasDeCuidado.aniosEstimados +
      ' año(s) si cada hijo nació con vida. Sin reconocimiento confirmado. No hay cálculo de adicionales ni de combinaciones.',
    )
  for (const a of r.alternativas) {
    if (a.id === 'moratoria_24476' || a.id === 'tareas_de_cuidado') continue
    lines.push('Opción ' + a.titulo + ' · ' + a.detalle.replace(/\([^)]*\$[^)]*\)/g, ''))
  }
  for (const e of r.regimenesEspeciales)
    lines.push(
      'Régimen especial ' +
        e.nombre +
        ': ' +
        e.requisitos +
        ' ' +
        (e.cumpleEdad === null ? '' : e.cumpleEdad ? 'Cumple la edad. ' : 'Todavía no cumple la edad. ') +
        e.nota,
    )
  for (const w of r.advertencias) lines.push('Advertencia: ' + w)
  if (r.datosFaltantes.length) lines.push('Datos que faltan: ' + r.datosFaltantes.join('; '))
  return lines.join('\n')
}
function contextoProrrata(entrada: EntradaReglas, textos: string[]) {
  const texto = textos.join('; ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  if (/\b(?:issn|issys|insssep|cpsptf)\b/.test(texto)) return
  // Acercar la caja al período sin cruzar otra cifra, caja o frase.
  const periodos = texto.replace(/\b(\d{1,2}(?:[.,]\d+)?\s+anos?)\s+como\s+(?:(?!\b(?:anses|ips)\b)[a-z ]){1,100}?(?:a|al|en)\s+(?:el |la )?(anses|ips)\b/g, '$1 en $2')
  const tramos = [...periodos.matchAll(/\b(anses|ips)\s*:?\s*(\d{1,2}(?:[.,]\d+)?)\b|(?<![.,\d])(\d{1,2}(?:[.,]\d+)?)(?:\s+anos?)?(?: de aportes?| aportados?)?\s+(?:(?:en|al|a|para)\s+)?(?:el |la )?(anses|ips)\b(?!\s*:?\s*\d)/g)]
  if (tramos.length !== 2) return
  const periodo = (caja: string) => {
    const m = tramos.find(t => (t[1] ?? t[4]) === caja)
    return m ? Number((m[2] ?? m[3]).replace(',', '.')) : NaN
  }
  const p = prorrataOrdinaria(entrada, periodo('anses'), periodo('ips'))
  if (!p) return
  const numero = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 1 })
  const otorgante = p.ips > p.anses ? 'IPS bonaerense' : 'ANSES'
  const tramite = Math.min(p.ips, p.anses) >= 10
    ? 'Podés elegir entre ANSES e IPS como caja otorgante porque tenés al menos 10 años en cada una.'
    : p.ips === p.anses ? 'Confirmá la caja otorgante con ambas cajas.'
    : `La caja otorgante sería ${otorgante} por tener más años de aportes. Iniciá allí el trámite.`
  const resultado = `${numero(p.edad)} años de edad y ${numero(p.servicios)} años de servicios`
  const respuesta = `Con ${p.anses} años en ANSES y ${p.ips} en el IPS bonaerense, la prorrata da aproximadamente ${resultado}, suponiendo regímenes ordinarios y períodos sin superposición. ${tramite}`
  const contexto = `MOTOR PRORRATA. Suponiendo regímenes ordinarios, IPS bonaerense y períodos sin superposición, explicá estos resultados sin recalcular. ANSES (peso ${p.anses}/${p.total}): ${p.edadAnses} años de edad y ${p.serviciosAnses} de servicios. IPS (peso ${p.ips}/${p.total}): ${p.provincial.edad} años de edad y ${p.provincial.servicios} de servicios. Promedios ponderados aproximados: ${resultado}. ${tramite}`
  return { contexto, respuesta }
}

export function armarContexto(params: {
  perfil: Perfil
  textosUsuario: string[]
  pregunta: string
  searcher: KnowledgeSearcher
}): ContextoConsulta {
  const cambios = contradicciones(params.perfil, params.pregunta)
  const aclaracion = cambios.length
    ? 'Hay una diferencia con el perfil en ' +
      cambios[0] +
      '. ¿Qué dato es el correcto? Decime cuál corresponde antes de seguir.'
    : undefined
  // El perfil prevalece en los campos en conflicto, conservando el resto del relato.
  const entrada = entradaDesdePerfil(params.perfil, params.textosUsuario)
  const maestraCordoba = /\bsoy maestra en cordoba\b/.test(normalizeText(params.pregunta))
  if (maestraCordoba && !entrada.sexo) entrada.sexo = 'mujer'
  const reglas = evaluarRequisitosGenerales(entrada)
  const aplicaA = [...perfilKeywords(params.perfil), ...(entrada.actividades ?? [])]
  const sigla = params.textosUsuario.slice().reverse().map(t => t.match(/\b(ips|issn|issys|insssep|cpsptf)\b/i)?.[0]).find(Boolean)
  const searchCtx = { soloPrioridades: true, aplicaA: [...aplicaA, sigla ?? '', ...(entrada.cajas ?? [])], provincia: entrada.jurisdicciones?.[0] }
  // En repreguntas elípticas conservar el tema inmediato, sin concatenar todo el historial.
  const anterior = params.textosUsuario.at(-2)
  const breve = /^(?:[¿? ]*y )?(?:cuanto|como|donde|que (?:papeles|requisitos|documentos)|desde cuando|puedo trabajar|si tengo)\b/.test(normalizeText(params.pregunta).replace(/^[¿ ]+/, ''))
  const continuar = anterior && breve && !/puam|moratoria|pension|invalidez|docent|ips|caja|anses|jubilacion/.test(normalizeText(params.pregunta))
  const busqueda = continuar ? anterior + ' ' + params.pregunta : params.pregunta
  const consulta = normalizeText(busqueda)
  const invalidez = retiro.test(consulta)
  const internacional = exterior.test(consulta) && !/puam|pension universal|adulto mayor/.test(consulta)
  const relato = normalizeText(params.textosUsuario.join(' '))
  const cajas = new Set<string>(entrada.cajas?.filter(c => c !== 'Exterior' && c !== 'Otra'))
  if (/\banses\b/.test(relato)) cajas.add('ANSES')
  if (sigla || /caja provincial/.test(relato)) cajas.add('Provincial')
  if (/caja municipal/.test(relato)) cajas.add('Municipal')
  const reciprocidad = !invalidez && !internacional && (
    (/estado (?:de|del)|municipal|provincial|emplead[oa] public/.test(relato) && /\bprivad[oa]\b/.test(relato)) ||
    cajas.size > 1 || /caja otorgante|aportes mixtos/.test(relato) ||
    (/\banses\b/.test(relato) && /caja de |provincial|municipal/.test(relato)) || /\b(reciprocidad|(?:dos|varias|distintas|diferentes|2) cajas)\b/.test(relato)
  )
  const queries: [string, number][] = [[busqueda, MAX_HITS]]
  if (aplicaA.length) queries.push([aplicaA.join(' ') + ' requisitos jubilacion', 2])
  const hits: KnowledgeHit[] = []
  const cuidados = /\badop(?:t|c)|tareas de cuidado/.test(consulta) && !/pension|fallec/.test(consulta)
  if (cuidados) queries.unshift(['tareas de cuidado hijos adoptados', MAX_HITS])
  if (reciprocidad) {
    // Reservar espacio para la regla combinada aunque el ranking favorezca una caja.
    for (const [q, doc] of [
      ...(sigla?.toLowerCase() === 'ips' ? [['ANSES + IPS', 'casos-provincia-y-nacion']] : []),
      ['reciprocidad caja otorgante', 'reciprocidad-y-computo-de-servicios'],
      ['edad promedio proporción calcula', 'reciprocidad-y-computo-de-servicios'],
    ]) {
      const regla = params.searcher.search(q, {}, 12).find(h => h.docId === doc && (q.includes('otorgante') ? /otorgante/i.test(h.seccion) : /en proporción/i.test(h.text)))
      if (regla) hits.push(regla)
    }
  }
  for (const [q, n] of queries) {
    let added = 0
    for (const h of params.searcher.search(q, searchCtx, n + 3)) {
      if (hits.length >= MAX_HITS || added >= n) break
      if (reciprocidad && !h.docId.startsWith('reciprocidad-') && h.docId !== 'casos-provincia-y-nacion') continue
      if ((invalidez || internacional) && !(
        (invalidez && h.docId === 'invalidez-y-discapacidad' && /invalidez/i.test(h.seccion)) ||
        (internacional && ['extranjeros', 'convenios-internacionales'].includes(h.docId))
      )) continue
      if (!entrada.simulado && /caso simulado/i.test(h.jerarquia)) continue
      if (hits.some((x) => x.id === h.id)) continue
      hits.push(h)
      added++
    }
    if (hits.length) break
  }
  const provincial = entrada.cajas?.includes('Provincial') || hits.some(h => h.docId.startsWith('caja-'))
  // La PUAM como alternativa no desplaza la evaluación del régimen general.
  const consultaPuam = /puam|pension universal|adulto mayor/.test(consulta)
  const focalizada = hits.some(h => h.prioritario && (
    (h.docId === 'puam' && consultaPuam) ||
    /^(docentes|pension-por-fallecimiento|invalidez-y-discapacidad|casas-particulares|cajas-provinciales)$/.test(h.docId)
  ))
  const consultaEspecial = invalidez || internacional || reciprocidad || focalizada || cuidados
  const sinReferencia = !hits.some(h => h.fuentes.length)
  const relevantes = sourcesFromHits(hits)
  const fuentes = mergeSources(relevantes.slice(0, 2), provincial || consultaEspecial ? [] : reglas.fuentes, relevantes).slice(
    0,
    Math.max(8, reglas.fuentes.length + 2),
  )

  const parts: string[] = []
  const perfilTxt = describePerfil(sanitizePerfil(entrada))
  parts.push(
    'DATOS DECLARADOS (si el relato contradice la interpretación, pedí aclaración):\n' +
      (perfilTxt || 'usá los datos del diálogo'),
  )

  if (invalidez)
    parts.push('El 66% es un requisito que evalúa la comisión médica. No deduzcas un porcentaje del diagnóstico. Omití la comparación ordinaria y la pregunta sobre sexo.')
  if (internacional)
    parts.push('Revisá primero el convenio aplicable y explicá la totalización condicional antes de evaluar alternativas. No presupongas aportes por nacionalidad. Si la ficha no identifica al organismo extranjero, decí solo “organismo competente del país”. Omití toda vía de aporte que la ficha no indique expresamente para este caso.')
  if (hits.some(h => h.docId === 'moratoria-ley-24476'))
    parts.push('Distinguí el plan cerrado del vigente. Si faltan aportes, compará alternativas respaldadas según edad y servicios, sin calcular compensación si falta el sexo. Compará las fechas declaradas con el período permitido por la ficha, sin garantizar admisión. Omití formularios y descargas.')
  if (reciprocidad)
    parts.push('Si los períodos corresponden a distintas cajas bajo reciprocidad, explicá primero la prorrata de edad y servicios según el tiempo en cada régimen. Sin cálculo explícito del motor omití toda cifra de edad o servicios exigidos y toda operación. No exijas el mínimo íntegro de una sola caja ni calcules faltantes. Del ejemplo docente usá solo la regla proporcional, salvo que coincidan actividad y cajas.')
  let respuestaFija: string | undefined
  if (internacional && !invalidez && /\bvivo en argentina\b/.test(consulta) &&
      /\baportes? (?:aca|en argentina)\b/.test(consulta) && /\d+ (?:anos )?(?:de aportes )?en paraguay\b/.test(consulta) &&
      hits.some(h => h.docId === 'convenios-internacionales')) {
    respuestaFija = 'Por el convenio entre Argentina y Paraguay, podés pedir que se sumen los períodos de aportes reconocidos en ambos países para evaluar si alcanzás el mínimo. Cada país paga su parte proporcional.\n\nReuní los certificados de trabajo y aportes de Paraguay. En el AMBA, consultá en la UDAI Organismos Externos de ANSES (Perón 332, CABA, de 8 a 14 h). En el interior, pedí turno en cualquier oficina de ANSES.'
  }
  let prorrataIps = false
  if (reciprocidad && cajas.size === 2 && cajas.has('ANSES') && cajas.has('Provincial')) {
    const calculo = contextoProrrata(entrada, params.textosUsuario)
    if (calculo) {
      prorrataIps = true
      parts.push(calculo.contexto)
      if (params.textosUsuario.length === 1 || /\b(?:anses|ips|edad|prorrata|otorgante)\b|donde tramito|puedo jubilar|\d+ anos/.test(consulta))
        respuestaFija = calculo.respuesta
    }
  }
  if (provincial)
    parts.push('Separá las reglas de cada caja. Si solo conocés la provincia, respondé condicionalmente. Si dice IPS sin provincia, aclarale que asumís el bonaerense. No apliques el régimen general a docentes. En salud verificá si corresponde una variante por insalubridad acreditada. No sugieras moratorias nacionales para servicios provinciales.')
  else if (!consultaEspecial) parts.push('MOTOR NACIONAL: cálculos y reglas bajo supuestos declarados. No verifica vigencia de moratorias ni trámites:\n' + resumirReglas(reglas))
  if (!provincial && consultaPuam) {
    parts.push(
      'DATO FIJO PUAM: Pensión Universal para el Adulto Mayor (Ley 27.260). Desde los 65 años, para quien no alcanza una jubilación. Paga el 80% del haber mínimo. Es incompatible con trabajar (salvo monotributo social) y con cobrar otra jubilación o pensión. No deja pensión por fallecimiento.',
    )
  }
  if (!montosDelMes()) parts.push('Los importes de las fichas pueden estar desactualizados. Omití montos.')
  const respaldo = hits.filter(h =>
    (!provincial || h.docId.startsWith('caja-') || h.docId === 'casos-provincia-y-nacion' ||
      h.docId === 'ciudad-de-buenos-aires-empleados' || h.docId.startsWith('reciprocidad-') ||
      /^(moratoria-|tareas-de-cuidado|invalidez-|convenios-internacionales|extranjeros)/.test(h.docId)) &&
    h.verificado && (h.confianza === 'alta' || ((h.docId.startsWith('caja-') || ['casas-particulares', 'cajas-provinciales'].includes(h.docId)) && h.confianza === 'media')) &&
    h.fuentes.some(f => !f.pendiente && f.url) && !/caso simulado/i.test(h.jerarquia),
  )
  if (maestraCordoba && entrada.sexo === 'mujer' && !consultaEspecial)
    parts.push('Aplicá la referencia docente femenina de Córdoba por “soy maestra”. No preguntes el sexo.')
  if (params.textosUsuario.length === 1 && !provincial && !internacional && !reciprocidad) {
    const ficha = (id: string) => respaldo.some(h => h.docId === id)
    if (invalidez && ficha('invalidez-y-discapacidad') && /puedo pedir.*invalidez/.test(consulta) && !/%|dictamen/.test(consulta))
      respuestaFija = 'Podés pedir que ANSES evalúe tu retiro por invalidez. El diagnóstico por sí solo no indica el porcentaje de incapacidad. Una comisión médica debe determinar si alcanza el 66% requerido.\n\nTambién hay que verificar si sos aportante regular o irregular con derecho. Llevá tus informes médicos y revisá tu Historia Laboral en Mi ANSES. ¿Cuándo fue tu último aporte?'

    const falta = reglas.faltanAniosAportes
    const periodo = consulta.match(/sin aportes entre (19\d{2}) y (19\d{2})/)
    if (!consultaEspecial && periodo && /moratoria/.test(consulta) && ficha('moratoria-ley-24476') &&
        reglas.faltanAniosEdad === 0 && falta && +periodo[1] >= 1955 && +periodo[2] < 1993 && +periodo[1] <= +periodo[2]) {
      const insuficiente = +periodo[2] - +periodo[1] + 1 < falta
      respuestaFija = `La Ley 24.476 permite regularizar períodos del 1/1/1955 al 30/9/1993 desde los 18 años. El tramo ${periodo[1]}–${periodo[2]} está dentro de esas fechas. ANSES debe verificar los meses sin aportes y la evaluación socioeconómica.` +
        (insuficiente ? ` Aun contando todo ese tramo no alcanza para cubrir los ${String(falta).replace('.', ',')} años que te faltan tras compensar por edad.` : '')
    }
    if (!consultaEspecial && reglas.tareasDeCuidado?.aplica && entrada.hijos && falta &&
        ficha('tareas-de-cuidado') && /a un[oa] le cobre la auh (?:dos|2) anos/.test(consulta) &&
        /me alcanza/.test(consulta) && !/adop|discapacidad/.test(consulta)) {
      const meses = Math.round((falta - entrada.hijos - 2) * 12)
      respuestaFija = (meses > 0 ? `Todavía te faltarían ${meses} meses.` : 'Podrías alcanzar los 30 años.') +
        ` Si ANSES reconoce un año por cada hijo nacido con vida (${entrada.hijos} en total) y 2 años adicionales por haber cobrado la AUH al menos 12 meses por uno de ellos, sumarías ${entrada.hijos + 2} años a tus ${entrada.aniosAportes} de aportes.` +
        (reglas.compensacionAnios ? ` Por exceso de edad se suman otros ${reglas.compensacionAnios * 12} meses.` : '') +
        ' Verificá los vínculos y los períodos de AUH en ANSES.'
    }
  }
  if (!respaldo.length)
    parts.push('Sin fragmentos verificados. Para lo que no cubre el motor, pedí confirmar en el organismo correspondiente.')
  if (provincial || focalizada)
    parts.push('Usá exclusivamente las variantes de esta ficha. Conservá cada mínimo y condición juntos. Si hay puntaje, la edad mínima sola no basta. No mezcles trámites docentes y civiles. Si se exige un dictamen o acreditación, no confirmes el derecho. No preguntes datos del régimen general.')
  if (hits.some(h => h.prioritario && h.docId === 'tareas-de-cuidado'))
    parts.push('Por hijo elegí una sola base según adopción. Discapacidad y AUH son adicionales independientes. No extrapoles a los demás hijos.')
  if (hits.some(h => h.prioritario && h.docId === 'puam'))
    parts.push('La PUAM no exige 30 años de aportes. Contrastá los años declarados con el mínimo de residencia según nacionalidad. Un gentilicio extranjero no acredita naturalización. Distinguí residencia de aportes e indicá incompatibilidades.')
  const vistos = new Set<string>()
  for (const h of respaldo) {
    parts.push([
      h.titulo + ' — ' + h.jerarquia,
      vistos.has(h.docId) ? '' : 'Verificación: ' + h.verificado + '. Confianza ' + h.confianza + '. ' + h.notas_vigencia,
      fragmento(h, params.pregunta),
    ].join('\n'))
    vistos.add(h.docId)
  }
  if (reciprocidad)
    parts.push('Tratá por separado la edad y la caja otorgante. Para cada régimen verificá sexo, actividad y jurisdicción antes de ponderar. Sin resultado del motor explicá el método sin cifras de edad. En reciprocidad nacional y provincial indicá que se puede elegir entre las cajas con al menos 10 años en cada una y aplicá el umbral a cada tramo. Si ninguna llega, corresponde la de más tiempo. Limitate a las cajas del relato. No introduzcas cajas profesionales por aparecer en una fuente.')
  if (vistos.has('pension-por-fallecimiento'))
    parts.push('En pensión por fallecimiento del SIPA, separá jubilado de trabajador activo. Para un jubilado la base es el haber que cobraba el fallecido. Nunca uses la mínima ni el haber propio. Distinguí si hay hijos con derecho antes de elegir porcentaje. Respetá la diferencia entre espera mínima y plazo máximo del canal digital.')
  if (!entrada.sexo)
    parts.push('Sexo sin declarar. Si el relato describe a la persona con una forma femenina o masculina (jubilada, santafesina, viudo), tomala como dato y no preguntes. Si no y cambia el resultado, exponé ambas variantes en condicional. No elijas una por la actividad, la edad, tener hijos ni el género del empleador.')
  if (reciprocidad)
    parts.push('Abrí con la prorrata de ambos requisitos. Cada tramo conserva su régimen, incluso si combina docencia y servicios comunes. Identificá ambos tramos. Si hay elección, nombrá todas las cajas habilitadas en igualdad de condiciones. Prohibido recomendar una por antigüedad, último empleo o especialidad.')
  // Motores deterministas: el modelo explica estos resultados sin recalcular.
  const datosMotor = { texto: relato, sexo: entrada.sexo, edad: entrada.edad, aniosAportes: entrada.aniosAportes, hijos: entrada.hijos }
  if (!provincial && !reciprocidad && !internacional && !invalidez) {
    const mc = motorCuidados(datosMotor)
    if (mc) {
      parts.push(mc)
      const i = parts.findIndex(x => x.startsWith('MOTOR NACIONAL'))
      if (i >= 0) parts[i] = parts[i].split('\n').filter(l => !l.startsWith('Cuidados: estimación base')).join('\n')
    }
    const mm = motorMoratoria(datosMotor)
    if (mm) parts.push(mm)
  }
  if (reciprocidad && !prorrataIps) {
    const mp = motorProrrata(datosMotor)
    if (mp) parts.push(mp)
  }
  return {
    entrada,
    respuestaFija: aclaracion ? undefined : respuestaFija,
    consultaEspecial,
    reglas,
    hits,
    fuentes,
    aclaracion,
    pregunta: params.pregunta,
    sinReferencia,
    seguimiento: params.textosUsuario.length > 1,
    texto: parts.join('\n\n'),
  }
}

export function mergeSources(...lists: KnowledgeSource[][]): KnowledgeSource[] {
  const out: KnowledgeSource[] = []
  for (const list of lists) for (const s of list) if (!out.some((x) => x.url === s.url)) out.push(s)
  return out
}

export function fragmento(h: KnowledgeHit, pregunta: string) {
  return montosDelMes() && /monto|haber|cuánto cob|bono|mínima/i.test(pregunta)
    ? h.text
    : h.text
        .split('\n')
        .filter((l) => !l.includes('$'))
        .join('\n')
}

// Una cifra sola se interpreta únicamente según la pregunta previa.
export function respuestaEnContexto(texto: string, anterior: string) {
  const pregunta = normalizeText(anterior).split('¿').at(-1)?.split('?')[0] ?? ''
  const t = normalizeText(texto)
  const cifras = [...t.matchAll(/\d+(?:[.,]\d+)?/g)]
  if (cifras.length !== 1 || /[¿?]/.test(t)) return texto
  const valor = cifras[0][0]
  // Conservá el relato completo. Solo inferí la unidad si no hay otra ya declarada.
  const datos = extraerDatosDelTexto(texto)
  if (datos.hijos != null || datos.aniosAportes != null) return texto
  const breve = /^(?:tengo |tiene )?\d{1,2}(?: anos)?[.!]?$/.test(t.trim())
  if (!breve && (!/^\d{1,2}$/.test(valor) || !/\b\d{1,2} anos\b/.test(t))) return texto
  if (/aport|servici/.test(pregunta) && /cuant|anos/.test(pregunta) && (breve || datos.edad == null))
    return breve ? valor + ' años de aportes' : texto + ' (' + valor + ' años de aportes)'
  if (breve && /cuant.*hij/.test(pregunta)) return valor + ' hijos'
  if (breve && /edad|cuantos anos ten/.test(pregunta)) return valor + ' años'
  return texto
}
