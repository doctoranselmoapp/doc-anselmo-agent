import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { preparar } from '../lib/plan'
import { ansesMapsUrl } from '../lib/anses-offices'

const source = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')

test('conserva las observaciones del caso', () => {
  const plan = preparar({
    rol: 'tercero',
    sexo: 'mujer',
    edad: 61,
    aniosAportes: 27,
    actividades: ['docente'],
    cajas: ['ANSES', 'Provincial'],
    jurisdicciones: ['Buenos Aires', 'Córdoba'],
  })
  assert.equal(plan.r.advertencias.length, 3)
})

test('la contratación y la consulta no dependen de formularios', () => {
  for(const path of ['app/page','app/contratar/page','components/consulta-chat','components/resultado-pago'])
    assert.doesNotMatch(source('../'+path+'.tsx'), /<form\b|ProfileForm/)
  assert.match(source('../app/page.tsx'), /href="\/contratar"/)
})

test('el chat alinea preguntas, vuelve a la pregunta respondida y oculta reinicio sin mensajes', () => {
  const chat = source('../components/consulta-chat.tsx')
  assert.match(chat, /className="user-message notice pre"/)
  assert.match(chat, /window\.matchMedia\('\(prefers-reduced-motion: reduce\)'\)/)
  assert.match(chat, /scrollIntoView\(\{ behavior: reducedMotion \? 'auto' : 'smooth'/)
  assert.match(chat, /\{!!messages\.length && \(/)
})

test('el buscador de ANSES usa la dirección sin compartirla hasta abrir Maps y conserva la fuente oficial', () => {
  assert.equal(
    ansesMapsUrl({ lat: -34.6, lon: -58.4 }),
    'https://www.google.com/maps/search/?api=1&query=ANSES%20cerca%20de%20-34.6%2C-58.4',
  )
  assert.equal(
    ansesMapsUrl({ address: 'Av. Rivadavia 1000, CABA' }),
    'https://www.google.com/maps/search/?api=1&query=ANSES%20cerca%20de%20Av.%20Rivadavia%201000%2C%20CABA',
  )
  const offices = source('../lib/anses-offices.ts')
  const config = source('../next.config.mjs')
  const bridge = source('../agent/bridge.ts')
  const css = source('../app/globals.css')

  assert.match(offices, /https:\/\/www\.anses\.gob\.ar\/oficinas-atencion-al-publico/)
  assert.match(config, /geolocation=\(self\)/)
  assert.match(bridge, /Escribí “para mí” o “para un tercero\/familiar”/)
  assert.match(css, /\.chip \{[\s\S]*?display: inline-flex;[\s\S]*?align-items: center;/)
  assert.match(css, /\.chip button \{[\s\S]*?display: flex;[\s\S]*?justify-content: center;[\s\S]*?align-items: center;/)
})
