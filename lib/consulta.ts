// Arma el contexto de cada consulta: perfil + datos del mensaje -> motor de
// reglas + búsqueda en la base de conocimiento. Lo usan el chat real y el demo.
import { normalizeText } from '@/lib/knowledge/text'
import { sourcesFromHits, type KnowledgeHit, type KnowledgeSearcher } from '@/lib/knowledge/search'
import type { KnowledgeSource } from '@/lib/knowledge/types'
import { describePerfil, perfilKeywords, type Perfil } from '@/lib/profile'
import { evaluarRequisitosGenerales, formatPesos, type EntradaReglas, type ResultadoReglas } from '@/lib/rules/engine'

const ACTIVIDAD_KEYWORDS: [RegExp, string][] = [
  [/docente universitari|profesor universitari/, 'docente_universitario'],
  [/docente|maestr|profesor|frente a (curso|alumnos|grado)/, 'docente'],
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
  [/contador/, 'profesional_contador'],
  [/exterior|otro pais|espana|italia/, 'aportes_exterior'],
]

const PROVINCIA_KEYWORDS: [RegExp, string][] = [
  [/\b(pba|provincia de buenos aires|prov\.? (de )?bs\.? ?as)/, 'Buenos Aires'],
  [/\b(caba|capital federal|ciudad de buenos aires)\b/, 'Ciudad Autónoma de Buenos Aires'],
  [/cordoba/, 'Córdoba'],
  [/santa fe|rosario/, 'Santa Fe'],
  [/mendoza/, 'Mendoza'],
]

/** Extrae datos simples del texto libre ("mujer de 61 años, 22 años de aportes"). Solo completa lo que falta. */
export function extraerDatosDelTexto(texto: string): EntradaReglas {
  const t = normalizeText(texto)
  const out: EntradaReglas = {}
  if (/\b(mujer|señora|senora|jubilada)\b/.test(t)) out.sexo = 'mujer'
  else if (/\b(varon|hombre|señor|senor)\b/.test(t)) out.sexo = 'varon'

  const edad = t.match(/(?:tengo|de|con)\s+(\d{2})\s+anos(?!\s+(?:de\s+aporte|aportad|frente|en\s|como|trabaj|de\s+servicio))/) ??
    t.match(/\b(\d{2})\s+anos\s*(?:,|\.|$|y\s+(?:tengo|soy))/)
  if (edad) {
    const n = Number(edad[1])
    if (n >= 18 && n <= 100) out.edad = n
  }
  let aportes = 0
  let found = false
  const reAportes = /(\d{1,2})(?:\s+anos)?\s+(?:de\s+aportes?|aportad[oa]s?|de\s+servicios?|frente\s+a\s+\w+|en\s+\w+|como\s+\w+|trabajad[oa]s?)/g
  for (const m of t.matchAll(reAportes)) {
    const n = Number(m[1])
    if (out.edad !== undefined && n === out.edad) continue
    if (n > 0 && n <= 50) {
      aportes += n
      found = true
    }
  }
  if (found) out.aniosAportes = Math.min(aportes, 60)
  const hijos = t.match(/(\d{1,2})\s+hij[oa]s?/)
  if (hijos) out.hijos = Number(hijos[1])
  else if (/\b(un|una)\s+hij[oa]\b/.test(t)) out.hijos = 1
  const actividades = ACTIVIDAD_KEYWORDS.filter(([re]) => re.test(t)).map(([, id]) => id)
  if (actividades.length) out.actividades = actividades
  const prov = PROVINCIA_KEYWORDS.find(([re]) => re.test(t))
  if (prov) out.provincia = prov[1]
  if (/sigo trabajando|todavia trabajo|estoy trabajando/.test(t)) out.sigueTrabajando = 'si'
  return out
}

export function entradaDesdePerfil(perfil: Perfil, textos: string[]): EntradaReglas {
  const delTexto = textos.reduce<EntradaReglas>((acc, txt) => ({ ...acc, ...stripUndefined(extraerDatosDelTexto(txt)) }), {})
  const base: EntradaReglas = {
    sexo: perfil.sexo,
    edad: perfil.edad,
    aniosAportes: perfil.aniosAportes,
    hijos: perfil.hijos,
    sigueTrabajando: perfil.sigueTrabajando,
    actividades: perfil.actividades,
    provincia: perfil.provincia,
  }
  // El perfil manda; el texto solo completa lo que falta. Actividades se suman.
  const merged: EntradaReglas = { ...delTexto, ...stripUndefined(base) }
  merged.actividades = Array.from(new Set([...(perfil.actividades ?? []), ...(delTexto.actividades ?? [])]))
  return merged
}

function stripUndefined<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(Object.entries(obj).filter(([, value]) => value !== undefined && !(Array.isArray(value) && value.length === 0))) as Partial<T>
}

export type ContextoConsulta = {
  entrada: EntradaReglas
  reglas: ResultadoReglas
  hits: KnowledgeHit[]
  fuentes: KnowledgeSource[]
  /** Texto compacto para inyectar en el prompt de sistema. */
  texto: string
}

const MAX_CHUNK_IN_PROMPT = 650
const MAX_HITS = 5

