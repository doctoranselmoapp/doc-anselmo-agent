import { NextResponse } from 'next/server'
import { PASE_DIAS, PRECIO_INFORME_ARS, pagosHabilitados } from '@/lib/pagos/config'
import { leerPaseDeRequest } from '@/lib/pagos/pase'

export const dynamic = 'force-dynamic'

export function GET(request: Request) {
  const pase = leerPaseDeRequest(request)
  return NextResponse.json(
    {
      habilitado: pagosHabilitados(),
      precio: PRECIO_INFORME_ARS,
      moneda: 'ARS',
      dias: PASE_DIAS,
      pase: pase ? { vence: new Date(pase.exp * 1000).toISOString() } : null,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
