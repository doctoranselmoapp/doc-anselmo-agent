import { NextResponse, type NextRequest } from 'next/server'
import { ACCESS_PRICE } from '@/lib/pricing'
import { getStripe } from '@/lib/stripe'

export async function POST(request: NextRequest) {
  const origin = new URL(request.url).origin

  const session = await getStripe().checkout.sessions.create({
    mode: 'payment',
    ui_mode: 'hosted_page',
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: ACCESS_PRICE.currency,
          unit_amount: ACCESS_PRICE.amountCents,
          product_data: { name: ACCESS_PRICE.name },
        },
      },
    ],
    success_url: `${origin}/?session_id={CHECKOUT_SESSION_ID}#chat`,
    cancel_url: `${origin}/#chat`,
  })

  if (!session.url) {
    return NextResponse.json({ error: 'No se pudo iniciar el pago' }, { status: 502 })
  }
  return NextResponse.redirect(session.url, 303)
}
