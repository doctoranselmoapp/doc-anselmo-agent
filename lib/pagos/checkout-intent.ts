import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { bootstrapSigningSecret } from '../signing'
import { REFERENCIA_PREFIJO } from './config'

/** Cookie HttpOnly que ata el checkout de este navegador a un external_reference de Mercado Pago. */
export const CHECKOUT_COOKIE = 'anselmo_checkout'
const TTL_SEC = 48 * 60 * 60

function firmar(nonce: string, exp: number): string {
  return createHmac('sha256', bootstrapSigningSecret())
    .update('checkout-intent|' + nonce + '|' + exp)
    .digest('base64url')
}

export function nuevaReferenciaCheckout(now = Date.now()) {
  const nonce = randomBytes(12).toString('base64url')
  const exp = Math.floor(now / 1000) + TTL_SEC
  const referencia = REFERENCIA_PREFIJO + nonce
  const token = [nonce, exp, firmar(nonce, exp)].join('.')
  return { referencia, token, exp }
}

export function referenciaDeCookie(cookieHeader: string | null, now = Date.now()): string | null {
  const m = cookieHeader?.match(/(?:^|;\s*)anselmo_checkout=([^;]+)/)
  if (!m?.[1]) return null
  let token = m[1]
  try {
    token = decodeURIComponent(token)
  } catch {
    return null
  }
  const [nonce, expRaw, sig] = token.split('.')
  if (!nonce || !sig || !/^[A-Za-z0-9_-]+$/.test(nonce)) return null
  const exp = Number(expRaw)
  if (!Number.isSafeInteger(exp) || exp * 1000 < now) return null
  let esperado: string
  try {
    esperado = firmar(nonce, exp)
  } catch {
    return null
  }
  const a = Buffer.from(sig)
  const b = Buffer.from(esperado)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  return REFERENCIA_PREFIJO + nonce
}

export function referenciaCoincideCheckout(
  cookieHeader: string | null,
  externalRef: string | null | undefined,
  now = Date.now(),
): boolean {
  if (!externalRef?.startsWith(REFERENCIA_PREFIJO)) return false
  const esperada = referenciaDeCookie(cookieHeader, now)
  return !!esperada && esperada === externalRef
}

export function opcionesCookieCheckout(exp: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    expires: new Date(exp * 1000),
  }
}