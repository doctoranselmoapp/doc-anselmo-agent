import { cookies } from 'next/headers'
import { InformeCompleto } from '@/components/informe-completo'
import { PlanCompleto } from '@/components/plan-completo'
import { PASE_COOKIE, validarPase } from '@/lib/pagos/pase'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Informe completo | Dr Anselmo' }

export default async function InformePage() {
  const pase = validarPase((await cookies()).get(PASE_COOKIE)?.value)
  return (
    <div className="narrow stack">
      {pase ? <InformeCompleto vence={new Date(pase.exp * 1000).toISOString()} /> : <PlanCompleto />}
    </div>
  )
}
