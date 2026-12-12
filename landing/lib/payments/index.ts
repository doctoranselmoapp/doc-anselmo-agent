import { stripeProvider } from '@/lib/payments/stripe'

/**
 * Interfaz mínima de un proveedor de pagos. Para sumar otro (por ejemplo
 * Mercado Pago) alcanza con implementar esta interfaz y registrarlo en
 * getPaymentsProvider().
 */
export interface PaymentsProvider {
  readonly name: string
  /** true si hay que pagar para usar el chat. */
  readonly requiresPayment: boolean
  /** true si la sesión de pago recibida (query ?session_id= o body) está paga. */
  hasAccess(sessionId: unknown): Promise<boolean>
  /** Crea el checkout y devuelve la URL a la que redirigir, o null si no se pudo. */
  createCheckout(origin: string): Promise<string | null>
}

const noneProvider: PaymentsProvider = {
  name: 'none',
  requiresPayment: false,
  async hasAccess() {
    return true
  },
  async createCheckout() {
    return null
  },
}

/**
 * PAYMENTS_PROVIDER=none (default) | stripe. Cualquier otro valor se trata
 * como "none" para no bloquear el chat por un typo.
 */
export function getPaymentsProvider(): PaymentsProvider {
  const provider = process.env.PAYMENTS_PROVIDER?.trim().toLowerCase()
  if (provider === 'stripe') return stripeProvider
  return noneProvider
}

export type ChatAccess = {
  allowed: boolean
  /** session_id verificado, o null si no hace falta pagar. */
  sessionId: string | null
  trialAccess: boolean
}

export async function resolveChatAccess(sessionId: unknown): Promise<ChatAccess> {
  const provider = getPaymentsProvider()
  if (!provider.requiresPayment) return { allowed: true, sessionId: null, trialAccess: true }
  const paid = await provider.hasAccess(sessionId)
  return { allowed: paid, sessionId: paid ? (sessionId as string) : null, trialAccess: false }
}
