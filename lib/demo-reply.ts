// Respuesta del modo demo (sin clave de IA): se arma con el motor de reglas y la
// base de conocimiento, sin llamar a ningún modelo, y queda rotulada como simulada.
import type { ContextoConsulta } from '@/lib/consulta'
import { formatPesos } from '@/lib/rules/engine'

export const SIMULATED_LABEL = '[Respuesta simulada: modo demo, sin llamada a un modelo de IA]'

/** Cuando el modelo no devolvió texto (error, filtro o stream vacío). */
export function buildEmptyStreamFallback(ctx: ContextoConsulta): string {
  const base = buildSimulatedReply(ctx)
  return (
    '**Resumen**\n' +
    ctx.reglas.resumen.slice(0, 280) +
    (ctx.reglas.resumen.length > 280 ? '…' : '') +
    '\n\n' +
    base.replace(SIMULATED_LABEL + '\n\n', '') +
    '\n\n_[Respuesta de respaldo: el modelo no entregó texto; orientación basada en reglas y base de conocimiento.]_'
  )
}

export function buildSimulatedReply(ctx: ContextoConsulta): string {
  const r = ctx.reglas
  const lines: string[] = [SIMULATED_LABEL, '']
  if (r.estado === 'datos_insuficientes') {
    lines.push('Para orientarte bien necesito un par de datos más:')
    r.datosFaltantes.slice(0, 2).forEach((d, i) => lines.push(i + 1 + '. ¿Me decís tu ' + d + '?'))
    lines.push('', 'Con eso te armo el plan de acción.')
  } else {
    lines.push('**Tu situación**', r.resumen, '')
    const opciones = [
      ...r.regimenesEspeciales.map(e => '- **' + e.nombre + '**: ' + e.requisitos + ' ' + e.nota),
      ...r.alternativas.map(a => '- **' + a.titulo + '**: ' + a.detalle),
    ]
    if (opciones.length) lines.push('**Tus opciones**', ...opciones, '')
    lines.push(
      '**Plan de acción**',
      '1. Entrá a Mi ANSES con tu clave de la Seguridad Social y revisá tu Historia Laboral.',
      '2. Si faltan años, juntá certificados de servicios y recibos de sueldo de esos períodos.',
      '3. Sacá turno en ANSES para iniciar el trámite (es gratis).',
      '',
      '**Papeles para juntar**: DNI, Historia Laboral de Mi ANSES, certificaciones de servicios y, si aplica, partidas de nacimiento de tus hijos.',
    )
    if (r.advertencias.length) lines.push('', '**Para tener en cuenta**', ...r.advertencias.map(w => '- ' + w))
  }
  if (ctx.hits.length) {
    lines.push('', '**De la base de conocimiento**', ...ctx.hits.slice(0, 2).map(h => '- ' + h.titulo + ' › ' + h.seccion))
  }
  lines.push('', 'Haber mínimo vigente (' + r.montos.norma + '): ' + formatPesos(r.montos.haberMinimo) + '.')
  lines.push('', '_Orientación general hecha por IA. No reemplaza a ANSES, a tu caja ni a un abogado previsionalista._')
  return lines.join('\n')
}
