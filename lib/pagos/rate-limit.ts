/** Límite en memoria para las rutas de pago (por instancia). */
const VENTANA_MS = 10 * 60_000
const MAX = 12
const buckets = new Map<string, number[]>()

export function permitirPago(key: string, now = Date.now()) {
  const ts = (buckets.get(key) ?? []).filter((t) => now - t < VENTANA_MS)
  if (ts.length >= MAX) {
    buckets.set(key, ts)
    return false
  }
  ts.push(now)
  buckets.set(key, ts)
  if (buckets.size > 5000) {
    const first = buckets.keys().next().value
    if (first) buckets.delete(first)
  }
  return true
}

export function resetPagoRateLimitForTests() {
  buckets.clear()
}
