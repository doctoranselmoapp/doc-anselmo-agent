export type KnowledgeSource = {
  titulo: string
  url: string
  verificado?: string
  confianza?: string
  notas_vigencia?: string
  pendiente?: boolean
}

/** Un fragmento (sección H2/H3) de un archivo de knowledge. */
export type KnowledgeChunk = {
  /** id único del fragmento: <docId>#<n> */
  id: string
  docId: string
  /** Título del documento (frontmatter titulo o primer H1). */
  titulo: string
  /** Título de la sección (H2/H3) o el título del documento para la intro. */
  seccion: string
  jerarquia: string
  notas_vigencia: string
  text: string
  ambito: string
  aplicaA: string[]
  provincias: string[]
  fuentes: KnowledgeSource[]
  verificado: string
  confianza: string
  path: string
}

export type KnowledgeIndexFile = {
  version: 1
  generatedAt: string
  documentos: number
  chunks: KnowledgeChunk[]
  /** MiniSearch serializado (toJSON). */
  miniSearch: unknown
}
