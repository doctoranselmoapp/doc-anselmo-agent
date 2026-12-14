// Arma el contexto de cada consulta: perfil + datos del mensaje -> motor de
// reglas + búsqueda en la base de conocimiento. Lo usan el chat real y el demo.
import { normalizeText } from '@/lib/knowledge/text'
import { sourcesFromHits, type KnowledgeHit, type KnowledgeSearcher } from '@/lib/knowledge/search'
import type { KnowledgeSource } from '@/lib/knowledge/types'
import { PROVINCIAS, describePerfil, perfilKeywords, sanitizePerfil, type Perfil } from '@/lib/profile'
import {
  evaluarRequisitosGenerales,
  montosDelMes,
  type EntradaReglas,
  type ResultadoReglas,
} from '@/lib/rules/engine'

import { desglose } from './rules/scenarios'
const ACTIVIDAD_KEYWORDS: [RegExp, string][] = [
  [/construccion/, 'construccion'],
  [/insalubre|diferencial/, 'diferencial'],
  [/dependencia|emplead[oa] privad/, 'relacion_dependencia'],
  [/docente universitari|profesor[a]? universitari/, 'docente_universitario'],
  [/docente|maestr|profesor|frente al? (aula|curso|alumnos|grado)/, 'docente'],
  [/investigador|conicet/, 'investigador'],
  [/rural|agrari|campo|peon/, 'trabajador_rural'],
  [/casas particulares|empleada domestica|servicio domestico/, 'casas_particulares'],
  [/monotribut/, 'monotributo'],
  [/autonom/, 'autonomo'],
  [/policia|militar|gendarm|prefectura|fuerzas/, 'fuerzas_seguridad'],
  [/municipal|municipio/, 'empleado_publico_municipal'],
  [/abogad/, 'profesional_abogado'],
  [/escriban/, 'profesional_escribano'],
  [/medic[oa]/, 'profesional_medico'],
  [/ingenier|arquitect/, 'profesional_ingeniero_arquitecto'],
  [/contador|ciencias economicas/, 'profesional_contador'],
  [/exterior|otro pais|espana|italia/, 'aportes_exterior'],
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
  if (/\b(mujer|madre|mama|señora|senora|jubilada)\b/.test(t)) out.sexo = 'mujer'
  else if (/\b(padre|papa|varon|hombre|señor|senor)\b/.test(t)) out.sexo = 'varon'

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
  const totales = [
    ...t.matchAll(/\baport[eo]\s+(\d{1,2}(?:[.,]\d{1,2})?)\s+anos\b(?!\s+(?:como|en|de aportes?|de servicios?|aportados))/g),
    ...t.matchAll(
      /(?<![.,\d])(\d{1,2}(?:[.,]\d{1,2})?)(?:\s+anos)?\s+(?:de\s+aportes?|aportad[oa]s?|de\s+servicios?)/g,
    ),
  ]
  // Normalizar el oficio antes de la duración permite contar cada tramo una sola vez.
  const tramos = t.replace(/\bcomo (autonom[oa]|monotributista|docente) (\d{1,2} anos)\b/g, '$2 como $1')
  const periodos = [
    ...tramos.matchAll(/(?<![.,\d])(\d{1,2}(?:[.,]\d{1,2})?)(?:\s+anos)?\s+(?:frente al?|en|como|trabajados)\b/g),
  ]
  const valor = (m: RegExpMatchArray) => Number(m[1].replace(',', '.'))
  if (/\b(sin aportes|cero aportes|no (?:tengo|tiene) aportes|nunca aporte)\b/.test(t)) out.aniosAportes = 0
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
  if (hijos) out.hijos = /^\d/.test(hijos[1]) ? Number(hijos[1]) : cantidades.indexOf(hijos[1].replace(/^una$/, 'un'))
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
  const provincia = PROVINCIAS.find(nombre => t.includes(normalizeText(nombre)))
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
  pregunta?: string
  seguimiento?: boolean
  sinReferencia?: boolean
}