export function resumirReglas(r: ResultadoReglas): string {
  const lines = ['Estado (régimen general Ley 24.241): ' + r.resumen]
  if (r.edadMinima !== null) lines.push('Edad mínima: ' + r.edadMinima + ' · aportes requeridos: ' + r.aportesRequeridos + ' años (2 años de edad de más compensan 1 de aportes).')
  if (r.compensacionAnios) lines.push('Compensación por edad excedente: ' + r.compensacionAnios + ' año(s) de aportes.')
  if (r.tareasDeCuidado) lines.push('Tareas de cuidado: ' + r.tareasDeCuidado.nota + ' Estimado: ' + r.tareasDeCuidado.aniosEstimados + ' año(s).')
  for (const a of r.alternativas) lines.push('Opción ' + a.titulo + ': ' + a.detalle)
  for (const e of r.regimenesEspeciales) lines.push('Régimen especial ' + e.nombre + ': ' + e.requisitos + ' ' + (e.cumpleEdad === null ? '' : e.cumpleEdad ? 'Cumple la edad. ' : 'Todavía no cumple la edad. ') + e.nota)
  for (const w of r.advertencias) lines.push('Advertencia: ' + w)
  if (r.datosFaltantes.length) lines.push('Datos que faltan: ' + r.datosFaltantes.join('; '))
  lines.push(
    'Montos ' + r.montos.vigencia + ' (' + r.montos.norma + '): haber mínimo ' + formatPesos(r.montos.haberMinimo) + ', máximo ' + formatPesos(r.montos.haberMaximo) + ', PBU ' + formatPesos(r.montos.pbu) + ', PUAM ' + formatPesos(r.montos.puam) + '.',
  )
  return lines.join('\n')
}

export function armarContexto(params: {
  perfil: Perfil
  textosUsuario: string[]
  pregunta: string
  searcher: KnowledgeSearcher
}): ContextoConsulta {
  const entrada = entradaDesdePerfil(params.perfil, params.textosUsuario)
  const reglas = evaluarRequisitosGenerales(entrada)
  const aplicaA = [...perfilKeywords(params.perfil), ...(entrada.actividades ?? [])]
  const searchCtx = { aplicaA, provincia: entrada.provincia }
  // 1) La pregunta sola (lo que pregunta ahora), 2) pregunta + perfil, 3) la caja provincial si aplica.
  const actividades = entrada.actividades ?? []
  const queries: [string, number][] = [[params.pregunta, 2]]
  if (aplicaA.length) queries.push([[...new Set(aplicaA.map(a => a.replace(/_/g, ' ')))].join(' ') + ' requisitos jubilacion', 2])
  if (entrada.provincia && actividades.some(a => a === 'docente' || a.startsWith('empleado_publico'))) {
    queries.push(['caja provincial ' + entrada.provincia + ' ' + actividades.map(a => a.replace(/_/g, ' ')).join(' ') + ' requisitos', 2])
  }
  queries.push([[params.pregunta, ...aplicaA].join(' '), 2])
  const hits: KnowledgeHit[] = []
  for (const [q, n] of queries) {
    let added = 0
    for (const h of params.searcher.search(q, searchCtx, n + 3)) {
      if (hits.length >= MAX_HITS || added >= n) break
      if (hits.some(x => x.id === h.id)) continue
      hits.push(h)
      added++
    }
  }
  const fuentes = mergeSources(sourcesFromHits(hits), reglas.fuentes).slice(0, 8)

  const parts: string[] = []
  const perfilTxt = describePerfil(params.perfil)
  parts.push(
    'DATOS CONFIRMADOS EN EL FORMULARIO (prioridad sobre suposiciones; no volver a preguntar lo que ya figura salvo contradicción en el chat):\n' +
      (perfilTxt || 'sin datos cargados en el formulario'),
  )
  if (params.perfil.detalle) parts.push('Detalle libre del formulario: ' + params.perfil.detalle)
  parts.push('RESULTADO DEL MOTOR DE REGLAS (determinístico, usalo tal cual):\n' + resumirReglas(reglas))
  if (/puam|pension universal|adulto mayor/i.test(normalizeText(params.pregunta)) || (entrada.edad ?? 0) >= 60) {
    parts.push(
      'DATO FIJO PUAM: Pensión Universal para el Adulto Mayor (Ley 27.260). Desde los 65 años, para quien no alcanza una jubilación. Paga el 80% del haber mínimo. Es incompatible con trabajar (salvo monotributo social) y con cobrar otra jubilación o pensión. No deja pensión por fallecimiento.',
    )
  }
  if (hits.length) {
    parts.push(
      'FRAGMENTOS DE CONOCIMIENTO:\n' +
        hits
          .map((h, i) => '[' + (i + 1) + '] ' + h.titulo + ' > ' + h.seccion + (h.fuentes[0] ? ' (' + h.fuentes[0].url + ')' : '') + '\n' + h.text.slice(0, MAX_CHUNK_IN_PROMPT))
          .join('\n\n'),
    )
  } else {
    parts.push('FRAGMENTOS DE CONOCIMIENTO: no hay fragmentos para esta pregunta. No inventes; usá el motor de reglas o pedí confirmar en ANSES.')
  }
  parts.push('FUENTES DISPONIBLES PARA CITAR:\n' + fuentes.map(f => '- ' + f.titulo + ': ' + f.url).join('\n'))
  return { entrada, reglas, hits, fuentes, texto: parts.join('\n\n') }
}

export function mergeSources(...lists: KnowledgeSource[][]): KnowledgeSource[] {
  const out: KnowledgeSource[] = []
  for (const list of lists) for (const s of list) if (!out.some(x => x.url === s.url)) out.push(s)
  return out
}
