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
export const retiro = /invalidez|incapacidad laboral/

export function prioridades(chunks: KnowledgeChunk[], pregunta: string, perfil: string) {
  const q = tema(pregunta)
  const contexto = tema(perfil)
  const todo = q + ' ' + contexto
  const docente = /docent|maestr|profesor|frente a(l)? (aula|alumnos)/.test(todo)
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
  if (/moratoria|24\.?476|27\.?705/.test(q)) {
    const doc = 'moratoria-ley-24476'
    agregar(doc, /27\.?705|cerr/.test(q) ? /cerrada/ : /^que es/)
    agregar(doc, /periodos/)
    agregar(doc, /quien puede/)
  }
  if (/\bhij[oa]s?\b|tareas de cuidado|soy (madre|mama)/.test(q)) {
    agregar('tareas-de-cuidado', /cuanto/)
    agregar('tareas-de-cuidado', /requisitos/)
  }
  if (exterior.test(todo)) {
    agregar('extranjeros', /origen/)
    agregar('convenios-internacionales', /paises con convenio/)
    agregar('convenios-internacionales', /que hacer/)
  } else if (/extranjer|inmigrante/.test(q)) {
    agregar('extranjeros', /puam|sin aportes/.test(q) ? /sin aportes/ : /con aportes/)
    agregar('extranjeros', /pais|convenio|exterior/.test(q) ? /origen/ : /sin aportes/)
  }
  if (retiro.test(q) || /discapacidad|ceguera/.test(q))
    agregar('invalidez-y-discapacidad', retiro.test(q) ? /invalidez/ : /ceguera/.test(q) ? /ceguera/ : /discapacidad/)

  const explicita = /\b(ips|issn|issys|insssep|cpsptf|cps|caja|municipal|provincial|gcba)\b|emplead[oa] public/.test(todo)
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