const MAX_CHUNK_IN_PROMPT = 420
const MAX_HITS = 5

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
  const reglas = evaluarRequisitosGenerales(entrada)
  const aplicaA = [...perfilKeywords(params.perfil), ...(entrada.actividades ?? [])]
  const searchCtx = { aplicaA, provincia: entrada.jurisdicciones?.[0] }
  // 1) La pregunta sola (lo que pregunta ahora), 2) pregunta + perfil, 3) la caja provincial si aplica.
  const actividades = entrada.actividades ?? []
  const queries: [string, number][] = [[params.pregunta, 2]]
  if (entrada.hijos && /hij|crié|cuidad/i.test(params.pregunta))
    queries.unshift(['reconocimiento de aportes por tareas de cuidado hijos', 1])
  if (actividades.some((a) => a.startsWith('profesional_')) && searchCtx.provincia) {
    queries.unshift([actividades.join(' ') + ' ' + searchCtx.provincia, 1])
  }
  if (aplicaA.length)
    queries.push([[...new Set(aplicaA.map((a) => a.replace(/_/g, ' ')))].join(' ') + ' requisitos jubilacion', 2])
  if (searchCtx.provincia && actividades.some((a) => a === 'docente' || a.startsWith('empleado_publico'))) {
    queries.push([
      'caja provincial ' +
        searchCtx.provincia +
        ' ' +
        actividades.map((a) => a.replace(/_/g, ' ')).join(' ') +
        ' requisitos',
      2,
    ])
  }
  queries.push([[params.pregunta, ...aplicaA].join(' '), 2])
  const sinReferencia = !params.searcher.search(params.pregunta, searchCtx, 3).some((h) => h.fuentes.length)
  const provincial = entrada.cajas?.includes('Provincial')
  const ips = provincial && params.textosUsuario.some(t => /\bips\b/i.test(t))
  if (ips) queries.unshift(['Buenos Aires IPS requisitos', 3])
  const hits: KnowledgeHit[] = []
  for (const [q, n] of queries) {
    let added = 0
    for (const h of params.searcher.search(q, searchCtx, n + 3)) {
      if (hits.length >= MAX_HITS || added >= n) break
      if (!entrada.simulado && /caso simulado/i.test(h.jerarquia)) continue
      if (provincial && (h.ambito !== 'provincial' ||
        !(ips ? /\bIPS\b/i.test(h.seccion) : searchCtx.provincia && normalizeText(h.seccion).includes(normalizeText(searchCtx.provincia))) ||
        /24\.?016/.test(h.text))) continue
      if (hits.some((x) => x.id === h.id)) continue
      hits.push(h)
      added++
    }
  }
  const relevantes = sourcesFromHits(hits)
  const fuentes = mergeSources(relevantes.slice(0, 2), provincial ? [] : reglas.fuentes, relevantes).slice(
    0,
    Math.max(8, reglas.fuentes.length + 2),
  )

  const parts: string[] = []
  const perfilTxt = describePerfil(sanitizePerfil(entrada))
  parts.push(
    'DATOS DECLARADOS (si el relato contradice la interpretación, pedí aclaración):\n' +
      (perfilTxt || 'usá los datos del diálogo'),
  )

  if (provincial)
    parts.push(
      'NO VERIFICADO: requisitos y trámites de esta caja provincial. Empezá diciendo que no tenés los requisitos verificados y recomendá confirmarlos en ' +
      (ips ? 'el IPS' : 'su caja') +
      '. No des cifras, listas de documentación ni instrucciones de trámite. Ofrecé ordenar períodos y empleadores, identificar servicios a certificar o preparar preguntas sobre edad y servicios. Con aportes mixtos, sugerí consultar qué caja otorga la jubilación.',
    )
  else parts.push('MOTOR NACIONAL: cálculos y reglas bajo supuestos declarados. No verifica vigencia de moratorias ni trámites:\n' + resumirReglas(reglas))
  if (!provincial && /puam|pension universal|adulto mayor/i.test(normalizeText(params.pregunta))) {
    parts.push(
      'DATO FIJO PUAM: Pensión Universal para el Adulto Mayor (Ley 27.260). Desde los 65 años, para quien no alcanza una jubilación. Paga el 80% del haber mínimo. Es incompatible con trabajar (salvo monotributo social) y con cobrar otra jubilación o pensión. No deja pensión por fallecimiento.',
    )
  }
  if (sinReferencia)
    parts.push(
      'No hay fuente específica para esta pregunta. Los fragmentos del perfil son solo orientación general. Pedí confirmar en el organismo.',
    )
  if (!montosDelMes()) parts.push('Los importes de las fichas pueden estar desactualizados. Omití montos.')
  // La cobertura provincial actual es de referencia, sin requisitos validados.
  const respaldo = provincial ? [] : hits.filter(h =>
    h.ambito !== 'provincial' && h.verificado && h.confianza === 'alta' &&
    h.fuentes.some(f => !f.pendiente && f.url) && !/caso simulado/i.test(h.jerarquia),
  )
  if (respaldo.length) {
    parts.push(
      'FUENTES VERIFICADAS A LA FECHA INDICADA: solo lo explícito y aplicable. Respetá las notas de vigencia.\n' +
        respaldo.slice(0, 3)
          .map(h => h.titulo + ' (' + h.verificado + ') ' + h.notas_vigencia +
            '\n' + fragmento(h, params.pregunta).slice(0, MAX_CHUNK_IN_PROMPT))
          .join('\n\n'),
    )
  } else if (!provincial) {
    parts.push('Sin fragmentos verificados. Para lo que no cubre el motor, indicá que lo confirme en ANSES.')
  }
  return {
    entrada,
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
