// Régimen docente (Ley 24.016, art. 3): campos opcionales del PR #89.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { REGIMENES_ESPECIALES, computarServicios, type RegimenEspecial } from '../lib/rules/data'
import { evaluarRequisitosGenerales, notasRegimenEspecial } from '../lib/rules/engine'

const docente = REGIMENES_ESPECIALES.find(r => r.id === 'docente')!

test('docente: los campos nuevos tienen las cifras del art. 3 y los campos viejos no cambian', () => {
  assert.deepEqual(docente.edad, { mujer: 57, varon: 60 })
  assert.equal(docente.servicios, '30 años de servicios (25 si 10 fueron al frente de alumnos)')
  assert.equal(docente.aniosServicios, 30)
  assert.deepEqual(docente.regla, {
    totales: 25,
    alFrenteDeAlumnos: 10,
    totalesSiFrenteMenor: 30,
    prorrateo: true,
    acumulaServiciosDocentes: true,
  })
  assert.equal(docente.computoDiferencial?.aniosEfectivos, 3)
  assert.equal(docente.computoDiferencial?.aniosComputables, 4)
  assert.equal(docente.requiereRevisionHumana, true)
})

test('los demás regímenes no tienen campos nuevos y conservan su salida de siempre', () => {
  for (const r of REGIMENES_ESPECIALES.filter(x => x.id !== 'docente')) {
    assert.equal(r.regla, undefined, r.id)
    assert.equal(r.computoDiferencial, undefined, r.id)
    assert.equal(r.requiereRevisionHumana, undefined, r.id)
    assert.deepEqual(notasRegimenEspecial(r), [], r.id)
  }
  const rural = evaluarRequisitosGenerales({ sexo: 'mujer', edad: 58, aniosAportes: 25, actividades: ['trabajador_rural'] })
  const e = rural.regimenesEspeciales.find(x => x.id === 'rural')!
  assert.equal(e.requisitos, 'Edad: 57 mujeres / 57 varones. 25 años con aportes en la actividad.')
  assert.equal(
    e.nota,
    'Los años tienen que ser en esa actividad. El motor no sabe cuántos de tus años de aportes corresponden a ella: confirmalo con tu certificación de servicios.',
  )
  assert.equal(e.fuente.titulo, 'Jubilación por actividades especiales (argentina.gob.ar)')
})

test('un régimen sin los campos opcionales sigue siendo válido para el tipo', () => {
  const minimo: RegimenEspecial = {
    id: 'x',
    nombre: 'X',
    edad: { mujer: 60, varon: 65 },
    servicios: '30 años',
    aniosServicios: 30,
    actividades: ['x'],
  }
  assert.deepEqual(notasRegimenEspecial(minimo), [])
})

test('docente: edad mínima 57 mujer / 60 varón', () => {
  const d = (sexo: 'mujer' | 'varon', edad: number) =>
    evaluarRequisitosGenerales({ sexo, edad, aniosAportes: 25, actividades: ['docente'] }).regimenesEspeciales.find(e => e.id === 'docente')
  assert.equal(d('mujer', 57)?.cumpleEdad, true)
  assert.equal(d('mujer', 56)?.cumpleEdad, false)
  assert.equal(d('varon', 60)?.cumpleEdad, true)
  assert.equal(d('varon', 59)?.cumpleEdad, false)
})

test('docente: la nota trae las cifras de la ley, prorrateo, acumulación, 4/3 y vigencia, sin dictaminar', () => {
  const r = evaluarRequisitosGenerales({ sexo: 'mujer', edad: 61, aniosAportes: 27, actividades: ['docente'] })
  const d = r.regimenesEspeciales.find(e => e.id === 'docente')!
  assert.match(d.nota, /25 años de servicios, de los cuales al menos 10/)
  assert.match(d.nota, /necesita 30 años de servicios/)
  assert.match(d.nota, /prorrateo/)
  assert.match(d.nota, /provinciales, municipales o en la enseñanza privada/)
  assert.match(d.nota, /4 años por cada 3 de servicios efectivos/)
  assert.match(d.nota, /Decreto 137\/2005/)
  assert.match(d.nota, /no determina si cumplís el régimen/)
  assert.equal(d.fuente.url, 'https://www.argentina.gob.ar/normativa/nacional/ley-24016-415/texto')
  assert.ok(r.fuentes.some(f => /ley-24016/.test(f.url)))
  assert.ok(r.fuentes.some(f => /decreto-137-2005/.test(f.url)))
  // El estado sigue siendo el del régimen general: no se agrega un dictamen docente.
  assert.equal(r.regimen, 'general')
})

test('no docente: no aparece el régimen docente ni sus notas', () => {
  const r = evaluarRequisitosGenerales({ sexo: 'varon', edad: 65, aniosAportes: 30, actividades: ['relacion_dependencia'] })
  assert.equal(r.regimenesEspeciales.some(e => e.id === 'docente'), false)
  assert.equal(r.fuentes.some(f => /ley-24016|decreto-137/.test(f.url)), false)
  assert.equal(JSON.stringify(r).includes('Ley 24.016'), false)
})

test('docente universitario no cae en el régimen docente', () => {
  const r = evaluarRequisitosGenerales({ sexo: 'mujer', edad: 61, aniosAportes: 27, actividades: ['docente_universitario'] })
  assert.equal(r.regimenesEspeciales.some(e => e.id === 'docente'), false)
  assert.ok(r.advertencias.some(w => /universitarios/.test(w)))
})

test('cómputo diferencial 4/3', () => {
  const cd = docente.computoDiferencial
  assert.equal(computarServicios(30, cd), 40)
  assert.equal(computarServicios(3, cd), 4)
  assert.equal(computarServicios(30, cd, false), 30)
  assert.equal(computarServicios(30), 30)
  assert.equal(computarServicios(30, { aplicaA: [], aniosEfectivos: 0, aniosComputables: 4 }), 30)
})
