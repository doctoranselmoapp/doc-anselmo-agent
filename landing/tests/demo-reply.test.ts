import assert from 'node:assert/strict'
import test from 'node:test'
import type { UIMessage } from 'ai'
import { buildSimulatedReply, evaluateLandingCase, extractCaseFromText } from '../lib/demo-reply'

function userMsg(text: string): UIMessage[] {
  return [{ id: 'u1', role: 'user', parts: [{ type: 'text', text }] }]
}

test('aplica compensación 2x1 por exceso de edad (mujer 62 con 29 aportes = elegible)', () => {
  const res = evaluateLandingCase(62, 'mujer', 29)
  assert.equal(res.eligible, true)
  assert.equal(res.eligibleViaExcessAge, true)
  assert.equal(res.compensatedYears, 1)

  const reply = buildSimulatedReply(userMsg('Tengo 62 años, soy mujer y tengo 29 años de aportes'))
  assert.match(reply, /compensaci[oó]n 2×1/i)
  assert.match(reply, /\$453\.796,70/)
})

test('mujer 63 con 27 aportes descuenta 1.5 años por exceso de edad y aclara vencimiento Ley 27.705', () => {
  const parsed = extractCaseFromText('Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?')
  assert.deepEqual(parsed, { age: 63, gender: 'mujer', contributions: 27 })

  const res = evaluateLandingCase(63, 'mujer', 27)
  assert.equal(res.eligible, false)
  assert.equal(res.compensatedYears, 1.5)
  assert.equal(res.missingContributions, 1.5)

  const reply = buildSimulatedReply(userMsg('Tengo 63 años, soy mujer y tengo 27 años de aportes'))
  assert.match(reply, /23\/03\/2025/)
  assert.match(reply, /Tareas de Cuidado/i)
})

test('ofrece PUAM desde 65 años con monto Res. ANSES 327/2026 y no antes de 65', () => {
  const at64 = evaluateLandingCase(64, 'mujer', 10)
  assert.equal(at64.alternates.some(a => a.includes('PUAM')), false)

  const at65 = evaluateLandingCase(65, 'hombre', 10)
  assert.equal(at65.alternates.some(a => a.includes('PUAM') && a.includes('$363.037,36')), true)
})

test('ofrece UCAP vigente en edad activa (mujer 55 / varón 60)', () => {
  const woman55 = evaluateLandingCase(55, 'mujer', 15)
  assert.equal(woman55.alternates.some(a => a.includes('UCAP')), true)

  const man60 = evaluateLandingCase(60, 'hombre', 18)
  assert.equal(man60.alternates.some(a => a.includes('UCAP')), true)
})

test('advierte privacidad ante CUIL y deriva casos complejos a ANSES 130', () => {
  const reply = buildSimulatedReply(
    userMsg('Soy docente de 58 años, mi CUIL es 27-12345678-9 y tengo 25 años de aportes'),
  )
  assert.match(reply, /privacidad/i)
  assert.match(reply, /130/)
  assert.match(reply, /anses\.gob\.ar/i)
})
