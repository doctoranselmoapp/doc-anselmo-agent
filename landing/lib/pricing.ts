export const ACCESS_PRICE = {
  name: 'Acceso a Anselmo: gestión de jubilación',
  amountCents: 1900,
  currency: 'usd',
} as const

const priceFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: ACCESS_PRICE.currency.toUpperCase(),
})

export function formatAccessPrice(): string {
  return priceFormatter.format(ACCESS_PRICE.amountCents / 100)
}
