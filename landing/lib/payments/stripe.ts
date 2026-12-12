import type { PaymentsProvider } from '@/lib/payments'
import { ACCESS_PRICE } from '@/lib/pricing'
import { verifyPaidSession } from '@/lib/access'
import { getStripe } from '@/lib/stripe'

/** Solo se usa con PAYMENTS_PROVIDER=stripe. Necesita STRIPE_SECRET_KEY. */
export const stripeProvider: PaymentsProvider = {
  name: 'stripe',
  requiresPayment: true,
  hasAccess: verifyPaidSession,
  async createCheckout(origin: string) {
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
    return session.url ?? null
  },
}
