import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import {
  PASE_DIAS,
  PRECIO_INFORME_ARS,
  PRODUCTO_DESCRIPCION,
  PRODUCTO_ID,
  PRODUCTO_TITULO,
  REFERENCIA_PREFIJO,
} from './config'

/** Cliente mínimo de Mercado Pago (Checkout Pro) por REST. El token sale de MP_ACCESS_TOKEN y nunca se loguea. */
const API = 'https://api.mercadopago.com'
type Fetch = typeof fetch

function token(): string {
  const t = process.env.MP_ACCESS_TOKEN?.trim()
  if (!t) throw new Error('mercadopago_not_configured')
  return t
}

export function armarPreferencia(origin: string, referencia = REFERENCIA_PREFIJO + randomBytes(9).toString('base64url')) {
  const https = origin.startsWith('https://')
  const vuelta = (estado: string) => origin + '/pago/resultado?estado=' + estado
  return {
    items: [
      {
        id: PRODUCTO_ID,
        title: PRODUCTO_TITULO,
        description: PRODUCTO_DESCRIPCION,
        quantity: 1,
        currency_id: 'ARS',
        unit_price: PRECIO_INFORME_ARS,
      },
    ],
    external_reference: referencia,
    back_urls: { success: vuelta('ok'), failure: vuelta('error'), pending: vuelta('pendiente') },
    // Mercado Pago solo acepta auto_return y notification_url con URLs públicas https.
    ...(https ? { auto_return: 'approved', notification_url: origin + '/api/pagos/webhook' } : {}),
    statement_descriptor: 'DR ANSELMO',
    metadata: { producto: PRODUCTO_ID },
  }
}

export async function crearPreferencia(origin: string, referencia?: string, fetchImpl: Fetch = fetch) {
  const res = await fetchImpl(API + '/checkout/preferences', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + token(),
      'Content-Type': 'application/json',
      'X-Idempotency-Key': randomBytes(16).toString('hex'),
    },
    body: JSON.stringify(armarPreferencia(origin, referencia)),
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new Error('mercadopago_preference_' + res.status)
  const data = (await res.json()) as { id?: string; init_point?: string }
  if (!data.init_point || !data.init_point.startsWith('https://')) throw new Error('mercadopago_preference_invalid')
  return { id: data.id ?? '', url: data.init_point }
}

export type PagoMP = {
  id: number | string
  status?: string
  currency_id?: string
  transaction_amount?: number
  external_reference?: string | null
  date_approved?: string | null
  payer?: { email?: string | null }
}

export function emailDelPagador(pago: PagoMP | null): string | null {
  const e = pago?.payer?.email?.trim().toLowerCase()
  return e && e.includes('@') ? e : null
}

export async function obtenerPago(id: string, fetchImpl: Fetch = fetch): Promise<PagoMP | null> {
  if (!/^\d{1,20}$/.test(id)) return null
  const res = await fetchImpl(API + '/v1/payments/' + id, {
    headers: { Authorization: 'Bearer ' + token() },
    signal: AbortSignal.timeout(10_000),
  })
  if (res.status === 404) return null
  if (!res.ok) throw new Error('mercadopago_payment_' + res.status)
  return (await res.json()) as PagoMP
}

/** Decide si un pago (traído de la API de MP, nunca del navegador) habilita el pase. */
export function evaluarPago(
  pago: PagoMP | null,
  now = Date.now(),
): { ok: true; aprobadoMs: number } | { ok: false; motivo: string } {
  if (!pago) return { ok: false, motivo: 'no_encontrado' }
  if (pago.status === 'pending' || pago.status === 'in_process' || pago.status === 'authorized')
    return { ok: false, motivo: 'pendiente' }
  if (pago.status !== 'approved') return { ok: false, motivo: 'no_aprobado' }
  if (!pago.external_reference?.startsWith(REFERENCIA_PREFIJO)) return { ok: false, motivo: 'otro_producto' }
  if (pago.currency_id !== 'ARS' || !(Number(pago.transaction_amount) >= PRECIO_INFORME_ARS))
    return { ok: false, motivo: 'monto' }
  const aprobadoMs = Date.parse(pago.date_approved ?? '')
  if (!Number.isFinite(aprobadoMs)) return { ok: false, motivo: 'sin_fecha' }
  if (aprobadoMs + PASE_DIAS * 86400_000 < now) return { ok: false, motivo: 'vencido' }
  return { ok: true, aprobadoMs: Math.min(aprobadoMs, now) }
}

/**
 * Valida la cabecera x-signature de los webhooks de Mercado Pago.
 * Manifest: id:[data.id];request-id:[x-request-id];ts:[ts];  HMAC-SHA256 hex con la clave secreta del panel.
 */
export function validarFirmaWebhook(input: {
  xSignature: string | null
  xRequestId: string | null
  dataId: string | null
  secret: string
  now?: number
  toleranciaSeg?: number
}): boolean {
  const { xSignature, xRequestId, secret } = input
  if (!xSignature || !secret) return false
  let ts = ''
  let v1 = ''
  for (const part of xSignature.split(',')) {
    const [k, v] = part.split('=', 2).map((s) => s?.trim() ?? '')
    if (k === 'ts') ts = v
    else if (k === 'v1') v1 = v
  }
  if (!ts || !/^[0-9a-f]{64}$/i.test(v1)) return false
  const tol = input.toleranciaSeg ?? 0
  if (tol > 0) {
    const tsMs = ts.length > 11 ? Number(ts) : Number(ts) * 1000
    if (!Number.isFinite(tsMs) || Math.abs((input.now ?? Date.now()) - tsMs) > tol * 1000) return false
  }
  let dataId = input.dataId ?? ''
  if (/^[a-z0-9]+$/i.test(dataId)) dataId = dataId.toLowerCase()
  let manifest = ''
  if (dataId) manifest += 'id:' + dataId + ';'
  if (xRequestId) manifest += 'request-id:' + xRequestId + ';'
  manifest += 'ts:' + ts + ';'
  const esperado = createHmac('sha256', secret).update(manifest).digest('hex')
  const a = Buffer.from(esperado)
  const b = Buffer.from(v1.toLowerCase())
  return a.length === b.length && timingSafeEqual(a, b)
}
