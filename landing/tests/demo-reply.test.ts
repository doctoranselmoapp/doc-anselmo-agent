import assert from 'node:assert/strict'
import test from 'node:test'
import { armarContexto, type ContextoConsulta } from '../lib/consulta'
import { buildSimulatedReply, SIMULATED_LABEL } from '../lib/demo-reply'
import type { KnowledgeSearcher } from '../lib/knowledge/search'
import type { Perfil } from '../lib/profile'

const EMPTY_SEARCHER: KnowledgeSearcher = {
  size: 0,
  documentos: 0,
  search: () => [],
}

function makeCtx(perfil: Perfil, pregunta: string): ContextoConsulta {
  return armarContexto({
    perfil,
    textosUsuario: [pregunta],
    pregunta,
    searcher: EMPTY_SEARCHER,
  })
}

test('buildSimulatedReply rotula modo demo y responde con compensación 2x1', () => {
  const ctx = makeCtx({}, 'Soy mujer, tengo 62 años y 29 años de aportes, ¿me puedo jubilar?')
  const reply = buildSimulatedReply(ctx)
  assert.ok(reply.includes(SIMULATED_LABEL))
  assert.equal(ctx.reglas.estado, 'cumple')
  assert.match(reply, /453\.796,70/)
  assert.match(reply, /No reemplaza a ANSES/i)
})

test('buildSimulatedReply pide datos faltantes cuando la consulta es incompleta', () => {
  const ctx = makeCtx({}, 'Hola, quiero saber si me puedo jubilar')
  const reply = buildSimulatedReply(ctx)
  assert.equal(ctx.reglas.estado, 'datos_insuficientes')
  assert.match(reply, /necesito un par de datos/i)
})

test('buildSimulatedReply incluye alternativas y plan de acción cuando faltan aportes', () => {
  const ctx = makeCtx({}, 'Soy mujer, tengo 63 años y 27 años de aportes, ¿qué opciones tengo?')
  const reply = buildSimulatedReply(ctx)
  assert.equal(ctx.reglas.estado, 'faltan_aportes')
  assert.match(reply, /Tus opciones/i)
  assert.match(reply, /Mi ANSES/i)
})

test('buildSimulatedReply incluye PUAM para persona de 66 años con pocos aportes', () => {
  const ctx = makeCtx({}, 'Soy hombre, tengo 66 años y 10 años de aportes')
  const reply = buildSimulatedReply(ctx)
  assert.match(reply, /PUAM/i)
  assert.match(reply, /363\.037,36|80%/)
})
