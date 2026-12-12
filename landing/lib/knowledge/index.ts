import 'server-only'
import indexData from '@/lib/knowledge/generated/knowledge-index.json'
import { createSearcher, type KnowledgeSearcher } from '@/lib/knowledge/search'
import type { KnowledgeIndexFile } from '@/lib/knowledge/types'

let searcher: KnowledgeSearcher | null = null

/** Buscador sobre el índice generado en build (scripts/build-knowledge-index.ts). */
export function getKnowledgeSearcher(): KnowledgeSearcher {
  if (!searcher) searcher = createSearcher(indexData as unknown as KnowledgeIndexFile)
  return searcher
}
