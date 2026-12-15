// Motores deterministas: cuidados (Decreto 475/2021), ventana de la moratoria
// 24.476 y prorrata de regímenes mixtos (Res. SSS 363/81, Ley 8024).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { normalizeText } from '../lib/knowledge/text'
import { creditoCuidados, motorCuidados, motorMoratoria, motorProrrata, parsearHijos, parsearTramos, prorrataMixta, ventanaMoratoria } from '../lib/rules/motores'

const n = normalizeText
const hoy = new Date(2026, 11, 14)

test('cuidados: adoptado cuenta 2 en total y se parsean distintas formas', () => {
  for (const [texto, total, adoptados] of [
    ['soy mamá de 4, a uno lo adopté', 4, 1],
    ['tengo 5 hijos, dos adoptados', 5, 2],
    ['tengo 3 hijos y adopté a uno', 3, 1],
    ['tengo 2 hijos, uno de ellos es adoptado', 2, 1],
    ['tengo 3 hijos, ninguno adoptado', 3, 0],
  ] as const) {
    const h = parsearHijos(n(texto))
    assert.equal(h?.total, total, texto)
    assert.equal(h?.adoptados, adoptados, texto)
  }
  assert.equal(creditoCuidados({ total: 4, adoptados: 1, discapacidad: 0, auhHijos: 0, auh12: null }).credito, 5)
  assert.equal(creditoCuidados({ total: 1, adoptados: 0, discapacidad: 1, auhHijos: 1, auh12: true }).credito, 4)
  assert.equal(creditoCuidados({ total: 2, adoptados: 0, discapacidad: 0, auhHijos: 1, auh12: false }).credito, 2)
})

test('cuidados: discapacidad y AUH son adicionales; menos de 12 meses no suma', () => {
  const h = parsearHijos(n('tengo 3 hijos, uno con discapacidad, cobré la AUH 2 años'))!
  assert.deepEqual([h.discapacidad, h.auhHijos, h.auh12], [1, 1, true])
  assert.equal(creditoCuidados(h).credito, 6)
  assert.equal(parsearHijos(n('tengo 2 hijos, cobré la AUH 6 meses'))?.auh12, false)
})

test('cuidados: antes de los 60 no se puede pedir y el faltante usa el crédito', () => {
  const t = motorCuidados({ texto: n('soy mamá de 4, a uno lo adopté, tengo 59 y 22 años de aportes'), sexo: 'mujer', edad: 59, aniosAportes: 22, hijos: 4 })!
  assert.match(t, /Crédito potencial: 5 años/)
  assert.match(t, /todavía no puede pedirlo/)
  assert.match(t, /= 27 años.*Faltarían 3 años/)
  assert.equal(motorCuidados({ texto: n('soy padre de 3 hijos'), sexo: 'varon', hijos: 3 }), undefined)
  assert.equal(motorCuidados({ texto: n('falleció mi marido, tengo 2 hijos'), sexo: 'mujer', hijos: 2 }), undefined)
})

test('cuidados: un hijo con discapacidad y AUH suma 4', () => {
  const t = motorCuidados({ texto: n('mi hijo tiene discapacidad y cobré la AUH por discapacidad como 6 años, ¿eso me suma años de aporte?') })!
  assert.match(t, /Crédito potencial: 4 años/)
  assert.match(t, /solo aplica si es mujer/)
})

test('moratoria: faltante declarado frente a la ventana', () => {
  const t = motorMoratoria({ texto: n('sigue vigente la moratoria? tengo 62 años mujer y me faltan como 10 años de aportes'), sexo: 'mujer', edad: 62, hoy })!
  assert.match(t, /le faltan unos 10 años.*podría cubrirlos/)
})

test('moratoria: ventana desde los 18 hasta 30/9/1993', () => {
  assert.equal(ventanaMoratoria(1930).desde, 1955)
  assert.equal(ventanaMoratoria(1980).maximo, 0)
  const v = ventanaMoratoria(1965, [1985, 1996])
  assert.ok(Math.abs(v.periodo!.anios - (1993.75 - 1985)) < 1e-9)
})

test('moratoria: avisa cuando la ventana no alcanza para lo que falta', () => {
  const t = motorMoratoria({ texto: n('mi esposo tiene 70, casi no aportó, 5 años nomás. ¿hay moratoria?'), edad: 70, hoy })!
  assert.match(t, /aproximado en 1956/)
  assert.match(t, /no alcanza/)
  assert.match(t, /PUAM/)
  const p = motorMoratoria({ texto: n('nací en 1965, soy mujer, trabajé en negro desde los 20 hasta los 30. ¿puedo comprar esos años?'), sexo: 'mujer', hoy })!
  assert.match(p, /solo hasta septiembre de 1993/)
  assert.equal(motorMoratoria({ texto: n('cuánto cobro de jubilación mínima'), edad: 66, hoy }), undefined)
})

test('prorrata mixta: Córdoba docente + ANSES pondera edad y servicios', () => {
  const tramos = parsearTramos(n('tengo 20 años en la caja de córdoba como docente y 10 en anses en comercio, soy mujer de 58'))
  assert.deepEqual(tramos.map(x => [x.anios, x.regimen.id]), [[20, 'cordoba_docente'], [10, 'anses']])
  const r = prorrataMixta(tramos, 'mujer')
  assert.ok(Math.abs(r.edad - 58) < 1e-9)
  assert.ok(Math.abs(r.servicios - 80 / 3) < 1e-9)
  const t = motorProrrata({ texto: n('tengo 20 años en la caja de córdoba como docente y 10 en anses en comercio, soy mujer de 58'), sexo: 'mujer', edad: 58 })!
  assert.match(t, /edad exigida aproximada 58 años/)
  assert.match(t, /puede elegir entre Caja de Córdoba y ANSES/)
  assert.match(t, /Sin 10 años frente a alumnos los servicios exigidos suben a 30 y también alcanza/)
})

test('prorrata mixta: sin sexo muestra ambas variantes y exige dos regímenes', () => {
  const t = motorProrrata({ texto: n('trabajé 12 años en el estado de santa fe y 18 en privada') })!
  assert.match(t, /Si es mujer: edad exigida aproximada 60/)
  assert.match(t, /Si es varón: edad exigida aproximada 65/)
  assert.equal(motorProrrata({ texto: n('tengo 30 años en anses') }), undefined)
  const u = motorProrrata({ texto: n('8 años en córdoba y 25 en anses'), sexo: 'varon' })!
  assert.match(u, /Caja otorgante: ANSES, la única con al menos 10 años/)
})

test('sexo por autodescripción gramatical', async () => {
  const { extraerDatosDelTexto } = await import('../lib/consulta')
  assert.equal(extraerDatosDelTexto('docente santafesina 53 años 28 de servicio frente alumnos').sexo, 'mujer')
  assert.equal(extraerDatosDelTexto('soy jubilado cordobés').sexo, 'varon')
  assert.equal(extraerDatosDelTexto('vivo en la provincia, tengo 60').sexo, undefined)
})
