import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

const TTL_SEC = 45 * 60

let devSecret: string | null = null

const BOOTSTRAP_DERIVE_LABEL = 'anselmo-bootstrap-v1'

/**
 * Secreto HMAC: ANSCELMO/ANSELMO_BOOTSTRAP_SECRET si existe; si no, derivación estable del GROQ_API_KEY en producción.
 */
export function bootstrapSigningSecret(): string {
  const fromEnv = process.env.ANSCELMO_BOOTSTRAP_SECRET?.trim() || process.env.ANSELMO_BOOTSTRAP_SECRET?.trim()
  if (fromEnv && fromEnv.length >= 32) return fromEnv
  const groqKey = process.env.GROQ_API_KEY?.trim()
  if (process.env.NODE_ENV === 'production' && groqKey && groqKey.length >= 20) {
    return createHmac('sha256', BOOTSTRAP_DERIVE_LABEL).update(groqKey).digest('base64url')
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('bootstrap signing secret unavailable')
  }
  devSecret ??= randomBytes(32).toString('base64url')
  return devSecret
}

export function bootstrapSigningReady(): boolean {
  try {
    bootstrapSigningSecret()
    return true
  } catch {
    return false
  }
}

function sign(payload: string): string {
  return createHmac('sha256', bootstrapSigningSecret()).update(payload).digest('base64url')
}

export function issueBootstrapToken(
  origin: string,
  browserSessionId: string,
  now = Date.now(),
): { token: string; expiresInSec: number } {
  const exp = Math.floor(now / 1000) + TTL_SEC
  const nonce = randomBytes(16).toString('base64url')
  const payload = `${nonce}|${exp}|${origin}|${browserSessionId}`
  return { token: `${payload}.${sign(payload)}`, expiresInSec: TTL_SEC }
}

export function validateBootstrapToken(
  token: unknown,
  origin: string,
  browserSessionId: string,
  now = Date.now(),
): boolean {
  if (!bootstrapSigningReady()) return false
  if (typeof token !== 'string') return false
  const lastDot = token.lastIndexOf('.')
  if (lastDot < 8) return false
  const payload = token.slice(0, lastDot)
  const sig = token.slice(lastDot + 1)
  let expected: string
  try {
    expected = sign(payload)
  } catch {
    return false
  }
  if (sig.length !== expected.length) return false
  try {
    if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false
  } catch {
    return false
  }
  const parts = payload.split('|')
  if (parts.length < 4) return false
  const exp = Number(parts[1])
  if (!Number.isFinite(exp) || exp < now / 1000) return false
  if (normalizeOrigin(parts[2]!) !== normalizeOrigin(origin)) return false
  if (parts[3] !== browserSessionId) return false
  return true
}

function normalizeOrigin(value: string): string {
  try {
    return new URL(value).origin
  } catch {
    return value
  }
}

export function resetSigningForTests() {
  devSecret = null
}