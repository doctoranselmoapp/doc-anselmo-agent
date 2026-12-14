import { NextResponse } from 'next/server'
import { isAllowedPublicChatRequest, requestOrigin } from '@/lib/api-guard'
import { rateLimitKeyFromRequest } from '@/lib/chat-rate-limit'
import { pagosHabilitados } from '@/lib/pagos/config'
import { crearPreferencia } from '@/lib/pagos/mercadopago'
import { permitirPago } from '@/lib/pagos/rate-limit'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  if (!isAllowedPublicChatRequest(request, 'POST /api/pagos/checkout'))
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 403 })
  if (!pagosHabilitados())
    return NextResponse.json({ error: 'Los pagos todavía no están habilitados.' }, { status: 503 })
  if (!permitirPago('checkout:' + rateLimitKeyFromRequest(request)))
    return NextResponse.json({ error: 'Demasiados intentos. Probá en unos minutos.' }, { status: 429 })
  try {
    const { url } = await crearPreferencia(requestOrigin(request))
    return NextResponse.json({ url }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (e) {
    console.error('[pagos] checkout', e instanceof Error ? e.message : 'error')
    return NextResponse.json({ error: 'No pudimos abrir Mercado Pago. Probá de nuevo en un momento.' }, { status: 502 })
  }
}
