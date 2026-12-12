// Precio del acceso pago. No hay precio por defecto: solo se muestra y se cobra
// si se configuran ACCESS_PRICE_CENTS y ACCESS_PRICE_CURRENCY (con PAYMENTS_PROVIDER=stripe).

export type AccessPrice = { name: string; amountCents: number; currency: string }

export function getAccessPrice(env: Record<string, string | undefined> = process.env): AccessPrice | null {
  const cents = Number(env.ACCESS_PRICE_CENTS)
  const currency = (env.ACCESS_PRICE_CURRENCY ?? '').trim().toLowerCase()
  if (!Number.isInteger(cents) || cents <= 0 || !/^[a-z]{3}$/.test(currency)) return null
  return { name: 'Acceso a Anselmo: orientación previsional', amountCents: cents, currency }
}

export function formatAccessPrice(price: AccessPrice): string {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: price.currency.toUpperCase() }).format(price.amountCents / 100)
}
