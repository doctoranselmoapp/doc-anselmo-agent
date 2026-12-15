import { PROVINCIAS } from '../profile'
import { normalizeText } from './text'
import type { KnowledgeChunk, KnowledgeSource } from './types'

export function origen(f: KnowledgeSource) {
  if (f.pendiente) return 'A verificar'
  try {
    const host = new URL(f.url).hostname
    return /\.(gob|gov)\.ar$/.test(host) ? 'Oficial' : 'Secundaria o institucional'
  } catch {
    return 'A verificar'
  }
}
export function tema(text: string) {
  return normalizeText(text)
    .replace(/_/g, ' ')
    .replace(/\b(?:pba|bonaerenses?)\b/g, 'buenos aires')
    .replace(/ciudad (autonoma )?de buenos aires/g, 'caba')
    .replace(/\bsantafesin[oa]s?\b/g, 'santa fe')
    .replace(/\bpampean[oa]s?\b/g, 'la pampa')
    .replace(/\bfueguin[oa]s?\b/g, 'tierra del fuego')
    .replace(/\bchaquen[oa]s?\b/g, 'chaco')
    .replace(/\bcordobes(?:a|es|as)?\b/g, 'cordoba')
    .replace(/\bentrerrian[oa]s?\b/g, 'entre rios')
    .replace(/\bcorrentin[oa]s?\b/g, 'corrientes')
    .replace(/\bchubutenses?\b/g, 'chubut')
    .replace(/\bneuquin[oa]s?\b/g, 'neuquen')
    .replace(/\bmisioner[oa]s?\b/g, 'misiones')
    .replace(/\bformosen[oa]s?\b/g, 'formosa')
    .replace(/\bsantacrucen[oa]s?\b/g, 'santa cruz')
    .replace(/contador\w*/g, 'ciencias economicas')
}
const profesiones =
  /abogad|escriban|medic[oa]|ingenier|arquitect|ciencias economicas|odontolog|farmaceutic|psicolog|bioquimic|kinesiolog|veterinari/g
export function coincidencia(doc: string, seccion: string, q: string) {
  const s = tema(seccion)
  // Las fichas locales se seleccionan por jurisdicción antes de la búsqueda léxica.
  if (doc.startsWith('caja-') || doc === 'ciudad-de-buenos-aires-empleados') return 0
  if (doc === 'casos-provincia-y-nacion' && !/reciprocidad|mixtos|dos cajas/.test(q)) return 0
  if (doc === 'cajas-provinciales') return /cajas? provinciales?/.test(q) ? 1 : 0
  if (doc === 'cajas-profesionales') {
    const oficios = q.match(profesiones)
    if (oficios?.length && !oficios.some((o) => s.includes(o))) return 0
    if (!oficios && s.match(profesiones)) return 0
    const zonas = PROVINCIAS.map(tema).filter((z) => q.includes(z))
    if (zonas.length && !zonas.some((z) => s.includes(z))) return 0
    if (!zonas.length && PROVINCIAS.some((z) => s.includes(tema(z)))) return 0
    if (zonas.length) return 5
  }
  if (doc === 'docentes' && q.includes('docente') && s.includes('universitario') !== q.includes('universitario'))
    return 0
  return 1
}

const ciudad = 'ciudad-de-buenos-aires-empleados'
const aliases: [RegExp, string][] = [
  [/\binsssep\b/, 'caja-chaco'],
  [/\bissn\b/, 'caja-neuquen'],
  [/\bissys\b/, 'caja-chubut'],
  [/\bcpsptf\b/, 'caja-tierra-del-fuego'],
  [/\b(caba|gcba|capital federal|porten[oa]s?)\b/, ciudad],
]

export const exterior = /\b(?:exterior|otro pais|convenios? internacionales?|belgica|bolivia|brasil|chile|colombia|corea del sur|ecuador|el salvador|eslovenia|espana|francia|grecia|israel|italia|luxemburgo|paraguay|peru|portugal|republica dominicana|uruguay|paraguay[oa]|bolivian[oa]|chilen[oa]|uruguay[oa]|peruan[oa]|brasilen[oa]|italian[oa]|espanola?)\b/
export const retiro = /invalidez|incapacidad laboral|incapacidad del? \d+|\d+\s*% de incapacidad/

