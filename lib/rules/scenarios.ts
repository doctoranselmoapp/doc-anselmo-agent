import { anios, diferencia, numero } from './format'
import type { ResultadoReglas } from './engine'

export function escenario(base: number | null, reconocimiento: number) {
  return { reconocimiento, restante: base === null ? null : diferencia(base, reconocimiento) }
}
export function desglose(r: ResultadoReglas) {
  const lines = [
    r.aportesDeclarados === null
      ? 'Falta confirmar los aportes declarados.'
      : 'Diferencia inicial · ' +
        numero(r.aportesRequeridos) +
        ' − ' +
        numero(r.aportesDeclarados) +
        (r.aportesDeclarados > r.aportesRequeridos ? ' (sin faltante)' : ' = ' + anios(r.diferenciaInicial)),
    'Compensación por edad · ' +
      anios(r.compensacionAnios) +
      ' (cada 2 años por encima de la edad mínima equivalen a 1 de aportes).',
    'Diferencia después de compensar · ' + anios(r.faltanAniosAportes),
  ]
  for (const e of r.escenarios)
    lines.push(
      'Solo si ANSES reconoce ' +
        anios(e.reconocimiento) +
        ' por tareas de cuidado, quedarían por cubrir ' +
        anios(e.restante) +
        '.',
    )
  return lines
}
