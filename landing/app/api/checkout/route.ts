import { NextResponse, type NextRequest } from 'next/server'
import { getPaymentsProvider } from '@/lib/payments'

export async function POST(request: NextRequest) {
  const provider = getPaymentsProvider()
  const origin = new URL(request.url).origin

  if (!provider.requiresPayment) {
    // Pagos desactivados (PAYMENTS_PROVIDER=none): el chat es libre.
    return NextResponse.redirect(`${origin}/#chat`, 303)
  }

  const url = await provider.createCheckout(origin)
  if (!url) {
    return NextResponse.json({ error: 'No se pudo iniciar el pago' }, { status: 502 })
  }
  return NextResponse.redirect(url, 303)
}
