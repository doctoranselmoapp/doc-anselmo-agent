import { PROVINCIAS } from '../profile'
import { normalizeText } from './text'
import type { KnowledgeSource } from './types'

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
    .replace(/\bpba\b/g, 'buenos aires')
    .replace(/ciudad (autonoma )?de buenos aires/g, 'caba')
    .replace(/contador\w*/g, 'ciencias economicas')
}
const profesiones =
  /abogad|escriban|medic[oa]|ingenier|arquitect|ciencias economicas|odontolog|farmaceutic|psicolog|bioquimic|kinesiolog|veterinari/g
export function coincidencia(doc: string, seccion: string, q: string) {
  const s = tema(seccion)
  if (doc === 'cajas-provinciales' && q.match(profesiones) && !/docente|publico|provincial|municipal/.test(q))
    return 0
  if (doc === 'cajas-profesionales') {
    const oficios = q.match(profesiones)
    if (oficios?.length && !oficios.some((o) => s.includes(o))) return 0
    if (!oficios && s.match(profesiones)) return 0
  }
  if (doc === 'cajas-provinciales' || doc === 'cajas-profesionales') {
    const zonas = PROVINCIAS.map(tema).filter((z) => q.includes(z))
    if (zonas.length && !zonas.some((z) => s.includes(z))) return 0
    if (!zonas.length && PROVINCIAS.some((z) => s.includes(tema(z)))) return 0
    if (zonas.length) return 5
  }
  if (doc === 'docentes' && q.includes('docente') && s.includes('universitario') !== q.includes('universitario'))
    return 0
  return 1
}
