import { createHmac, timingSafeEqual } from 'node:crypto'
import { bootstrapSigningSecret } from '../signing'
import { PASE_DIAS } from './config'

/** Cookie HttpOnly firmada que habilita el informe y el chat ampliado. Sin base de datos. */
export const PASE_COOKIE = 'anselmo_pase'
const VERSION = 'v1'
const DERIVE_LABEL = 'anselmo-pase-v1'

function secreto(): string {
  const env = process.env.ANSELMO_PAYMENTS_SECRET?.trim()
  if (env && env.length >= 32) return env
  // Derivado del secreto de firma existente: no hace falta otra variable para arrancar.
  return createHmac('sha256', DERIVE_LABEL).update(bootstrapSigningSecret()).digest('base64url')
}

function firmar(paymentId: string, exp: number) {
  return createHmac('sha256', secreto()).update('pase|' + VERSION + '|' + paymentId + '|' + exp).digest('base64url')
}

export function emitirPase(paymentId: string, aprobadoMs: number) {
  const exp = Math.floor(aprobadoMs / 1000) + PASE_DIAS * 86400
  return { token: [VERSION, paymentId, exp, firmar(paymentId, exp)].join('.'), exp }
}

export type PaseValido = { paymentId: string; exp: number }

export function validarPase(token: unknown, now = Date.now()): PaseValido | null {
  if (typeof token !== 'string' || token.length > 200) return null
  const [v, paymentId, expRaw, sig, ...resto] = token.split('.')
  if (resto.length || v !== VERSION || !paymentId || !/^\d{1,20}$/.test(paymentId) || !sig) return null
  const exp = Number(expRaw)
  if (!Number.isSafeInteger(exp) || exp * 1000 < now) return null
  let esperado: string
  try {
    esperado = firmar(paymentId, exp)
  } catch {
    return null
  }
  const a = Buffer.from(sig)
  const b = Buffer.from(esperado)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  return { paymentId, exp }
}

export function leerPaseDeRequest(request: Request, now = Date.now()): PaseValido | null {
  const m = request.headers.get('cookie')?.match(/(?:^|;\s*)anselmo_pase=([^;]+)/)
  if (!m?.[1]) return null
  try {
    return validarPase(decodeURIComponent(m[1]), now)
  } catch {
    return null
  }
}

export function opcionesCookiePase(exp: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    expires: new Date(exp * 1000),
  }
}
