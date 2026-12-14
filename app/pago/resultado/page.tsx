import { ResultadoPago } from '@/components/resultado-pago'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Tu pago | Dr Anselmo' }

type Params = Record<string, string | string[] | undefined>
const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''

export default async function ResultadoPage({ searchParams }: { searchParams: Promise<Params> }) {
  const q = await searchParams
  const paymentId = uno(q.payment_id) || uno(q.collection_id)
  return (
    <div className="narrow">
      <ResultadoPago estado={uno(q.estado)} paymentId={/^\d{1,20}$/.test(paymentId) ? paymentId : ''} />
    </div>
  )
}
