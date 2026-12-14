import { createHash } from 'node:crypto'

// Límite simple en memoria por instancia (edge-safe en Workers si se replica el patrón).

const WINDOW_MS = 60_000
const MAX_CHAT_REQUESTS = 15
const BOOTSTRAP_WINDOW_MS = 5 * 60_000
const MAX_BOOTSTRAP_REQUESTS = 3

type Bucket = { timestamps: number[] }

const buckets = new Map<string, Bucket>()

const MAX_BUCKETS = 5000

function touchBucket(key: string, now: number): Bucket {
  let bucket = buckets.get(key)
  if (!bucket) {
    if (buckets.size >= MAX_BUCKETS) {
      const oldest = buckets.keys().next().value
      if (oldest) buckets.delete(oldest)
    }
    bucket = { timestamps: [] }
    buckets.set(key, bucket)
  }
  return bucket
}

export function resetRateLimitForTests() {
  buckets.clear()
}

function checkRateLimit(
  key: string,
  windowMs: number,
  maxRequests: number,
  now: number,
): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const bucket = touchBucket(key, now)
  bucket.timestamps = bucket.timestamps.filter(t => now - t < windowMs)
  bucket.timestamps.push(now)
  if (bucket.timestamps.length > maxRequests) {
    bucket.timestamps.pop()
    const oldest = bucket.timestamps[0] ?? now
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000))
    return { allowed: false, retryAfterSec }
  }
  return { allowed: true }
}

export function checkChatRateLimit(key: string, now = Date.now()): { allowed: true } | { allowed: false; retryAfterSec: number } {
  return checkRateLimit(key, WINDOW_MS, MAX_CHAT_REQUESTS, now)
}

export function checkBootstrapRateLimit(key: string, now = Date.now()): { allowed: true } | { allowed: false; retryAfterSec: number } {
  return checkRateLimit('bootstrap:' + key, BOOTSTRAP_WINDOW_MS, MAX_BOOTSTRAP_REQUESTS, now)
}

/** Clave de límite: IP del proxy (último salto), no el primer X-Forwarded-For spoofable. */
export function rateLimitKeyFromRequest(request: Request): string {
  for (const header of ['cf-connecting-ip', 'true-client-ip', 'fly-client-ip'] as const) {
    const v = request.headers.get(header)?.trim()
    if (v) return 'ip:' + v.slice(0, 64)
  }
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    const parts = forwarded.split(',').map(s => s.trim()).filter(Boolean)
    if (parts.length > 0) return 'ip:' + parts[parts.length - 1]!.slice(0, 64)
  }
  const realIp = request.headers.get('x-real-ip')?.trim()
  if (realIp) return 'ip:' + realIp.slice(0, 64)
  const ua = (request.headers.get('user-agent') ?? '').slice(0, 120)
  const lang = (request.headers.get('accept-language') ?? '').slice(0, 60)
  const digest = createHash('sha256').update(ua + '\0' + lang).digest('base64url').slice(0, 24)
  return 'fp:' + digest
}