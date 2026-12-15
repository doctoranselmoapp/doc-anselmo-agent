// Tests de la base de conocimiento: parseo, chunking por H2/H3 y búsqueda
// con normalización de acentos. Usa fixtures y el corpus real.
import { ANSELMO_SYSTEM_PROMPT, contactoSinRespaldo } from '../lib/anselmo-prompt'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { test } from 'node:test'
import { buildKnowledgeIndex, chunkMarkdownFile, type MarkdownFile } from '../lib/knowledge/build'
import { cuentaBreve, proximaPregunta } from '../lib/demo-reply'
import { armarContexto } from '../lib/consulta'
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
  assert.equal(ips.docId, 'caja-buenos-aires-ips')
  assert.match(ips.seccion, /Requisitos/)
  assert.ok(ips.fuentes.every((f) => f.url.includes('ips.gba.gob.ar')))
  assert.equal(s.search('xyzxyzxyz').length, 0)
})

test('recupera la ficha y la sección aplicables en el corpus real', () => {
  const searcher = createSearcher(buildKnowledgeIndex(readAll(join(__dirname, '../knowledge'))))
  const casos = [
    ['soy docente del IPS, ¿cuándo me jubilo?', 'caja-buenos-aires-ips', /Docentes frente a alumnos/],
    ['Córdoba docente', 'caja-cordoba', /Docentes/],
    ['Santa Fe', 'caja-santa-fe', /Requisitos generales/],
    ['maestra en Santa Fe', 'caja-santa-fe', /Docentes/],
    ['Chaco', 'caja-chaco', /Jubilación ordinaria/],
    ['docente InSSSeP', 'caja-chaco', /Docentes/],
    ['IPS Misiones', 'caja-misiones', /Jubilación ordinaria/],
    ['IPS Corrientes docente', 'caja-corrientes', /Docentes/],
    ['docente de la Ciudad de Buenos Aires', 'ciudad-de-buenos-aires-empleados', /Docentes porteños/],
    ['moratoria', 'moratoria-ley-24476', /Qué es/],
    ['madre con hijos', 'tareas-de-cuidado', /Cuánto se reconoce/],
    ['ANSES + IPS', 'casos-provincia-y-nacion', /ANSES \+ IPS/],
    ['reciprocidad', 'reciprocidad-y-computo-de-servicios', /Qué es/],
    ['soy extranjero', 'extranjeros', /Jubilación con aportes/],
    ['retiro por invalidez', 'invalidez-y-discapacidad', /Retiro por invalidez/],
  ] as const
  for (const [pregunta, doc, patron] of casos) {
    const [hit] = searcher.search(pregunta)
    assert.equal(hit?.docId, doc, pregunta)
    assert.match(hit.seccion + ' ' + hit.text, patron, pregunta)
  }

  const contexto = (...textosUsuario: string[]) => armarContexto({
    perfil: {}, pregunta: textosUsuario.at(-1)!, textosUsuario, searcher,
  }).texto
  const ips = contexto('Soy docente del IPS', '¿Cuándo me jubilo?')
  assert.match(ips, /Docentes frente a alumnos/)
  assert.match(ips, /Docentes en otras tareas/)
  assert.doesNotMatch(ips, /NO VERIFICADO|MOTOR NACIONAL|Sin fragmentos verificados/)
  assert.match(contexto('Córdoba docente'), /al menos 10 al frente de alumnos/)
  assert.match(contexto('ANSES + IPS'), /reconocimiento de servicios/)
  const formosa = contexto('Soy docente de Formosa')
  assert.match(formosa, /Confianza media/)
  assert.match(formosa, /0800-888-9911/)
  assert.doesNotMatch(formosa, /Jubilación ordinaria|MOTOR NACIONAL/)
})


const indiceReal = createSearcher(buildKnowledgeIndex(readAll(join(__dirname, '../knowledge'))))
function consultar(pregunta: string) {
  return armarContexto({ perfil: {}, pregunta, textosUsuario: [pregunta], searcher: indiceReal })
}

test('aportes en dos países incluyen convenio y ficha de extranjeros', () => {
  const ctx = consultar('Soy paraguayo, vivo en Argentina hace 25 años, tengo 65 años y 18 años de aportes acá y 10 en Paraguay. ¿Cómo me jubilo?')
  assert.match(ctx.texto, /Si trabajaste en tu país de origen/)
  assert.match(ctx.texto, /Países con convenio[\s\S]*Paraguay/)
  assert.match(consultar('Aporté en Uruguay y Argentina').texto, /Países con convenio/)
  assert.equal(cuentaBreve(ctx), '')
})

