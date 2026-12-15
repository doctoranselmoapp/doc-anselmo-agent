import { checkChatRateLimit, rateLimitKeyFromRequest } from './chat-rate-limit'
import { checkFreeLlmDailyQuota } from './chat-quota'
import { PASE_LLM_POR_DIA } from './pagos/config'
import { leerPaseDeRequest } from './pagos/pase'

export type ChatAbuseKeys = {
  ipKey: string
  llmDailyKey: string
  pasePaymentId: string | null
}

/** Claves de abuso basadas solo en IP de red y pase firmado; no usan Origin ni Referer. */
export function chatAbuseKeysFromRequest(request: Request, now = Date.now()): ChatAbuseKeys {
  const ipKey = rateLimitKeyFromRequest(request)
  const pase = leerPaseDeRequest(request, now)
  return {
    ipKey,
    llmDailyKey: pase ? `pase:${pase.paymentId}` : ipKey,
    pasePaymentId: pase?.paymentId ?? null,
  }
}

export type ChatBurstLimit =
  | { allowed: true; keys: ChatAbuseKeys }
  | { allowed: false; retryAfterSec: number }

/** Tope de ráfaga por IP y, con pase, también por pago (independiente del Origin). */
export function checkChatBurstLimits(request: Request, now = Date.now()): ChatBurstLimit {
  const keys = chatAbuseKeysFromRequest(request, now)
  const ip = checkChatRateLimit(keys.ipKey, now)
  if (!ip.allowed) return { allowed: false, retryAfterSec: ip.retryAfterSec }
  if (keys.pasePaymentId) {
    const pase = checkChatRateLimit(`pase:${keys.pasePaymentId}`, now)
    if (!pase.allowed) return { allowed: false, retryAfterSec: pase.retryAfterSec }
  }
  return { allowed: true, keys }
}

export function checkChatLlmDailyQuota(keys: ChatAbuseKeys, now = Date.now()): boolean {
  const max = keys.pasePaymentId ? PASE_LLM_POR_DIA : undefined
  return checkFreeLlmDailyQuota(keys.llmDailyKey, now, max).allowed
}