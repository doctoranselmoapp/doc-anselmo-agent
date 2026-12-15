// Tests del motor de reglas determinístico (régimen general Ley 24.241).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { entradaDesdePerfil, respuestaEnContexto, extraerDatosDelTexto } from '../lib/consulta'
import { MONTOS } from '../lib/rules/data'
import { evaluarRequisitosGenerales } from '../lib/rules/engine'

test('mujer 60 con 30 años cumple', () => {
  const r = evaluarRequisitosGenerales({ sexo: 'mujer', edad: 60, aniosAportes: 30 })
  assert.equal(r.estado, 'cumple')
  assert.equal(r.edadMinima, 60)
})

test('varón 64 con 35 años: le falta edad', () => {
  const r = evaluarRequisitosGenerales({ sexo: 'varon', edad: 64, aniosAportes: 35 })
  assert.equal(r.estado, 'falta_edad')
  assert.equal(r.faltanAniosEdad, 1)
})

test('compensación: 2 años de edad excedente = 1 año de aportes', () => {
  const r = evaluarRequisitosGenerales({ sexo: 'varon', edad: 69, aniosAportes: 28 })
  assert.equal(r.compensacionAnios, 2)
  assert.equal(r.estado, 'cumple')
  const r2 = evaluarRequisitosGenerales({ sexo: 'mujer', edad: 61, aniosAportes: 27 })
  assert.equal(r2.compensacionAnios, 0.5)
  assert.equal(r2.faltanAniosAportes, 2.5)
  assert.equal(r2.estado, 'faltan_aportes')
})

test('PUAM desde 65, con monto vigente y aviso si trabaja', () => {
  const r = evaluarRequisitosGenerales({ sexo: 'varon', edad: 66, aniosAportes: 10, sigueTrabajando: 'si' })
  const puam = r.alternativas.find((a) => a.id === 'puam')
  assert.ok(puam)
  assert.match(puam!.detalle, /La jubilación mínima es \$ 453\.796,70/)
  assert.match(puam!.detalle, /el 80% equivale a \$ 363\.037,36/)
  assert.ok(r.advertencias.some((w) => /PUAM es incompatible/.test(w)))
  assert.equal(
    evaluarRequisitosGenerales({ sexo: 'mujer', edad: 64, aniosAportes: 10 }).alternativas.some(
      (a) => a.id === 'puam',
    ),
    false,
  )
})

test('moratoria: solo 24.476 y solo si ya tiene la edad; 27.705 cerrada', () => {
  const con = evaluarRequisitosGenerales({ sexo: 'mujer', edad: 62, aniosAportes: 20 })
  const m = con.alternativas.find((a) => a.id === 'moratoria_24476')
  assert.ok(m)
  assert.match(m!.detalle, /27\.705 cerró el 23\/03\/2025/)
  const sin = evaluarRequisitosGenerales({ sexo: 'mujer', edad: 55, aniosAportes: 20 })
  assert.equal(
    sin.alternativas.some((a) => a.id === 'moratoria_24476'),
    false,
  )
})

test('tareas de cuidado: mujer 60+ con hijos', () => {
  const r = evaluarRequisitosGenerales({ sexo: 'mujer', edad: 61, aniosAportes: 27, hijos: 2 })
  assert.equal(r.tareasDeCuidado?.aniosEstimados, 2)
  assert.ok(r.alternativas.some((a) => a.id === 'tareas_de_cuidado'))
  assert.equal(
    evaluarRequisitosGenerales({ sexo: 'varon', edad: 66, aniosAportes: 27, hijos: 2 }).tareasDeCuidado,
    null,
  )
})

test('datos faltantes y sexo X', () => {
  assert.equal(evaluarRequisitosGenerales({ edad: 60 }).estado, 'datos_insuficientes')
  const x = evaluarRequisitosGenerales({ sexo: 'x', edad: 63, aniosAportes: 30 })
  assert.equal(x.estado, 'datos_insuficientes')
  assert.equal(x.edadMinima, null)
})

test('régimen especial docente y advertencia de caja provincial', () => {
  const r = evaluarRequisitosGenerales({
    sexo: 'mujer',
    edad: 61,
    aniosAportes: 27,
    actividades: ['docente'],
    provincia: 'Buenos Aires',
  })
  const d = r.regimenesEspeciales.find((e) => e.id === 'docente')
  assert.equal(d?.edadMinima, 57)
  assert.equal(d?.cumpleEdad, true)
  assert.ok(r.advertencias.some((w) => /caja provincial/.test(w)))
})

test('montos de la Res. ANSES 327/2026', () => {
  assert.equal(MONTOS.haberMinimo, 453796.7)
  assert.equal(MONTOS.haberMaximo, 3053622.04)
  assert.equal(MONTOS.pbu, 207591.27)
  assert.equal(MONTOS.puam, 363037.36)
  assert.equal(Math.round(MONTOS.haberMinimo * 0.8 * 100) / 100, MONTOS.puam)
})