test('un período informal no borra los aportes autónomos', () => {
  const ctx = consultar('Tengo 66 años, soy varón, aporté 20 años como autónomo a ANSES y trabajé sin aportes entre 1985 y 1992. ¿Puedo usar una moratoria?')
  assert.equal(ctx.entrada.aniosAportes, 20)
  assert.equal(ctx.reglas.faltanAniosAportes, 9.5)
  assert.match(ctx.respuestaFija ?? "", /1\/1\/1955 al 30\/9\/1993.*1985–1992.*no alcanza.*9,5/)
  assert.ok(ctx.respuestaFija!.length < 350)
  assert.equal(consultar('Trabajé 20 años como autónomo sin aportes').entrada.aniosAportes, 0)
  assert.match(ctx.texto, /30\/9\/1993/)
})

test('retiro por invalidez sin entrevista del régimen general', () => {
  const ctx = consultar('Tengo 52 años, trabajé 20 años en blanco y una enfermedad no me deja trabajar. ¿Puedo pedir la jubilación por invalidez?')
  assert.equal(proximaPregunta(ctx), '')
  assert.doesNotMatch(ctx.texto, /MOTOR NACIONAL/)
  assert.match(ctx.texto, /Retiro por invalidez[\s\S]*66%/)
})


test('convenio internacional exige respaldo para identificar al emisor', () => {
  const { texto } = consultar('Soy paraguayo con 18 años de aportes acá y 10 en Paraguay')
  assert.match(texto, /Países con convenio/)
  assert.doesNotMatch(texto, /SUNAFIL/i)
  assert.match(ANSELMO_SYSTEM_PROMPT, /organismos, modalidades y trámites.*nombre.*función.*país/)
})

test('Santa Fe no permite invertir la compensación para adelantar la edad', () => {
  const { texto } = consultar('Soy varón de 63 años con 33 años de aportes en la caja de Santa Fe')
  assert.match(texto, /2 años de edad de más/)
  assert.doesNotMatch(texto, /MOTOR NACIONAL|modalidad anticipada/i)
  assert.match(ANSELMO_SYSTEM_PROMPT, /nunca permite adelantar la edad mínima/)
  assert.match(ANSELMO_SYSTEM_PROMPT, /una o dos frases en prosa/)
})

test('la reciprocidad desplaza la cuenta individual incluso entre turnos', () => {
  for (const textosUsuario of [
    ['Varón de 62 años, ANSES 15 años + IPS 18 años'],
    ['Aporté 18 años al IPS', 'También tengo 15 en ANSES', '¿Me puedo jubilar?'],
  ]) {
    const ctx = armarContexto({ perfil: {}, textosUsuario, pregunta: textosUsuario.at(-1)!, searcher: indiceReal })
    assert.match(ctx.texto, /prorrata de edad y servicios/)
    assert.match(ctx.texto, /La edad y los años exigidos se calculan/)
    assert.match(ctx.texto, /Cómo se calcula la edad/)
    assert.doesNotMatch(ctx.texto, /Requisitos de edad y servicios \(IPS\)/)
    assert.doesNotMatch(ctx.texto, /MOTOR NACIONAL/)
    assert.equal(cuentaBreve(ctx), '')
  }
})

test('el motor pondera edad y servicios por los años de cada caja', () => {
  for (const textosUsuario of [
    ['ANSES 15 + IPS 18, varón de 62'],
    ['Soy varón de 62 años, aporté 18 años al IPS', 'También tengo 15 en ANSES'],
  ]) {
    const { texto } = armarContexto({ perfil: {}, textosUsuario, pregunta: textosUsuario.at(-1)!, searcher: indiceReal })
    assert.match(texto, /ANSES \(peso 15\/33\): 65 años de edad y 30 de servicios/)
    assert.match(texto, /IPS \(peso 18\/33\): 60 años de edad y 35 de servicios/)
    assert.match(texto, /62,3 años de edad y 32,7 años de servicios/)
  }
  assert.match(consultar('Mujer, IPS 10 años y ANSES 30 años').texto, /60 años de edad y 31,3 años de servicios/)
  for (const caso of ['ANSES 15 + IPS 18', 'Varón ANSES 15 + IPS', 'Docente varón ANSES 15 + IPS 18'])
    assert.doesNotMatch(consultar(caso).texto, /MOTOR PRORRATA/)
})

