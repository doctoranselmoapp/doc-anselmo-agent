import { NextResponse } from 'next/server'
import { isAllowedPublicChatRequest } from '@/lib/api-guard'
import { rateLimitKeyFromRequest } from '@/lib/chat-rate-limit'
import { pagosHabilitados } from '@/lib/pagos/config'
import { evaluarPago, obtenerPago } from '@/lib/pagos/mercadopago'
import { emitirPase, opcionesCookiePase, PASE_COOKIE } from '@/lib/pagos/pase'
import { permitirPago } from '@/lib/pagos/rate-limit'

export const dynamic = 'force-dynamic'

const MENSAJES: Record<string, string> = {
  no_encontrado: 'No encontramos ese pago. Revisá el número de operación del comprobante de Mercado Pago.',
  pendiente: 'El pago todavía está pendiente. Cuando Mercado Pago lo apruebe, volvé a esta página.',
  no_aprobado: 'Ese pago no fue aprobado.',
  otro_producto: 'Ese pago no corresponde a la asesoría de Dr Anselmo.',
  monto: 'El monto de ese pago no coincide con el precio de la asesoría.',
  sin_fecha: 'No pudimos confirmar la fecha del pago.',
  vencido: 'El acceso de ese pago ya venció.',
}

/** Verifica el pago contra la API de Mercado Pago (no confía en los parámetros de la URL) y deja la cookie firmada. */
export async function POST(request: Request) {
  if (!isAllowedPublicChatRequest(request, 'POST /api/pagos/confirmar'))
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 403 })
  if (!pagosHabilitados())
    return NextResponse.json({ error: 'Los pagos todavía no están habilitados.' }, { status: 503 })
  if (!permitirPago('confirmar:' + rateLimitKeyFromRequest(request)))
    return NextResponse.json({ error: 'Demasiados intentos. Probá en unos minutos.' }, { status: 429 })
  let paymentId = ''
  try {
    const body = (await request.json()) as { paymentId?: unknown }
    paymentId = String(body?.paymentId ?? '').trim()
  } catch {
    /* body inválido */
  }
  if (!/^\d{1,20}$/.test(paymentId))
    return NextResponse.json({ error: 'Número de operación inválido.' }, { status: 400 })
  try {
    const r = evaluarPago(await obtenerPago(paymentId))
    if (!r.ok) {
      return NextResponse.json(
        { ok: false, motivo: r.motivo, error: MENSAJES[r.motivo] ?? 'No pudimos confirmar el pago.' },
        { status: r.motivo === 'pendiente' ? 202 : 402 },
      )
    }
    const { token, exp } = emitirPase(paymentId, r.aprobadoMs)
    const res = NextResponse.json({ ok: true, vence: new Date(exp * 1000).toISOString() })
    res.cookies.set(PASE_COOKIE, token, opcionesCookiePase(exp))
    res.headers.set('Cache-Control', 'no-store')
    return res
  } catch (e) {
    console.error('[pagos] confirmar', e instanceof Error ? e.message : 'error')
    return NextResponse.json({ error: 'No pudimos consultar Mercado Pago. Probá de nuevo en un momento.' }, { status: 502 })
  }
}