export function prioridades(chunks: KnowledgeChunk[], pregunta: string, perfil: string) {
  const q = tema(pregunta)
  const contexto = tema(perfil)
  const todo = q + ' ' + contexto
  const docente = /docent|maestr|profe(?:sor)?|frente a(l)? (aula|alumnos)/.test(todo)
  const seleccion: KnowledgeChunk[] = []
  function agregar(doc: string, patron: RegExp) {
    const hit = chunks.find(c => c.docId === doc && patron.test(tema(c.seccion)))
    if (hit && !seleccion.includes(hit)) seleccion.push(hit)
  }
  function jurisdiccion(t: string) {
    return aliases.find(([re]) => re.test(t))?.[1] ??
      chunks.find(c => c.docId.startsWith('caja-') &&
        c.provincias.some(z => t.includes(tema(z).replace(/-/g, ' '))))?.docId
  }
  const ips = /\bips\b/.test(todo)
  const local = jurisdiccion(q) ?? jurisdiccion(contexto) ?? (ips ? 'caja-buenos-aires-ips' : undefined)
  const mixta = /reciprocidad|caja otorgante|aportes mixtos|dos cajas/.test(todo) ||
    (/\banses\b/.test(todo) && (ips || /caja provincial/.test(todo) || !!local && /caja|municipal|provincial/.test(todo)))
  if (mixta) {
    const doc = 'reciprocidad-y-computo-de-servicios'
    if (local === 'caja-buenos-aires-ips') agregar('casos-provincia-y-nacion', /docente/)
    else {
      agregar(doc, /otorgante/.test(q) ? /otorgante/ : /^que es/)
      agregar(doc, /que hacer/)
    }
  }
  const puam = /puam|pension universal|adulto mayor/.test(q)
  const fallecimiento = /falleci|murio|viud|defuncion|pension (por muerte|derivada)|se murio/.test(q)
  if (fallecimiento) {
    const doc = 'pension-por-fallecimiento'
    agregar(doc, /quien puede/)
    agregar(doc, /cuanto/)
    agregar(doc, /era jubilado/)
    agregar(doc, /trabajaba/)
  }
  if (puam) {
    agregar('puam', /requisitos/)
    agregar('puam', /trabajo/)
    agregar('puam', /cuanto/)
  }
  const regularizar = /moratoria|24\.?476|27\.?705|(?:comprar|regularizar|pagar).{0,30}(?:anos|periodos|aportes|meses)/.test(q)
  if (regularizar) {
    const doc = 'moratoria-ley-24476'
    agregar(doc, /27\.?705|cerr/.test(q) ? /cerrada/ : /^que es/)
    if (/cuota|descuent|pag|cost|precio|cuanto|sale|valor/.test(q)) agregar(doc, /cuanto cuesta/)
    agregar(doc, /periodos/)
    agregar(doc, /quien puede/)
    agregar(doc, /cerrada/)
    if (!/cuota|costo|precio/.test(q)) agregar(doc, /combinaciones/)
  }
  if (!fallecimiento && !puam && /auh|\bhij[oa]s?\b|tareas de cuidado|soy (madre|mama)/.test(q)) {
    agregar('tareas-de-cuidado', /cuanto/)
    agregar('tareas-de-cuidado', /requisitos/)
  }
  if (!puam && exterior.test(todo)) {
    agregar('convenios-internacionales', /para que sirven/)
    agregar('extranjeros', /origen/)
    agregar('convenios-internacionales', /paises con convenio/)
    agregar('convenios-internacionales', /que hacer/)
  } else if (/extranjer|inmigrante/.test(q)) {
    agregar('extranjeros', /puam|sin aportes/.test(q) ? /sin aportes/ : /con aportes/)
    agregar('extranjeros', /pais|convenio|exterior/.test(q) ? /origen/ : /sin aportes/)
  }
  if (retiro.test(q) || (!seleccion.length && /discapacidad|ceguera/.test(q)))
    agregar('invalidez-y-discapacidad', retiro.test(q) ? /invalidez/ : /ceguera/.test(q) ? /ceguera/ : /discapacidad/)

  const explicita = /\b(ips|issn|issys|insssep|cpsptf|cps|caja|municipal|provincial|gcba)\b|emplead[oa] public/.test(todo)
  if (!mixta && !seleccion.length && (!local || !explicita && /anses|nacional|universitari/.test(todo))) {
    if (!local && (explicita || /estatal/.test(q)) && PROVINCIAS.some(z => todo.includes(tema(z))))
      agregar('cajas-provinciales', /quien se jubila/)
    if (docente && !ips) {
      if (/universitari/.test(todo)) agregar('docentes', /universitari/)
      else {
        agregar('docentes', /requisitos/)
        if (/frontera/.test(q)) agregar('docentes', /frontera/)
        if (/mixt|comun/.test(q)) agregar('docentes', /mixtos/)
        if (/document|certific|papel/.test(q)) agregar('docentes', /documentacion/)
        agregar('docentes', /cuanto/)
      }
    } else if (/domestic|casas? (?:particulares?|de familia)/.test(todo)) {
      agregar('casas-particulares', /mes cuenta/)
      agregar('casas-particulares', /requisitos/)
      agregar('casas-particulares', /que hacer/)
    } else if (/monotribut|autonom/.test(todo)) {
      const doc = 'autonomos-y-monotributistas'
      agregar(doc, /requisitos/)
      agregar(doc, /monotributo social/.test(todo) ? /social/ : /monotribut/.test(todo) ? /monotributistas/ : /categorias/)
      agregar(doc, /que hacer/)
    }
  }
  if (!local && !mixta && !docente && !seleccion.length) {
    if (/\bbono/.test(q)) agregar('montos-vigentes', /bono extraordinario/)
    if (/trabajando|reingreso|volver a trabajar/.test(q)) {
      agregar('jubilacion-y-trabajo', /seguir trabajando/)
      agregar('jubilacion-y-trabajo', /excepciones/)
      agregar('sipa-requisitos-y-calculo', /requisitos generales/)
    }
  }
  if (!local && !seleccion.length && !explicita && !todo.match(profesiones)) {
    if (/document|papeles|iniciar|turno|historia laboral/.test(q)) {
      const doc = 'tramite-jubilacion-anses'
      agregar(doc, /paso 1/)
      agregar(doc, /paso 2/)
      agregar(doc, /paso 4/)
    } else if (/jubilar|aportes|anos/.test(q) && !/rural|construccion|insalubre|pension|trabajando|haber|monto|bono|pami|militar|policia|diferencial|investigador|profesional/.test(todo)) {
      agregar('sipa-requisitos-y-calculo', /requisitos generales/)
      agregar('sipa-requisitos-y-calculo', /compensacion/)
    }
  }
  const general = seleccion[0]?.docId === 'sipa-requisitos-y-calculo'
  if (!local && !mixta && (general || regularizar) && !puam &&
      /faltan|sin aportes|pocos aportes|opciones|alternativas|no (?:llego|alcanzo)|\b(?:[1-9]|[12]\d) anos (?:de aportes|aportados)/.test(q)) {
    agregar('puam', /requisitos/)
    agregar('jubilacion-y-trabajo', /edad avanzada/)
    agregar('moratoria-ley-24476', /quien puede/)
    agregar('moratoria-ley-24476', /combinaciones/)
  }
  if (/caja profesional|profesional de/.test(todo) && !docente && !ips) return seleccion
  const soloUbicacion = !docente && !explicita && /moratoria|puam|monotribut|autonom|construccion|pension|rural|domestic|pami/.test(todo)
  if (!local || soloUbicacion || (!explicita && (seleccion.length || todo.match(profesiones) ||
    /universitari|\banses\b|\bvivo en\b|privad[oa]/.test(todo)))) return seleccion
  if (local === ciudad) {
    if (docente) agregar(local, /docentes/)
    agregar(local, /no tiene/)
    return seleccion
  }
  if (/cubre|afiliad|corresponde/.test(q)) agregar(local, /quien cubre/)
  if (/otorgante/.test(q)) agregar(local, /caja otorgante/)
  if (mixta && local !== 'caja-buenos-aires-ips') agregar(local, /tambien aportaste/)
  if (/haber|cobr|porcentaje/.test(q)) agregar(local, /cuanto/)
  if (/reforma/.test(q)) agregar(local, /reforma/)
  if (/tramite|papeles|document|certific/.test(q)) agregar(local, /tramite/)
  const anteriores = seleccion.length
  if (docente) agregar(local, /^docentes/)
  if (seleccion.length === anteriores)
    agregar(local, /^(requisitos|jubilacion ordinaria|regimen general|escalafon general)/)
  agregar(local, /^(contacto|tramite)/)
  return seleccion
}
