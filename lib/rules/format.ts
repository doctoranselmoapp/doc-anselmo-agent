export function numero(n: number | null | undefined) {
  return n == null ? 'A confirmar' : n.toLocaleString('es-AR', { maximumFractionDigits: 10 })
}
export function anios(n: number | null | undefined) {
  return n == null ? 'A confirmar' : numero(n) + (n === 1 ? ' año' : ' años')
}
// Precisión de los datos ingresados, sin redondear a años de servicio completos.
export function diferencia(total: number, acreditado: number) {
  const resta = Math.max(0, total - acreditado)
  // Eliminá solo el ruido de la representación binaria en entradas de centésimas.
  const centesimas = Math.round(resta * 100) / 100
  return Math.abs(resta - centesimas) < 1e-12 ? centesimas : resta
}
