import { getAccessPrice } from '@/lib/pricing'
import { getStripe } from '@/lib/stripe'

export async function verifyPaidSession(sessionId: unknown): Promise<boolean> {
  if (typeof sessionId !== 'string' || !sessionId.startsWith('cs_')) return false
  const price = getAccessPrice()
  if (!price) return false

  try {
    const session = await getStripe().checkout.sessions.retrieve(sessionId)
    return (
      session.mode === 'payment' &&
      session.status === 'complete' &&
      session.payment_status === 'paid' &&
      session.amount_total === price.amountCents &&
      session.currency === price.currency
    )
  } catch {
    return false
  }
}
