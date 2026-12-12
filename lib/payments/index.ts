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
  hasAccess(sessionId: unknown, clientIp?: string): Promise<boolean>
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

/** Beta gratuita: el chat no exige pago (ignora PAYMENTS_PROVIDER). */
export function getPaymentsProvider(): PaymentsProvider {
  return noneProvider
}

export type ChatAccess = {
  allowed: boolean
  /** session_id verificado, o null si no hace falta pagar. */
  sessionId: string | null
  trialAccess: boolean
}

export async function resolveChatAccess(_sessionId: unknown, _clientIp?: string): Promise<ChatAccess> {
  return { allowed: true, sessionId: null, trialAccess: true }
}