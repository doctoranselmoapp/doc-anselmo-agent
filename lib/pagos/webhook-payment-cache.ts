import type { PagoMP } from './mercadopago'

const TTL_MS = 5 * 60_000
const cache = new Map<string, { pago: PagoMP | null; at: number }>()

export function readWebhookPaymentCache(id: string, now = Date.now()): PagoMP | null | undefined {
  const entry = cache.get(id)
  if (!entry) return undefined
  if (now - entry.at > TTL_MS) {
    cache.delete(id)
    return undefined
  }
  return entry.pago
}

export function writeWebhookPaymentCache(id: string, pago: PagoMP | null, now = Date.now()) {
  cache.set(id, { pago, at: now })
  if (cache.size > 2_000) {
    const first = cache.keys().next().value
    if (first) cache.delete(first)
  }
}

export function resetWebhookPaymentCacheForTests() {
  cache.clear()
}