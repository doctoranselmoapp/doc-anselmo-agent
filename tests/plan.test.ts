import test from 'node:test'
import assert from 'node:assert/strict'
import { exportar, preparar } from '../lib/plan'
import { casos } from '../lib/demo-cases'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { RetirementMap } from '../components/retirement-map'
test('mapa, carpeta y copias sin IA, con rótulo y referencias', () => {
  for (const c of Object.values(casos)) {
    const plan = preparar(c.perfil)
    assert.match(renderToStaticMarkup(createElement(RetirementMap, { plan, confirmar: () => {} })), /Caso simulado/)
    assert.match(plan.resumen, /Caso simulado/)
    assert.match(exportar(plan, plan.documentos), /\[x\]/)
    assert.match(exportar(plan), /^Caso simulado/)
  }
  assert.match(exportar(preparar(casos.cajas.perfil)), /BO85mhkV/)
  assert.match(exportar(preparar(casos.docente.perfil)), /Revisión humana pendiente/)
  assert.match(exportar(preparar(casos.cuidados.perfil)), /obtener-la-certificacion-de-servicios/)
  assert.doesNotMatch(exportar(preparar({})), /iniciá el trámite/i)
})
