import { Consulta } from '@/components/consulta-chat'
import { describeLlmStatus, resolveLlmStatus } from '@/lib/llm/provider'
export const dynamic = 'force-dynamic'
export const metadata = { title: 'Mapa y consulta | Dr Anselmo' }
export default function ConsultaPage() {
  return <Consulta modelo={describeLlmStatus(resolveLlmStatus())} />
}
