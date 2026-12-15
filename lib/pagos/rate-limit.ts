/** Límite en memoria para las rutas de pago (por instancia). */
const VENTANA_MS = 10 * 60_000
const MAX = 12
const MAX_CONFIRMAR = 5
const buckets = new Map<string, number[]>()

function permitir(key: string, max: number, windowMs = VENTANA_MS, now = Date.now()) {
  const ts = (buckets.get(key) ?? []).filter((t) => now - t < windowMs)
  if (ts.length >= max) {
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

export function permitirPago(key: string, now = Date.now()) {
  return permitir(key, MAX, VENTANA_MS, now)
}

/** Confirmación de pago: tope más bajo para frenar prueba de IDs de operación. */
export function permitirConfirmarPago(key: string, now = Date.now()) {
  return permitir('confirmar-v2:' + key, MAX_CONFIRMAR, VENTANA_MS, now)
}

/** Webhook de Mercado Pago: tope por IP por minuto. */
export function permitirWebhookPago(key: string, now = Date.now()) {
  return permitir('webhook:' + key, 30, 60_000, now)
}

export function resetPagoRateLimitForTests() {
  buckets.clear()
}
