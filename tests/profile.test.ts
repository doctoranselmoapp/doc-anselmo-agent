import test from 'node:test'
import assert from 'node:assert/strict'
import { sanitizePerfil, ACTIVIDADES, PROVINCIAS, ROLES, num, PROFILE_STORAGE_KEY } from '../lib/profile'
import { guardarCaso, borrarCaso, cargarCaso, guardar } from '../lib/storage'

test('perfil v1 conserva comas, ceros y todas las actividades válidas', () => {
  const actividades = ACTIVIDADES.map((a) => a.id)
  const p = sanitizePerfil({
    edad: '60',
    sexo: 'mujer',
    aniosAportes: '20,5',
    actividades: [...actividades, 'falsa'],
    jurisdicciones: PROVINCIAS,
    hijos: 0,
  })
  assert.deepEqual(p, {
    edad: 60,
    sexo: 'mujer',
    aniosAportes: 20.5,
    exterior: 'si',
    actividades,
    jurisdicciones: PROVINCIAS,
    hijos: 0,
  })
  for (const v of ['', null, ' ', false, '20,,,5', '205', '0x13', '-1', Infinity])
    assert.equal(num(v, 0, 60), undefined)
})

test('familiar y profesional se unifican como consulta para un tercero', () => {
  assert.deepEqual(ROLES, { propio: 'Para mí', tercero: 'Para un tercero/familiar' })
  assert.equal(sanitizePerfil({ rol: 'familiar' }).rol, 'tercero')
  assert.equal(sanitizePerfil({ rol: 'profesional' }).rol, 'tercero')
  assert.equal(sanitizePerfil({ rol: 'tercero' }).rol, 'tercero')
})

test('sin almacenamiento, con datos corruptos y al cambiar de caso', () => {
  guardar(PROFILE_STORAGE_KEY, '{')
  assert.deepEqual(cargarCaso(), {})
  guardarCaso({ edad: 57 })
  const demo = cargarCaso('docente')
  assert.equal(demo.simulado, true)
  assert.equal(guardarCaso(demo), false)
  assert.deepEqual(cargarCaso(), { edad: 57 })
  borrarCaso()
  assert.deepEqual(cargarCaso(), {})
})
