// Genera lib/knowledge/generated/knowledge-index.json a partir de Markdown con frontmatter.
// Uso: tsx scripts/build-knowledge-index.ts [carpeta ...]
// Sin argumentos indexa knowledge/. Si la carpeta tiene _index.json (manifiesto con la lista
// de archivos), se indexan los archivos que lista; si no, todos los .md de la carpeta.
// También acepta KNOWLEDGE_DIRS (separadas por comas). Funciona aunque no haya archivos (índice vacío).
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { buildKnowledgeIndex, type MarkdownFile } from '../lib/knowledge/build'
import { resolveInsideBase } from '../lib/path-safety'

const root = resolve(__dirname, '..')
const out = resolve(process.env.KNOWLEDGE_INDEX_OUT ?? join(root, 'lib/knowledge/generated/knowledge-index.json'))
const fromEnv = (process.env.KNOWLEDGE_DIRS ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)
const dirs = (process.argv.slice(2).length ? process.argv.slice(2) : fromEnv.length ? fromEnv : ['knowledge']).map(
  (d) => resolve(root, d),
)

function walk(current: string): string[] {
  if (!existsSync(current)) return []
  return readdirSync(current).flatMap((name) => {
    const full = join(current, name)
    if (name.startsWith('.')) return []
    return statSync(full).isDirectory() ? walk(full) : name.toLowerCase().endsWith('.md') ? [full] : []
  })
}

const files: MarkdownFile[] = []
function filesFromManifest(dir: string): string[] | null {
  const manifest = join(dir, '_index.json')
  if (!existsSync(manifest)) return null
  try {
    const data = JSON.parse(readFileSync(manifest, 'utf8')) as { archivos?: { archivo?: string }[] }
    const listed = (data.archivos ?? []).map((a) => a.archivo).filter((a): a is string => typeof a === 'string')
    const missing = listed.filter((a) => {
      const full = resolveInsideBase(dir, a)
      return !full || !existsSync(full)
    })
    if (missing.length) console.warn('[knowledge] _index.json lista archivos que no existen: ' + missing.join(', '))
    return listed
      .filter((a) => !missing.includes(a))
      .map((a) => resolveInsideBase(dir, a))
      .filter((full): full is string => full !== null)
  } catch (error) {
    console.warn(
      '[knowledge] _index.json inválido, se indexa la carpeta entera:',
      error instanceof Error ? error.message : error,
    )
    return null
  }
}

for (const dir of dirs) {
  const fromManifest = filesFromManifest(dir)
  const found = fromManifest ?? walk(dir)
  if (fromManifest) {
    const unlisted = walk(dir).filter((f) => !fromManifest.includes(f) && !/README\.md$/i.test(f))
    if (unlisted.length)
      console.warn(
        '[knowledge] archivos .md fuera de _index.json (no se indexan): ' +
          unlisted.map((f) => relative(dir, f)).join(', '),
      )
  }
  console.log(
    '[knowledge] ' +
      relative(root, dir) +
      ': ' +
      found.length +
      ' archivos' +
      (fromManifest ? ' (según _index.json)' : ''),
  )
  const prefix = dirs.length > 1 ? relative(root, dir).replace(/^(\.\.\/)+/, 'raiz-') + '/' : ''
  for (const full of found)
    files.push({ path: prefix + relative(dir, full).split('\\').join('/'), content: readFileSync(full, 'utf8') })
}

const index = buildKnowledgeIndex(files)
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, JSON.stringify(index))
// Catálogo liviano para la carpeta local. No mandamos el perfil al buscador.
writeFileSync(
  join(dirname(out), 'sources.json'),
  JSON.stringify(
    index.chunks
      .filter((c) => c.fuentes.length)
      .map((c) => ({
        doc: c.docId,
        seccion: c.jerarquia,
        fuentes: c.fuentes,
        verificado: c.verificado,
        confianza: c.confianza,
        notas_vigencia: c.notas_vigencia,
        pendiente: /a verificar/i.test(c.text) || c.confianza === 'baja',
      })),
  ),
)
console.log(
  '[knowledge] ' + index.documentos + ' documentos, ' + index.chunks.length + ' fragmentos -> ' + relative(root, out),
)
