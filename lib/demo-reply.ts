import type { ContextoConsulta } from './consulta'
import { preparar, etiqueta } from './plan'
import { sanitizePerfil } from './profile'
import { desglose } from './rules/scenarios'
export const SIMULATED_LABEL = 'Respuesta simulada'
export function buildEmptyStreamFallback(ctx: ContextoConsulta) {
  return respuestaLocal(ctx)
}
export function buildSimulatedReply(ctx: ContextoConsulta) {
  return SIMULATED_LABEL + '\n\n' + respuestaLocal(ctx)
}
export function avisoCuidados(ctx: ContextoConsulta) {
  if (!ctx.reglas.tareasDeCuidado?.aplica) return ''
  if (ctx.seguimiento && !/hij|crié|cuidad|mujer|madre|años|aporte/i.test(ctx.pregunta ?? '')) return ''
  return 'Por los hijos, vale la pena consultar en ANSES si se pueden sumar años de aportes por tareas de cuidado (Decreto 475/2021). El reconocimiento depende de la documentación de cada caso.'
}

export function proximaPregunta(ctx: ContextoConsulta, anterior = '') {
  if (ctx.consultaEspecial) return ''
  const p = ctx.entrada
  const tercero = p.rol === 'tercero'
  const docente = p.actividades?.includes('docente')
  const opciones: [boolean, RegExp, string][] = [
    [p.edad == null, /edad|años ten/i, tercero ? '¿Qué edad tiene esa persona?' : '¿Qué edad tenés?'],
    [p.aniosAportes == null, /años de aportes|años aportados/i,
      tercero ? '¿Cuántos años de aportes tiene en total?' : '¿Cuántos años de aportes tenés en total?'],
    [!p.sexo, /sexo|DNI/i, 'Para ubicar la edad de referencia, ¿qué sexo figura en el DNI?'],
    [!p.actividades?.length, /trabaj/i, tercero ? '¿En qué trabajó esa persona?' : '¿En qué trabajaste?'],
    [!p.cajas?.length, /caja|IPS/i, docente && p.jurisdicciones?.includes('Buenos Aires')
      ? 'Para saber qué régimen docente revisar, ¿los aportes fueron al IPS bonaerense o a otra caja?'
      : '¿A qué caja fueron los aportes?'],
    [!p.jurisdicciones?.length, /provincia/i, '¿En qué provincia fue ese trabajo?'],
  ]
  const ultima = anterior.split('¿').at(-1) ?? ''
  return opciones.find(([falta, patron]) => falta && !patron.test(ultima))?.[2] ?? ''
}

export function cuentaBreve(ctx: ContextoConsulta) {
  const r = ctx.reglas
  if (ctx.respuestaFija || ctx.consultaEspecial || ctx.hits?.some(h => h.docId.startsWith('caja-'))) return ''
  if (r.estado === 'datos_insuficientes' || r.regimenesEspeciales.length ||
    ctx.entrada.actividades?.some(a => a.startsWith('docente')) ||
    ctx.entrada.cajas?.some(c => c !== 'ANSES')) return ''
  if (ctx.entrada.simulado) return desglose(r).join('\n\n')
  if (ctx.seguimiento && !/calcul|cuánto|me falta|puedo jubilar/i.test(ctx.pregunta ?? '')) return ''
  return 'En el régimen general, ' + r.resumen.charAt(0).toLowerCase() + r.resumen.slice(1)
}

export function respuestaLocal(ctx: ContextoConsulta) {
  const p = sanitizePerfil(ctx.entrada)
  const plan = preparar(p)
  const q = ctx.pregunta ?? ''
  if (ctx.aclaracion) return etiqueta(p) + ctx.aclaracion
  if (ctx.respuestaFija) return etiqueta(p) + ctx.respuestaFija
  const r = ctx.reglas
  const cuidado = avisoCuidados(ctx)
  const siguiente = proximaPregunta(ctx)
  if (siguiente && !/papel|document|certifica|opci|hij|cuidad|moratoria|puam|historia laboral|no s[eé]|no recuerdo|calcul|cuánto|me falta/i.test(q))
    return etiqueta(p) + [cuidado, siguiente].filter(Boolean).join('\n\n')
  const lines: string[] = []
  if (cuidado) lines.push(cuidado)
  const cuenta = cuentaBreve(ctx)
  if (cuenta) lines.push(cuenta)
  if (/papel|document|certifica/i.test(q))
    lines.push(
      '| Documentación | Estado |\n| --- | --- |\n' +
        plan.documentos.map((d) => '| ' + d + ' | A revisar |').join('\n'),
    )
  else if (/opci|hij|cuidad|moratoria|puam/i.test(q)) lines.push(...plan.opciones.slice(0, 1))
  else if (p.actividades?.includes('docente'))
    lines.push('Pedí una certificación de los períodos frente al aula para que la caja pueda revisar tu caso docente.')
  else lines.push(...plan.acciones.slice(0, 1))
  lines.push(...r.advertencias.filter(a => !a.includes('Revisión humana')).slice(0, 1))
  if (siguiente && !/no s[eé]|no recuerdo/i.test(q)) lines.push(siguiente)
  return etiqueta(p) + lines.join('\n\n')
}
