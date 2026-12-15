import { NextResponse } from 'next/server'
import { isAllowedStateChangingRequest, requestOrigin } from '@/lib/api-guard'
import { rateLimitKeyFromRequest } from '@/lib/chat-rate-limit'
import {
  CHECKOUT_COOKIE,
  nuevaReferenciaCheckout,
  opcionesCookieCheckout,
} from '@/lib/pagos/checkout-intent'
import { pagosHabilitados } from '@/lib/pagos/config'
import { crearPreferencia } from '@/lib/pagos/mercadopago'
import { permitirPago } from '@/lib/pagos/rate-limit'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  if (!isAllowedStateChangingRequest(request, 'POST /api/pagos/checkout'))
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 403 })
  if (!pagosHabilitados())
    return NextResponse.json({ error: 'Los pagos todavía no están habilitados.' }, { status: 503 })
  if (!permitirPago('checkout:' + rateLimitKeyFromRequest(request)))
    return NextResponse.json({ error: 'Demasiados intentos. Probá en unos minutos.' }, { status: 429 })
  try {
    const intent = nuevaReferenciaCheckout()
    const { url } = await crearPreferencia(requestOrigin(request), intent.referencia)
    const res = NextResponse.json({ url }, { headers: { 'Cache-Control': 'no-store' } })
    res.cookies.set(CHECKOUT_COOKIE, intent.token, opcionesCookieCheckout(intent.exp))
    return res
  } catch (e) {
    console.error('[pagos] checkout', e instanceof Error ? e.message : 'error')
    return NextResponse.json({ error: 'No pudimos abrir Mercado Pago. Probá de nuevo en un momento.' }, { status: 502 })
  }
}
