import type { ContextoConsulta } from './consulta'
import { preparar, etiqueta, limites } from './plan'
import { sanitizePerfil } from './profile'
import { desglose } from './rules/scenarios'
export const SIMULATED_LABEL = 'Respuesta simulada · sin IA'
export function buildEmptyStreamFallback(ctx: ContextoConsulta) {
  return '**Resumen**\n\n' + respuestaLocal(ctx) + '\n\n_Respuesta de respaldo del motor local._'
}
export function buildSimulatedReply(ctx: ContextoConsulta) {
  return SIMULATED_LABEL + '\n\n' + respuestaLocal(ctx)
}
export function respuestaLocal(ctx: ContextoConsulta) {
  const p = sanitizePerfil(ctx.entrada)
  const plan = preparar(p)
  const q = ctx.pregunta ?? ''
  if (ctx.aclaracion) return etiqueta(p) + ctx.aclaracion
  const r = ctx.reglas
  const lines = [etiqueta(p) + '**Régimen general**']
  if (!ctx.seguimiento || /cu[aá]nt|falta|calcul|a[nñ]os/i.test(q)) lines.push(r.resumen, ...desglose(r))
  if (/papel|document|certifica/i.test(q))
    lines.push(
      '| Documentación | Estado |\n| --- | --- |\n' +
        plan.documentos.map((d) => '| ' + d + ' | A revisar |').join('\n'),
    )
  else if (/caja|jurisdicci/i.test(q)) lines.push(...plan.preguntas, ...plan.acciones.slice(0, 1))
  else if (/opci|hij|cuidad|moratoria|puam/i.test(q)) lines.push(...plan.opciones)
  else lines.push(...plan.acciones.slice(0, 2))
  if (r.datosFaltantes.length && !ctx.seguimiento)
    lines.push('Si conocés los datos, ¿podés completar lo que falta de la persona evaluada?')
  if (r.datosFaltantes.length) lines.push('Falta confirmar ' + r.datosFaltantes.join(', ') + '.')
  lines.push(...r.advertencias)
  if (!ctx.sinReferencia && ctx.hits[0]?.fuentes.length) lines.push('Ficha relacionada · ' + ctx.hits[0].jerarquia)
  else lines.push('Sin fuente específica para la pregunta. Confirmá con el organismo.')
  lines.push(limites)
  return lines.join('\n\n')
}
