import { NextResponse, type NextRequest } from 'next/server'
import { getPaymentsProvider } from '@/lib/payments'

export async function POST(request: NextRequest) {
  const provider = getPaymentsProvider()
  const origin = new URL(request.url).origin

  if (!provider.requiresPayment) {
    // PAYMENTS_PROVIDER=none (beta gratuita): directo al formulario de datos.
    return NextResponse.redirect(`${origin}/contratar/perfil`, 303)
  }

  const url = await provider.createCheckout(origin)
  if (!url) {
    return NextResponse.json({ error: 'No se pudo iniciar el pago' }, { status: 502 })
  }
  return NextResponse.redirect(url, 303)
}