test('un turno con empleos separados entrega la prorrata sin intervención del modelo', () => {
  const ctx = consultar('Tengo 15 años como empleado en una empresa privada con aportes a ANSES y 18 años como administrativo de la provincia de Buenos Aires en el IPS. Soy varón de 62. ¿Dónde tramito y qué edad necesito?')
  assert.match(ctx.texto, /ANSES \(peso 15\/33\).*IPS \(peso 18\/33\)/)
  assert.match(ctx.respuestaFija ?? '', /62,3 años de edad y 32,7 años de servicios.*Podés elegir entre ANSES e IPS/)
})

test('un turno con residencia argentina y aportes en Paraguay se limita al convenio', () => {
  const ctx = consultar('Soy paraguayo, vivo en Argentina hace 25 años, tengo 65 años y 18 años de aportes acá y 10 en Paraguay. ¿Cómo me jubilo?')
  const respuesta = ctx.respuestaFija ?? ''
  assert.match(respuesta, /sumen los períodos.*Cada país paga su parte proporcional/)
  assert.match(respuesta, /ANSES.*Perón 332/)
  assert.doesNotMatch(respuesta, /PUAM|prorrata|exterior/i)
})

test('cuidados y AUH dejan un único saldo', () => {
  const ctx = consultar('Soy mujer, tengo 61 años, 24 años de aportes a ANSES y tuve tres hijos, a uno le cobré la AUH dos años. ¿Me alcanza para jubilarme?')
  assert.match(ctx.respuestaFija ?? '', /faltarían 6 meses.*5 años a tus 24/)
  assert.equal(cuentaBreve(ctx), '')
})

test('diagnóstico sin porcentaje dictaminado', () => {
  const ctx = consultar('Tengo 52 años, trabajé 20 años en blanco y me diagnosticaron una enfermedad que no me deja trabajar más. ¿Puedo pedir la jubilación por invalidez?')
  assert.match(ctx.respuestaFija ?? '', /comisión médica debe determinar si alcanza el 66%/)
})

test('maestra cordobesa no requiere preguntar sexo', () => {
  const ctx = consultar('Soy maestra en Córdoba, aporto a la Caja de Jubilaciones de Córdoba, tengo 56 años y 26 de servicio, 15 al frente de alumnos. ¿Cuándo me jubilo?')
  assert.equal(ctx.entrada.sexo, 'mujer')
  assert.doesNotMatch(proximaPregunta(ctx), /sexo|DNI/)
  assert.match(ctx.texto, /No preguntes el sexo/)
})

test('los gentilicios conservan la jurisdicción y el régimen entre turnos', () => {
  for (const [relato, doc, regla] of [
    ['Soy profesora pampeana', 'caja-la-pampa', /90 puntos/],
    ['Trabajo como estatal fueguino', 'caja-tierra-del-fuego', /60 años de edad/],
    ['Soy maestro chaqueño', 'caja-chaco', /sin límite de edad/],
    ['Trabajo de maestra santafesina', 'caja-santa-fe', /Docentes/],
  ] as const) {
    const pregunta = '¿A qué edad podría retirarme?'
    const ctx = armarContexto({ perfil: {}, textosUsuario: [relato, pregunta], pregunta, searcher: indiceReal })
    assert.equal(ctx.hits[0]?.docId, doc)
    assert.match(ctx.texto, regla)
    assert.doesNotMatch(ctx.texto, /MOTOR NACIONAL/)
  }
})

test('las prestaciones específicas desplazan la cuenta y la entrevista ordinarias', () => {
  for (const [pregunta, doc] of [
    ['Mi pareja murió y tenemos dos hijos, ¿hay pensión?', 'pension-por-fallecimiento'],
    ['Soy uruguaya de 69 años y quiero tramitar la PUAM', 'puam'],
    ['Aporto a ANSES como profesor secundario', 'docentes'],
    ['Limpio casas de familia, ¿cómo computan las horas?', 'casas-particulares'],
    ['La junta indicó 68% de incapacidad, ¿alcanza?', 'invalidez-y-discapacidad'],
  ]) {
    const ctx = consultar(pregunta)
    assert.deepEqual([...new Set(ctx.hits.map(h => h.docId))], [doc])
    assert.doesNotMatch(ctx.texto, /MOTOR NACIONAL|Sin fragmentos verificados/)
    assert.equal(cuentaBreve(ctx), '')
    assert.equal(proximaPregunta(ctx), '')
  }
})

