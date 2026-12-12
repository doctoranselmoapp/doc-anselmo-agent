import type { Options } from 'minisearch'
import type { KnowledgeChunk } from '@/lib/knowledge/types'
import { processTerm, tokenize } from '@/lib/knowledge/text'

/** Opciones compartidas entre el build del índice y la carga en runtime. */
export const MINISEARCH_OPTIONS: Options<KnowledgeChunk> = {
  idField: 'id',
  fields: ['titulo', 'jerarquia', 'text', 'aplicaAText', 'ambito'],
  storeFields: [],
  tokenize,
  processTerm,
  extractField: (doc, field) => {
    if (field === 'aplicaAText') return [...doc.aplicaA, ...doc.provincias].join(' ')
    const value = (doc as unknown as Record<string, unknown>)[field]
    return value == null ? '' : String(value)
  },
}
