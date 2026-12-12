// Convierte archivos Markdown con frontmatter YAML en fragmentos por H2/H3
// y arma el índice de MiniSearch. Lo usan el script de build y los tests.
import MiniSearch from 'minisearch'
import { parse as parseYaml } from 'yaml'
import { MINISEARCH_OPTIONS } from '@/lib/knowledge/options'
import type { KnowledgeChunk, KnowledgeIndexFile, KnowledgeSource } from '@/lib/knowledge/types'

const MAX_CHUNK_CHARS = 1400

export type MarkdownFile = { path: string; content: string }

function asStringList(value: unknown): string[] {
  return asRawList(value).filter((v) => !/^(todas|todos|nacional)$/i.test(v))
}

function asRawList(value: unknown): string[] {
  if (value == null) return []
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean)
  return String(value)
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean)
}

function asSources(fm: Record<string, unknown>): KnowledgeSource[] {
  const out: KnowledgeSource[] = []
  const push = (titulo: string, url: string) => {
    if (!url || !/^https?:\/\//.test(url)) return
    if (out.some((s) => s.url === url)) return
    out.push({ titulo: titulo || url, url })
  }
  const raw = fm.fuentes
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string') push('', item.trim())
      else if (item && typeof item === 'object') {
        const o = item as Record<string, unknown>
        push(String(o.titulo ?? o.title ?? o.nombre ?? ''), String(o.url ?? o.link ?? ''))
      }
    }
  } else if (typeof raw === 'string') {
    push('', raw.trim())
  }
  // Formato del corpus de la raíz del repo (fuente_url / fuentes_extra).
  if (typeof fm.fuente_url === 'string') push(String(fm.titulo ?? ''), fm.fuente_url)
  if (Array.isArray(fm.fuentes_extra)) for (const u of fm.fuentes_extra) push('', String(u))
  return out
}

export function splitFrontmatter(content: string): { data: Record<string, unknown>; body: string } {
  const text = content.replace(/^\uFEFF/, '')
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
  if (!match) return { data: {}, body: text }
  let data: Record<string, unknown> = {}
  try {
    const parsed = parseYaml(match[1])
    if (parsed && typeof parsed === 'object') data = parsed as Record<string, unknown>
  } catch {
    data = {}
  }
  return { data, body: match[2] }
}

function cleanMarkdown(text: string): string {
  return text
    .replace(/\[\[([^\]|]+)(\|([^\]]+))?\]\]/g, (_m, target: string, _p, alias?: string) => alias ?? target)
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function splitLong(text: string): string[] {
  if (text.length <= MAX_CHUNK_CHARS) return [text]
  const parts: string[] = []
  let current = ''
  for (const para of text.split(/\n\n+/)) {
    if ((current + '\n\n' + para).length > MAX_CHUNK_CHARS && current) {
      parts.push(current)
      current = para
    } else {
      current = current ? current + '\n\n' + para : para
    }
  }
  if (current) parts.push(current)
  return parts.flatMap((part) => {
    if (part.length <= MAX_CHUNK_CHARS * 1.5) return [part]
    const result: string[] = []
    let block = ''
    for (const line of part.split('\n')) {
      if (block && block.length + line.length > MAX_CHUNK_CHARS) {
        result.push(block)
        block = ''
      }
      block += (block ? '\n' : '') + line
    }
    if (block) result.push(block)
    return result
  })
}

export function chunkMarkdownFile(file: MarkdownFile): KnowledgeChunk[] {
  const { data, body } = splitFrontmatter(file.content)
  const h1 = body.match(/^#\s+(.+)$/m)?.[1]?.trim()
  const docId = String(data.id ?? file.path.replace(/\.md$/i, '')).trim()
  const titulo = String(data.titulo ?? data.title ?? h1 ?? docId).trim()
  const base = {
    docId,
    titulo,
    ambito: String(data.ambito ?? data.type ?? '').trim(),
    aplicaA: asStringList(data.aplica_a),
    provincias: asStringList(data.provincias),
    fuentes: asSources(data),
    verificado: String(data.verificado ?? data.verificado_el ?? '').trim(),
    confianza: String(data.confianza ?? '').trim(),
    notas_vigencia: String(data.notas_vigencia ?? ''),
    path: file.path,
  }

  const sections: { seccion: string; padre: string; text: string }[] = []
  let parent = ''
  let currentTitle = titulo
  let buffer: string[] = []
  const flush = () => {
    const text = cleanMarkdown(buffer.join('\n'))
    if (text) sections.push({ seccion: currentTitle, padre: parent, text })
    buffer = []
  }
  for (const line of body.split(/\r?\n/)) {
    const heading = line.match(/^(#{2,3})\s+(.+)$/)
    if (heading) {
      flush()
      currentTitle = heading[2].trim()
      if (heading[1] === '##') parent = currentTitle
      continue
    }
    if (/^#\s+/.test(line)) continue
    buffer.push(line)
  }
  flush()

  function enlaces(text: string) {
    const found = new Map<string, KnowledgeSource>()
    for (const m of text.matchAll(/(?:\[([^\]\n]+)\]\()?(https?:\/\/[^\s)<>]+)/g)) {
      const url = m[2].replace(/[.,;]+$/, '')
      found.set(url, { titulo: m[1] || base.fuentes.find((f) => f.url === url)?.titulo || url, url })
    }
    return [...found.values()]
  }
  const chunks: KnowledgeChunk[] = []
  for (const section of sections) {
    for (const part of splitLong(section.text)) {
      const nested = section.padre && section.padre !== section.seccion
      const jerarquia = nested ? section.padre + ' › ' + section.seccion : section.seccion
      const seccion = nested && /^(Requisitos|Cómo se calcula)/i.test(section.seccion) ? jerarquia : section.seccion
      let fuentes = enlaces(part)
      if (!fuentes.length) fuentes = enlaces(section.text)
      if (!fuentes.length && nested) fuentes = enlaces(sections.find((s) => s.seccion === section.padre)?.text ?? '')
      if (!fuentes.length && (base.fuentes.length === 1 || (sections.length === 1 && base.fuentes.length <= 2)))
        fuentes = base.fuentes
      chunks.push({ ...base, fuentes, id: docId + '#' + chunks.length, seccion, jerarquia, text: part })
    }
  }
  return chunks
}

export function buildKnowledgeIndex(files: MarkdownFile[], now = new Date()): KnowledgeIndexFile {
  const chunks = files
    .filter((f) => !/(^|\/)README\.md$/i.test(f.path))
    .sort((a, b) => a.path.localeCompare(b.path))
    .flatMap(chunkMarkdownFile)
  const mini = new MiniSearch<KnowledgeChunk>(MINISEARCH_OPTIONS)
  mini.addAll(chunks)
  return {
    version: 1,
    generatedAt: now.toISOString(),
    documentos: new Set(chunks.map((c) => c.docId)).size,
    chunks,
    miniSearch: mini.toJSON(),
  }
}
