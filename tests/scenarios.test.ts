import test from 'node:test'
import assert from 'node:assert/strict'
import { evaluarRequisitosGenerales as evaluar, montosDelMes } from '../lib/rules/engine'
import { desglose } from '../lib/rules/scenarios'
test('casos simulados de diferencia inicial y compensación', () => {
  const p = { sexo: 'mujer' as const, edad: 60, aniosAportes: 20 }
  assert.equal(evaluar(p).diferenciaInicial, 10)
  assert.equal(evaluar({ ...p, sexo: 'varon', edad: 65 }).diferenciaInicial, 10)
  const madre = evaluar({ ...p, hijos: 2 })
  assert.equal(madre.diferenciaInicial, 10)
  assert.equal(madre.faltanAniosAportes, 10)
  assert.deepEqual(madre.escenarios, [{ reconocimiento: 2, restante: 8 }])
  assert.match(desglose(madre).at(-1)!, /Solo si.*8 años/)
  const mayor = evaluar({ ...p, edad: 64 })
  assert.deepEqual([mayor.diferenciaInicial, mayor.compensacionAnios, mayor.faltanAniosAportes], [10, 2, 8])
  assert.equal(evaluar({ ...p, aniosAportes: 35 }).diferenciaInicial, 0)
  assert.equal(evaluar({ ...p, aniosAportes: undefined }).diferenciaInicial, null)
  assert.equal(evaluar({ ...p, sexo: 'x' }).faltanAniosAportes, null)
  assert.equal(evaluar({ ...p, aniosAportes: 20.55 }).diferenciaInicial, 9.45)
})
test('vigencia del mes del corpus en Argentina', () => {
  assert.equal(montosDelMes(new Date('2026-12-12T12:00Z')), true)
  assert.equal(montosDelMes(new Date('2027-01-02T12:00Z')), false)
})