test('extrae datos del texto libre', () => {
  const d = extraerDatosDelTexto(
    'Soy mujer de 61 años, docente en PBA con 22 años frente a curso y 5 en comercio sin superposición. Tengo 2 hijos.',
  )
  assert.equal(d.sexo, 'mujer')
  assert.equal(d.edad, 61)
  assert.equal(d.aniosAportes, 27)
  assert.equal(d.hijos, 2)
  assert.deepEqual(d.jurisdicciones, ['Buenos Aires'])
  assert.ok(d.actividades?.includes('docente'))
})

test('extracción conservadora en casos simulados', () => {
  for (const [texto, n] of [
    ['20 años de aportes, de los cuales 10 en comercio', 20],
    ['20,5 años de aportes', 20.5],
    ['Tengo cero aportes', 0],
    ['0 años de aportes', 0],
    ['Tengo 12 años en comercio y 6 en docencia', undefined],
    ['20 años de aportes y 10 años de aportes', undefined],
  ] as const)
    assert.equal(extraerDatosDelTexto(texto).aniosAportes, n, texto)
  assert.deepEqual(extraerDatosDelTexto('Docente universitario').actividades, ['docente_universitario'])
  assert.deepEqual(extraerDatosDelTexto('Soy contador, consulto por mi madre docente').actividades, ['docente'])
  assert.equal(extraerDatosDelTexto('Soy abogada, asesoro a una clienta de 60 años').actividades, undefined)
  assert.equal(extraerDatosDelTexto('Tengo 20,5 años de aportes').edad, undefined)
})

test('sin confirmación no se suman años de dos actividades', () => {
  const d = extraerDatosDelTexto(
    'Soy mujer de 61 años, docente en PBA con 22 años frente a curso y 5 en comercio. Tengo 2 hijos.',
  )
  assert.equal(d.aniosAportes, undefined)
  assert.equal(d.edad, 61)
  assert.ok(d.actividades?.includes('docente'))
})

test('el diálogo conserva los datos a lo largo de varios turnos', () => {
  const datos = entradaDesdePerfil({}, [
    'Consulto por mi madre',
    respuestaEnContexto('61', '¿Qué edad tiene?'),
    'Mujer',
    respuestaEnContexto('24 años', '¿Cuántos años de aportes tiene?'),
    'Docente en Mendoza',
    'Monotributista en Salta',
    'ANSES',
  ])
  assert.equal(datos.rol, 'tercero')
  assert.equal(datos.edad, 61)
  assert.equal(datos.aniosAportes, 24)
  assert.deepEqual(datos.cajas, ['ANSES'])
  assert.deepEqual(datos.jurisdicciones, ['Mendoza', 'Salta'])
  assert.deepEqual(datos.actividades, ['docente', 'monotributo'])
  assert.equal(respuestaEnContexto('23', '¿En qué trabajaste?'), '23')
})

test('el chat reúne datos de distintos turnos y distingue tramos sucesivos', () => {
  const docente = entradaDesdePerfil({}, ['tengo 54', 'llevo 27 años frente al aula, todos con aportes', 'soy mujer'])
  assert.equal(docente.edad, 54)
  assert.equal(docente.sexo, 'mujer')
  assert.equal(docente.aniosAportes, 27)
  assert.deepEqual(docente.actividades, ['docente'])
  const mixto = extraerDatosDelTexto('64 años, hombre; aporté como autónomo 18 años y antes 5 en relación de dependencia')
  assert.equal(mixto.edad, 64)
  assert.equal(mixto.aniosAportes, 23)
  const madre = extraerDatosDelTexto('Soy mujer de 60, crié a tres hijos')
  assert.equal(madre.edad, 60)
  assert.equal(madre.hijos, 3)
  assert.equal(madre.sexo, 'mujer')
})

import { armarContexto } from '../lib/consulta'
import { sanitizePerfil } from '../lib/profile'

test('el contexto separa límites provinciales, estimaciones y vigencia sin fuentes', () => {
  const contexto = (pregunta: string, datos: object) => armarContexto({
    pregunta, textosUsuario: [pregunta], perfil: sanitizePerfil(datos),
    searcher: { size: 0, documentos: 0, search: () => [] },
  }).texto
  const ips = contexto('Soy docente del IPS bonaerense', {})
  assert.match(ips, /Sin fragmentos verificados/)
  assert.doesNotMatch(ips, /MOTOR NACIONAL/)
  const madre = contexto('¿Cuánto me reconocen?', { sexo: 'mujer', edad: 61, hijos: 3 })
  assert.match(madre, /estimación base de 3/)
  assert.doesNotMatch(madre, /AUH/)
  const autonomo = contexto('Soy autónomo', { sexo: 'varon', edad: 65, aniosAportes: 23 })
  assert.match(autonomo, /Sin fragmentos verificados/)
  assert.doesNotMatch(autonomo, /24\.476/)
})