test('los años pendientes no reemplazan los acreditados', () => {
  assert.equal(consultar('Me faltan unos 8 años de aportes').entrada.aniosAportes, undefined)
  assert.equal(consultar('Tengo 22 años de aportes y me faltan 8 años de aportes').entrada.aniosAportes, 22)
  assert.match(consultar('¿Cómo se pagan las cuotas de la moratoria?').texto, /Cuánto cuesta/)
})

test('rechaza contactos ajenos a la ficha y permite formatos equivalentes', () => {
  assert.ok(contactoSinRespaldo('Llamá al (011) 4567-8999', ''))
  assert.ok(contactoSinRespaldo('Escribí a mesa@example.org', ''))
  assert.ok(!contactoSinRespaldo('0800 111 2222', 'Teléfono 0800-111-2222'))
  assert.ok(!contactoSinRespaldo('Período 1980–1990, Ley 24.476', ''))
})

test('las fechas y leyes no se unen como teléfono y un contacto contiguo sigue bloqueado', () => {
  for (const texto of ['Ley 27.705 (23/03/2025)', 'Hasta 30-09-1993', 'Desde 01.01.1955']) {
    assert.equal(contactoSinRespaldo(texto, ''), false)
    assert.equal(contactoSinRespaldo(texto + ' (011) 4444-1234', ''), true)
  }
})

test('rangos de años con guion no separador (U+2011) no cuentan como teléfono', () => {
  const nbHyphen = '\u2011'
  const moratoria = `Solo del 1/1/1955${nbHyphen}1993 y hasta el 30/9/1993`
  assert.equal(contactoSinRespaldo(moratoria, ''), false)
  assert.equal(contactoSinRespaldo(`Período 1955${nbHyphen}1993 según Ley 24.476`, ''), false)
  assert.equal(contactoSinRespaldo(moratoria + ` llamá al 11${nbHyphen}2345${nbHyphen}6789`, ''), true)
})

test('regularización implícita recupera límites, vigencia y pago', () => {
  const ctx = consultar('¿Cuánto cuesta regularizar meses sin aportes?')
  assert.match(ctx.texto, /60 cuotas/)
  assert.match(ctx.texto, /30\/9\/1993/)
  assert.match(ctx.texto, /27\.705.*cerrada/i)
  assert.match(ctx.texto, /evaluación socioeconómica/)
  assert.equal(ctx.respuestaFija, undefined)
})

test('alternativas por servicios insuficientes conservan el motor nacional', () => {
  const ctx = consultar('Soy varón de 68 años con 14 años de aportes, ¿qué alternativas hay?')
  assert.match(ctx.texto, /MOTOR NACIONAL/)
  assert.match(ctx.texto, /edad avanzada/i)
  assert.match(ctx.texto, /20 años de residencia/)
  assert.match(ctx.texto, /evaluación socioeconómica/)
})

test('la residencia para PUAM se distingue del convenio y de los años de servicio', () => {
  const ctx = consultar('Soy chilena, llevo 15 años viviendo acá. ¿Puedo solicitar la PUAM?')
  assert.match(ctx.texto, /extranjero con 20 años de residencia/)
  assert.doesNotMatch(ctx.texto, /totalización condicional/)
  assert.equal(ctx.entrada.aniosAportes, undefined)
})

test('compatibilidad laboral y bono recuperan las condiciones específicas', () => {
  assert.match(consultar('¿Puedo seguir trabajando jubilado?').texto, /Excepciones/)
  assert.match(consultar('¿Se renueva el bono de la mínima?').texto, /decreto nuevo/)
  assert.equal(consultar('En casas particulares la señora hizo los aportes').entrada.sexo, undefined)
})

test('cuidados distingue el subconjunto adoptado y evita mostrar el déficit bruto', () => {
  for (const [texto, credito, falta] of [
    ['Soy mamá de 4, a uno lo adopté, tengo 59 y 22 años de aportes', 5, 3],
    ['Soy mujer de 60 años, tengo 5 hijos, dos adoptados y 21 años de aportes', 7, 2],
  ] as const) {
    const ctx = consultar(texto)
    assert.equal(cuentaBreve(ctx), '')
    assert.match(ctx.texto, new RegExp('MOTOR CUIDADOS.*Crédito potencial: ' + credito + ' años.*Faltarían ' + falta))
  }
})

test('pensión derivada conserva la base del causante', () => {
  assert.match(consultar('Falleció mi marido jubilado, cuánto cobro de pensión?').texto, /haber que cobraba el fallecido/)
})
