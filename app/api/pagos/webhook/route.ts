import { NextResponse } from 'next/server'
import { rateLimitKeyFromRequest } from '@/lib/chat-rate-limit'
import { pagosHabilitados } from '@/lib/pagos/config'
import { permitirWebhookPago } from '@/lib/pagos/rate-limit'
import { readWebhookPaymentCache, writeWebhookPaymentCache } from '@/lib/pagos/webhook-payment-cache'
import { evaluarPago, obtenerPago, validarFirmaWebhook } from '@/lib/pagos/mercadopago'

export const dynamic = 'force-dynamic'

/**
 * Notificaciones de Mercado Pago. Sin base de datos: el desbloqueo se hace al volver del checkout
 * (o con el número de operación). Verificamos firma cuando hay secreto; siempre re-consultamos el pago
 * en la API de MP (nunca confiamos en el cuerpo del webhook para habilitar acceso).
 */
export async function POST(request: Request) {
  if (!process.env.MP_ACCESS_TOKEN?.trim())
    return NextResponse.json({ error: 'pagos_no_configurados' }, { status: 503 })
  if (!pagosHabilitados()) return NextResponse.json({ ok: true, ignorado: true })
  if (!permitirWebhookPago(rateLimitKeyFromRequest(request)))
    return NextResponse.json({ error: 'Demasiados intentos. Probá en unos minutos.' }, { status: 429 })

  const url = new URL(request.url)
  let body: { type?: string; action?: string; data?: { id?: unknown } } = {}
  try {
    body = (await request.json()) as typeof body
  } catch {
    /* MP a veces manda solo query params */
  }
  const tipo = url.searchParams.get('type') ?? url.searchParams.get('topic') ?? body.type ?? ''
  const dataId = url.searchParams.get('data.id') ?? url.searchParams.get('id') ?? (body.data?.id != null ? String(body.data.id) : '')

  const secret = process.env.MP_WEBHOOK_SECRET?.trim()
  if (secret) {
    const ok = validarFirmaWebhook({
      xSignature: request.headers.get('x-signature'),
      xRequestId: request.headers.get('x-request-id'),
      dataId: url.searchParams.get('data.id') ?? dataId,
      secret,
    })
    if (!ok) return NextResponse.json({ error: 'firma inválida' }, { status: 401 })
  }

  if (tipo !== 'payment') return NextResponse.json({ ok: true, ignorado: true })
  if (!/^\d{1,20}$/.test(dataId))
    return NextResponse.json({ error: 'id de pago inválido' }, { status: 400 })

  try {
    let fromCache = false
    let pago = readWebhookPaymentCache(dataId)
    if (pago === undefined) {
      pago = await obtenerPago(dataId)
      writeWebhookPaymentCache(dataId, pago)
    } else fromCache = true
    const r = evaluarPago(pago)
    console.info('[pagos] webhook', {
      id: dataId,
      status: pago?.status ?? 'no_encontrado',
      habilita: r.ok,
      firma: secret ? 'verificada' : 'sin_secreto',
      cache: fromCache ? 'hit' : 'miss',
    })
  } catch (e) {
    console.error('[pagos] webhook', e instanceof Error ? e.message : 'error')
    // 500 hace que Mercado Pago reintente más tarde.
    return NextResponse.json({ error: 'reintentar' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}