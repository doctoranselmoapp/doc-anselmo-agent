import MiniSearch from 'minisearch'
import { MINISEARCH_OPTIONS } from '@/lib/knowledge/options'
import { normalizeText } from '@/lib/knowledge/text'
import type { KnowledgeChunk, KnowledgeIndexFile, KnowledgeSource } from '@/lib/knowledge/types'

export type SearchContext = {
  /** Palabras del perfil (actividades, provincia) para dar prioridad a lo que aplica. */
  aplicaA?: string[]
  provincia?: string
}

export type KnowledgeHit = KnowledgeChunk & { score: number }

export type KnowledgeSearcher = {
  size: number
  documentos: number
  search(query: string, ctx?: SearchContext, limit?: number): KnowledgeHit[]
}

function overlaps(values: string[], wanted: string[]): boolean {
  if (!values.length || !wanted.length) return false
  const norm = (x: string) => normalizeText(x).replace(/[-_]+/g, ' ').trim()
  const v = values.map(norm)
  return wanted.some(w => {
    const n = norm(w)
    return n.length > 2 && v.some(x => x.includes(n) || n.includes(x))
  })
}

export function createSearcher(index: KnowledgeIndexFile): KnowledgeSearcher {
  const byId = new Map(index.chunks.map(c => [c.id, c]))
  const mini = index.chunks.length
    ? MiniSearch.loadJSON<KnowledgeChunk>(JSON.stringify(index.miniSearch), MINISEARCH_OPTIONS)
    : null

  return {
    size: index.chunks.length,
    documentos: index.documentos,
    search(query, ctx = {}, limit = 4) {
      if (!mini || !query.trim()) return []
      const results = mini.search(query, {
        prefix: term => term.length >= 4,
        fuzzy: term => (term.length >= 6 ? 0.2 : false),
        combineWith: 'OR',
        boost: { titulo: 2, seccion: 1.5, aplicaAText: 1.5 },
        boostDocument: id => {
          const chunk = byId.get(String(id))
          if (!chunk) return 1
          let boost = 1
          if (ctx.aplicaA && overlaps(chunk.aplicaA, ctx.aplicaA)) boost *= 1.6
          if (ctx.provincia && chunk.provincias.length) {
            boost *= overlaps(chunk.provincias, [ctx.provincia]) ? 1.4 : 0.7
          }
          return boost
        },
      })
      const hits: KnowledgeHit[] = []
      const perDoc = new Map<string, number>()
      for (const r of results) {
        const chunk = byId.get(String(r.id))
        if (!chunk) continue
        const n = perDoc.get(chunk.docId) ?? 0
        if (n >= 2) continue
        perDoc.set(chunk.docId, n + 1)
        hits.push({ ...chunk, score: r.score })
        if (hits.length >= limit) break
      }
      return hits
    },
  }
}

export function sourcesFromHits(hits: Pick<KnowledgeChunk, 'titulo' | 'fuentes'>[]): KnowledgeSource[] {
  const out: KnowledgeSource[] = []
  for (const h of hits) {
    for (const f of h.fuentes) {
      if (out.some(s => s.url === f.url)) continue
      out.push({ titulo: f.titulo && f.titulo !== f.url ? f.titulo : labelFromUrl(f.url), url: f.url })
    }
  }
  return out
}

/** Etiqueta legible para una fuente sin título: dominio + ruta corta. */
export function labelFromUrl(url: string): string {
  try {
    const u = new URL(url)
    const path = decodeURIComponent(u.pathname).replace(/\/+$/, '')
    const short = path.length > 60 ? path.slice(0, 57) + '…' : path
    return u.hostname.replace(/^www\./, '') + short
  } catch {
    return url
  }
}
