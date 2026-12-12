// Exporta landing/lib/rules/data.ts (fuente única de reglas y montos de la app)
// a fetch-agent/data/anselmo_rules.json, que usa el agente Python.
// Uso (desde la raíz del repo):  node --experimental-strip-types fetch-agent/tools/export_rules.mjs
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const here = path.dirname(fileURLToPath(import.meta.url))
const repo = path.resolve(here, '..', '..')
const data = await import(path.join(repo, 'landing', 'lib', 'rules', 'data.ts'))

const out = {
  _generado_desde: 'landing/lib/rules/data.ts',
  _nota: 'No editar a mano: regenerar con tools/export_rules.mjs cuando cambie data.ts.',
  fuentes: data.FUENTES,
  regimen_general: data.REGIMEN_GENERAL,
  puam: data.PUAM,
  montos: data.MONTOS,
  moratorias: data.MORATORIAS,
  regimenes_especiales: data.REGIMENES_ESPECIALES,
}
const target = path.join(repo, 'fetch-agent', 'data', 'anselmo_rules.json')
writeFileSync(target, JSON.stringify(out, null, 2) + '\n')
console.log('escrito', path.relative(repo, target))
