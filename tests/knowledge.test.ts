// Tests de la base de conocimiento: parseo, chunking por H2/H3 y búsqueda
// con normalización de acentos. Usa fixtures y el corpus real.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { test } from 'node:test'
import { buildKnowledgeIndex, chunkMarkdownFile, type MarkdownFile } from '../lib/knowledge/build'
import { createSearcher, sourcesFromHits } from '../lib/knowledge/search'
import { normalizeText, processTerm } from '../lib/knowledge/text'

const FIXTURES = join(__dirname, 'fixtures/knowledge')

function readAll(dir: string): MarkdownFile[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) return readAll(full)
    return name.endsWith('.md') ? [{ path: relative(FIXTURES, full), content: readFileSync(full, 'utf8') }] : []
  })
}

test('normaliza acentos y mayúsculas', () => {
  assert.equal(normalizeText('Jubilación PENSIÓN Ñandú'), 'jubilacion pension nandu')
  assert.equal(processTerm('de'), null)
  assert.equal(processTerm('Pensiones'), 'pension')
})

test('funciona con cero archivos', () => {
  const index = buildKnowledgeIndex([])
  assert.equal(index.chunks.length, 0)
  const s = createSearcher(JSON.parse(JSON.stringify(index)))
  assert.deepEqual(s.search('jubilación'), [])
})

test('parte por H2/H3 y lee el frontmatter', () => {
  const file = readAll(FIXTURES).find((f) => f.path.includes('docentes-pba'))!
  const chunks = chunkMarkdownFile(file)
  assert.deepEqual(
    chunks.map((c) => c.seccion),
    [
      'Docentes de la provincia de Buenos Aires (fixture de test)',
      'Requisitos de edad y servicios',
      'Certificación de servicios',
    ],
  )
  assert.equal(chunks[0].docId, 'fixture-docentes-pba')
  assert.deepEqual(chunks[0].aplicaA, ['docente'])
  assert.deepEqual(chunks[0].provincias, ['Buenos Aires'])
  assert.deepEqual(chunks[0].fuentes, [{ titulo: 'Fuente de prueba IPS', url: 'https://example.org/ips-docentes' }])
  assert.equal(chunks[0].confianza, 'baja')
})

test('ignora README y busca sin acentos, con fuentes', () => {
  const index = buildKnowledgeIndex(readAll(FIXTURES))
  assert.equal(index.documentos, 2)
  const s = createSearcher(JSON.parse(JSON.stringify(index)))
  const hits = s.search('pension universal adulto mayor')
  assert.equal(hits[0].docId, 'fixture-puam')
  const docente = s.search('certificación de servicios docente', { aplicaA: ['docente'], provincia: 'Buenos Aires' })
  assert.equal(docente[0].docId, 'fixture-docentes-pba')
  assert.deepEqual(
    sourcesFromHits(hits).map((x) => x.url),
    ['https://example.org/puam'],
  )
})

test('acepta el formato del corpus raíz (fuente_url / fuentes_extra / wikilinks)', () => {
  const [chunk] = chunkMarkdownFile({
    path: 'normas/x.md',
    content:
      '---\ntype: norma\ntitulo: Ley X\nfuente_url: https://example.org/a\nfuentes_extra:\n  - https://example.org/b\nverificado_el: 2026-12-12\n---\n\nVer [[otra-nota|la otra nota]].\n',
  })
  assert.equal(chunk.titulo, 'Ley X')
  assert.equal(chunk.ambito, 'norma')
  assert.deepEqual(
    chunk.fuentes.map((f) => f.url),
    ['https://example.org/a', 'https://example.org/b'],
  )
  assert.match(chunk.text, /la otra nota/)
})

test('corpus real conserva jurisdicción, vigencia y enlaces por sección', () => {
  const index = buildKnowledgeIndex(readAll(join(__dirname, '../knowledge')))
  const s = createSearcher(index)
  const [hit] = s.search('profesional de Ciencias Económicas PBA')
  assert.match(hit.seccion, /Ciencias económicas PBA/)
  assert.deepEqual(
    hit.fuentes.map((f) => f.url),
    ['https://normas.gba.gob.ar/documentos/BO85mhkV.html'],
  )
  assert.ok(hit.notas_vigencia)
  assert.equal(hit.confianza, 'media')
  const ips = s.search('requisitos docentes PBA')[0]
  assert.match(ips.seccion, /Buenos Aires.*Requisitos/)
  assert.ok(ips.fuentes.every((f) => f.url.includes('ips.gba.gob.ar')))
  assert.equal(s.search('xyzxyzxyz').length, 0)
})
