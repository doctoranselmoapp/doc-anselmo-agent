import { NextResponse } from 'next/server'
import { isAllowedStateChangingRequest } from '@/lib/api-guard'
import { rateLimitKeyFromRequest } from '@/lib/chat-rate-limit'
import { referenciaCoincideCheckout, referenciaDeCookie } from '@/lib/pagos/checkout-intent'
import { pagosHabilitados } from '@/lib/pagos/config'
import { emailDelPagador, evaluarPago, obtenerPago } from '@/lib/pagos/mercadopago'
import { emitirPase, opcionesCookiePase, PASE_COOKIE } from '@/lib/pagos/pase'
import { permitirConfirmarPago } from '@/lib/pagos/rate-limit'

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

function normalizarEmail(input: unknown): string {
  return typeof input === 'string' ? input.trim().toLowerCase() : ''
}

/** Verifica el pago contra la API de Mercado Pago (no confía en los parámetros de la URL) y deja la cookie firmada. */
export async function POST(request: Request) {
  if (!isAllowedStateChangingRequest(request, 'POST /api/pagos/confirmar'))
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 403 })
  if (!pagosHabilitados())
    return NextResponse.json({ error: 'Los pagos todavía no están habilitados.' }, { status: 503 })
  const rateKey = rateLimitKeyFromRequest(request)
  if (!permitirConfirmarPago(rateKey))
    return NextResponse.json({ error: 'Demasiados intentos. Probá en unos minutos.' }, { status: 429 })
  let paymentId = ''
  let emailRecuperacion = ''
  try {
    const body = (await request.json()) as { paymentId?: unknown; email?: unknown }
    paymentId = String(body?.paymentId ?? '').trim()
    emailRecuperacion = normalizarEmail(body?.email)
  } catch {
    /* body inválido */
  }
  if (!/^\d{1,20}$/.test(paymentId))
    return NextResponse.json({ error: 'Número de operación inválido.' }, { status: 400 })
  const cookieHeader = request.headers.get('cookie')
  const tieneCheckout = referenciaDeCookie(cookieHeader) !== null
  if (!tieneCheckout && !emailRecuperacion) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Iniciá el pago desde este navegador o recuperá el acceso con el mail de Mercado Pago y el número de operación.',
        requiereEmail: true,
      },
      { status: 403 },
    )
  }
  try {
    const pago = await obtenerPago(paymentId)
    const r = evaluarPago(pago)
    if (!r.ok) {
      return NextResponse.json(
        { ok: false, motivo: r.motivo, error: MENSAJES[r.motivo] ?? 'No pudimos confirmar el pago.' },
        { status: r.motivo === 'pendiente' ? 202 : 402 },
      )
    }
    const recovery = !referenciaCoincideCheckout(cookieHeader, pago?.external_reference)
    if (recovery) {
      if (!emailRecuperacion) {
        return NextResponse.json(
          {
            ok: false,
            error:
              'Para recuperar el acceso en otro dispositivo, ingresá el mail que usaste en Mercado Pago y el número de operación.',
            requiereEmail: true,
          },
          { status: 403 },
        )
      }
      const mailPago = emailDelPagador(pago)
      if (!mailPago || mailPago !== emailRecuperacion) {
        return NextResponse.json(
          { ok: false, error: 'El mail no coincide con el pagador de esa operación en Mercado Pago.' },
          { status: 403 },
        )
      }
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