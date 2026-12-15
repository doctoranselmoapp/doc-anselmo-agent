import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { ANSELMO_DATOS_VIGENTES_PROMPT } from '../lib/knowledge/datos-vigentes'

const root = new URL('../knowledge/', import.meta.url)

function kb(name: string) {
  return readFileSync(new URL(name, root), 'utf8')
}

test('datos vigentes del prompt coinciden con el corpus', () => {
  const montos = kb('montos-vigentes.md')
  const sipa = kb('sipa-requisitos-y-calculo.md')
  const puam = kb('puam.md')
  const mora = kb('moratoria-ley-24476.md')
  const conv = kb('convenios-internacionales.md')
  const p = ANSELMO_DATOS_VIGENTES_PROMPT

  for (const n of ['453.796,70', '523.796,70', '70.000', '363.037,36']) {
    assert.ok(montos.includes(n), 'montos-vigentes: ' + n)
    assert.ok(p.includes(n), 'prompt: ' + n)
  }
  assert.match(sipa, /60 años las mujeres y 65 años los varones/)
  assert.match(p, /60 años las mujeres y 65 años los varones/)
  assert.match(sipa, /30 años de servicios/)
  assert.match(p, /30 años de servicios/)
  assert.match(puam, /\$ 363\.037,36/)
  assert.match(mora, /30\/9\/1993/)
  assert.match(p, /30\/9\/1993/)
  assert.match(mora, /23\/03\/2025/)
  assert.match(p, /23\/03\/2025/)
  assert.match(conv, /sumar los años/)
  assert.match(p, /totalizan \(suman\) los años/i)
})