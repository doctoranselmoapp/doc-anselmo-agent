import type { PaymentsProvider } from '@/lib/payments'
import { getAccessPrice } from '@/lib/pricing'
import { verifyPaidSession } from '@/lib/access'
import { getStripe } from '@/lib/stripe'

/** Solo se usa con PAYMENTS_PROVIDER=stripe. Necesita STRIPE_SECRET_KEY, ACCESS_PRICE_CENTS y ACCESS_PRICE_CURRENCY. */
export const stripeProvider: PaymentsProvider = {
  name: 'stripe',
  requiresPayment: true,
  hasAccess: verifyPaidSession,
  async createCheckout(origin: string) {
    const price = getAccessPrice()
    if (!price) return null
    const session = await getStripe().checkout.sessions.create({
      mode: 'payment',
      ui_mode: 'hosted_page',
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: price.currency,
            unit_amount: price.amountCents,
            product_data: { name: price.name },
          },
        },
      ],
      success_url: `${origin}/contratar/perfil?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/contratar`,
    })
    return session.url ?? null
  },
}
