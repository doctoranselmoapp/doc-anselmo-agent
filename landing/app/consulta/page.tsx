import type { Metadata } from 'next'
import { ConsultaChat } from '@/components/consulta-chat'
import { SiteHeader } from '@/components/site-header'
import { describeLlmStatus, resolveLlmStatus } from '@/lib/llm/provider'
import { getPaymentsProvider } from '@/lib/payments'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Tu consulta con Anselmo | Dr Anselmo' }

export default function ConsultaPage() {
  const status = resolveLlmStatus()
  return (
    <>
      <SiteHeader cta={null} />
      <main id="contenido" className="px-3 py-6 md:px-5 md:py-10">
        <ConsultaChat
          simulated={status.mode === 'demo'}
          modelLabel={describeLlmStatus(status)}
          requiresPayment={getPaymentsProvider().requiresPayment}
        />
      </main>
    </>
  )
}
