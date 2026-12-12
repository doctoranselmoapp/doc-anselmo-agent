import assert from 'node:assert/strict'
import test from 'node:test'
import { ANSELMO_SYSTEM_PROMPT } from '../lib/anselmo-prompt'
import {
  SENSITIVE_INPUT_WARNING,
  containsSensitiveData,
  redactSensitiveData,
  sanitizeChatHistory,
} from '../lib/privacy'

test('detecta y redacta CUIL con guiones o sin guiones antes de enviar al LLM', () => {
  const withHyphens = 'Tengo 63 años, soy mujer, 27 años de aportes y mi CUIL es 27-12345678-9.'
  assert.equal(containsSensitiveData(withHyphens), true)
  const cleanHyphens = redactSensitiveData(withHyphens)
  assert.equal(cleanHyphens.includes('27-12345678-9'), false)
  assert.equal(cleanHyphens.includes('[CUIL-OMITIDO]'), true)

  const compact = 'Mi numero es 20301234567 para consultar'
  assert.equal(containsSensitiveData(compact), true)
  assert.equal(redactSensitiveData(compact).includes('20301234567'), false)
})

test('detecta menciones a Clave de la Seguridad Social, clave fiscal y fotos de DNI', () => {
  assert.equal(containsSensitiveData('Te paso mi Clave de la Seguridad Social para que entres'), true)
  assert.equal(containsSensitiveData('Tengo clave fiscal nivel 3'), true)
  assert.equal(containsSensitiveData('¿Te mando foto del DNI?'), true)
})

test('no genera falsos positivos con edades, aportes, leyes ni fechas', () => {
  const normal = 'Soy mujer de 61 años con 27 años de aportes, consulto por Ley 24.241 y cierre 23/03/2025 de la 27.705.'
  assert.equal(containsSensitiveData(normal), false)
  assert.equal(redactSensitiveData(normal), normal)
})

test('sanitizeChatHistory redacta todo el historial de usuario y marca solo el último turno sensible', () => {
  const raw = [
    { role: 'user', parts: [{ type: 'text', text: 'Mi CUIL es 27-12345678-9 y tengo 63 años' }] },
    { role: 'assistant', parts: [{ type: 'text', text: 'Orientación inicial' }] },
    { role: 'user', parts: [{ type: 'text', text: 'Tengo 27 años de aportes' }] },
  ]
  const res1 = sanitizeChatHistory(raw)
  assert.equal(res1.flaggedSensitive, false)
  assert.equal(JSON.stringify(res1.messages).includes('27-12345678-9'), false)
  assert.equal(JSON.stringify(res1.messages).includes('[CUIL-OMITIDO]'), true)

  const rawLastSensitive = [
    { role: 'user', parts: [{ type: 'text', text: 'Soy mujer y tengo 63 años, mi CUIL es 27-98765432-1' }] },
  ]
  const res2 = sanitizeChatHistory(rawLastSensitive)
  assert.equal(res2.flaggedSensitive, true)
  assert.equal(JSON.stringify(res2.messages).includes('27-98765432-1'), false)
  assert.match(SENSITIVE_INPUT_WARNING, /CUIL completo/i)
})

test('ANSELMO_SYSTEM_PROMPT mantiene voseo, marca Dr Anselmo, concisión y aviso legal', () => {
  assert.match(ANSELMO_SYSTEM_PROMPT, /Dr Anselmo/)
  assert.match(ANSELMO_SYSTEM_PROMPT, /no reemplaza a ANSES/i)
  assert.match(ANSELMO_SYSTEM_PROMPT, /anses\.gob\.ar/i)
  assert.match(ANSELMO_SYSTEM_PROMPT, /160 palabras|respuesta concreta/i)
})
