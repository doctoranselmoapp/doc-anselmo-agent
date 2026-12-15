import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { PRODUCTION_APP_ORIGIN } from '../lib/api-guard'
import { EVENTOS, normalizarEvento } from '../lib/analytics'
import { GUIAS, guiaPorSlug } from '../lib/seo/landings'
import { SITE_URL, mensajeCompartir, whatsappUrl } from '../lib/seo/site'
import { ShareWhatsApp } from '../components/share-whatsapp'
import sitemap from '../app/sitemap'
import robots from '../app/robots'

const source = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const fichas = new Map(
  readdirSync(new URL('../knowledge/', import.meta.url))
    .filter((f) => f.endsWith('.md') && f !== 'README.md')
    .map((f) => [f.replace(/\.md$/, ''), source('../knowledge/' + f)]),
)

test('el origen del SEO coincide con el del guard de la API', () => {
  assert.equal(SITE_URL, PRODUCTION_APP_ORIGIN)
})

test('hay una guía por cada régimen pedido y los slugs son únicos', () => {
  assert.deepEqual(GUIAS.map((g) => g.slug).sort(), [
    'autonomos-monotributistas',
    'como-iniciar-jubilacion-anses-turno-documentos',
    'docentes',
    'docentes-cordoba-57',
    'haber-minimo-bono-diciembre-2026',
    'jubilacion-aportes-exterior-convenios',
    'jubilado-seguir-trabajando',
    'monotributo-cuanto-cobras',
    'moratoria-24-476-por-edad',
    'moratoria-plan-de-pagos',
    'mujeres-con-hijos',
    'pension-por-fallecimiento-requisitos',
    'puam-requisitos-monto',
    'reciprocidad-caja-otorgante',
    'regimen-general',
    'retiro-por-invalidez-discapacidad',
    'servicio-domestico',
    'tareas-cuidado-adopcion-discapacidad',
  ])
  assert.equal(new Set(GUIAS.map((g) => g.slug)).size, GUIAS.length)
})

for (const g of GUIAS) {
  test('guía ' + g.slug + ': fuentes oficiales salen de la ficha del corpus y la fecha coincide', () => {
    for (const d of g.docs) assert.ok(fichas.has(d), 'falta la ficha ' + d)
    const principal = fichas.get(g.docs[0])!
    assert.match(principal, new RegExp('verificado: ' + g.verificado))
    const corpus = g.docs.map((d) => fichas.get(d)!).join('\n')
    assert.ok(g.fuentes.length > 0)
    for (const f of g.fuentes) {
      assert.match(f.url, /^https:\/\//)
      assert.ok(corpus.includes(f.url), g.slug + ': la fuente no está en la ficha: ' + f.url)
    }
  })
  test('guía ' + g.slug + ': metadatos, referencias válidas y sin montos inventados', () => {
    assert.ok(g.metaTitle.length <= 62, 'título largo: ' + g.metaTitle.length)
    assert.ok(g.description.length >= 80 && g.description.length <= 170, 'descripción: ' + g.description.length)
    assert.ok(g.faq.length >= 2)
    for (const s of g.secciones)
      for (const l of [...(s.parrafos ?? []), ...(s.items ?? [])])
        for (const n of l.f ?? []) assert.ok(n >= 1 && n <= g.fuentes.length, g.slug + ': referencia fuera de rango ' + n)
    const todo = JSON.stringify([g.bajada, g.secciones, g.errores, g.faq])
    if (g.slug === 'haber-minimo-bono-diciembre-2026') {
      assert.match(g.h1 + g.metaTitle, /diciembre de 2026|diciembre 2026/, 'los montos tienen que decir de qué mes son')
      assert.match(todo, /enero de 2027/, 'tiene que avisar que los montos cambian')
    } else {
      assert.ok(!/\$ ?\d/.test(todo), g.slug + ': no se hardcodean montos en pesos')
    }
    for (const r of g.relacionadas) assert.ok(guiaPorSlug(r), 'relacionada inexistente ' + r)
  })
}

test('el sitemap lista la portada, el índice y todas las guías con URL absoluta', () => {
  const urls = sitemap().map((e) => e.url)
  assert.ok(urls.includes(SITE_URL + '/'))
  assert.ok(urls.includes(SITE_URL + '/jubilacion'))
  for (const g of GUIAS) assert.ok(urls.includes(SITE_URL + '/jubilacion/' + g.slug))
  assert.ok(urls.includes(SITE_URL + '/privacidad'))
  assert.ok(urls.includes(SITE_URL + '/terminos'))
  const r = robots()
  assert.equal(r.sitemap, SITE_URL + '/sitemap.xml')
})

test('compartir por WhatsApp: mensaje genérico, con utm y sin datos del caso', () => {
  const m = mensajeCompartir('resultado')
  assert.match(m, /utm_source=whatsapp&utm_medium=share&utm_campaign=resultado/)
  assert.match(m, /no es ANSES/)
  const url = whatsappUrl('resultado')
  assert.ok(url.startsWith('https://wa.me/?text='))
  assert.ok(decodeURIComponent(url).includes(SITE_URL))
  const html = renderToStaticMarkup(createElement(ShareWhatsApp, { origen: 'resultado' }))
  assert.match(html, /Compartir por WhatsApp/)
  assert.match(html, /rel="noopener noreferrer"/)
})

test('la analítica solo acepta eventos conocidos y tokens simples', () => {
  assert.equal(normalizarEvento(null), null)
  assert.equal(normalizarEvento({ evento: 'otro' }), null)
  assert.deepEqual(normalizarEvento({ evento: 'guia_vista', guia: 'docentes', utm_source: 'X', dni: '123', ip: '1.1.1.1' }), {
    evento: 'guia_vista',
    guia: 'docentes',
    utm_source: 'x',
    utm_medium: undefined,
    utm_campaign: undefined,
  })
  const sucio = normalizarEvento({ evento: 'cta_chat', utm_campaign: 'a b<script>', guia: 'x'.repeat(80) })
  assert.equal(sucio?.utm_campaign, undefined)
  assert.equal(sucio?.guia, undefined)
  assert.equal(EVENTOS.length, 5)
})

test('la ruta de eventos protege el origen, limita el tamaño y no registra IP ni cookies', () => {
  const route = source('../app/api/evento/route.ts')
  assert.match(route, /isAllowedStateChangingRequest/)
  assert.match(route, /MAX_BYTES/)
  assert.doesNotMatch(route, /x-forwarded-for|cookies|user-agent/i)
})
