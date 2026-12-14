import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { RetirementMap } from '../components/retirement-map'
import { preparar } from '../lib/plan'
import { ansesMapsUrl } from '../lib/anses-offices'

const source = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')

test('agrupa las observaciones del caso en un desplegable importante', () => {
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
  const html = renderToStaticMarkup(createElement(RetirementMap, { plan, confirmar: () => undefined }))
  assert.match(html, /IMPORTANTE: 3 observaciones acerca de su caso/)
  assert.match(html, /<details[^>]*class="warn important-observations"/)
})

test('el formulario compacta datos, muestra jurisdicciones como chips y ajusta el CTA para terceros', () => {
  const form = source('../components/profile-form.tsx')
  assert.match(form, /className="grid3 profile-basics"/)
  assert.match(form, /className="selected-jurisdictions"/)
  assert.match(form, /aria-label=\{'Eliminar ' \+ c\}/)
  assert.match(form, /p\.rol === 'tercero' \? 'Ver el mapa jubilatorio' : 'Ver mi mapa jubilatorio'/)
})

test('el chat alinea preguntas, vuelve a la pregunta respondida y oculta reinicio sin mensajes', () => {
  const chat = source('../components/consulta-chat.tsx')
  assert.match(chat, /className="user-message notice pre"/)
  assert.match(chat, /window\.matchMedia\('\(prefers-reduced-motion: reduce\)'\)/)
  assert.match(chat, /scrollIntoView\(\{ behavior: reducedMotion \? 'auto' : 'smooth'/)
  assert.match(chat, /\{!!messages\.length && \(/)
})

test('la portada concentra las entradas en un CTA y conserva el modo tercero', () => {
  const page = source('../app/page.tsx')
  const story = source('../components/scroll-story.tsx')
  assert.match(page, /^'use client'/)
  assert.match(page, /id === 'familiar' \|\| id === 'profesional' \? 'tercero' : id/)
  assert.match(page, /scrollIntoView\(\{ behavior: reducedMotion \? 'auto' : 'smooth'/)
  assert.match(page, /className="entry-link"/)
  assert.match(page, /cancelAnimationFrame/)
  assert.match(page, /clearTimeout/)
  assert.match(story, /id="inicio-formulario"/)
  assert.match(story, /entry-cta.*highlight/)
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
  const nearby = source('../components/anses-nearby.tsx')
  const offices = source('../lib/anses-offices.ts')
  const config = source('../next.config.mjs')
  const bridge = source('../agent/bridge.ts')
  const css = source('../app/globals.css')
  assert.doesNotMatch(nearby, /navigator\.geolocation/)
  assert.doesNotMatch(nearby, /nominatim|openstreetmap/i)
  assert.match(nearby, /autoComplete="street-address"/)

  assert.match(offices, /https:\/\/www\.anses\.gob\.ar\/oficinas-atencion-al-publico/)
  assert.match(config, /geolocation=\(self\)/)
  assert.match(bridge, /Escribí “para mí” o “para un tercero\/familiar”/)
  assert.match(css, /\.chip \{[\s\S]*?display: inline-flex;[\s\S]*?align-items: center;/)
  assert.match(css, /\.chip button \{[\s\S]*?display: flex;[\s\S]*?justify-content: center;[\s\S]*?align-items: center;/)
})
