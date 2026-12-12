/** Cupo diario de respuestas con LLM en modo gratuito (PAYMENTS_PROVIDER=none). */

const DAY_MS = 24 * 60 * 60 * 1000
const MAX_LLM_PER_IP_PER_DAY = 6

type DayBucket = { windowStart: number; count: number }

const daily = new Map<string, DayBucket>()
const MAX_KEYS = 10_000

export function resetChatQuotaForTests() {
  daily.clear()
}

export function checkFreeLlmDailyQuota(ipKey: string, now = Date.now()): { allowed: true } | { allowed: false } {
  let bucket = daily.get(ipKey)
  if (!bucket || now - bucket.windowStart > DAY_MS) {
    bucket = { windowStart: now, count: 0 }
    daily.set(ipKey, bucket)
    if (daily.size > MAX_KEYS) {
      const first = daily.keys().next().value
      if (first) daily.delete(first)
    }
  }
  if (bucket.count >= MAX_LLM_PER_IP_PER_DAY) return { allowed: false }
  bucket.count += 1
  return { allowed: true }
}