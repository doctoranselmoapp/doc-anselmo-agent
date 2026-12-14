'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Lock } from 'lucide-react'
import { PASE_DIAS, PASE_LLM_POR_DIA, formatoPrecio } from '@/lib/pagos/config'

type Estado = { habilitado: boolean; precio: number; pase: { vence: string } | null }


export function PlanCompleto({ compacto = false }: { compacto?: boolean }) {
  const [estado, setEstado] = useState<Estado | null>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    fetch('/api/pagos/estado', { cache: 'no-store' })
      .then((r) => r.json())
      .then(setEstado)
      .catch(() => setEstado({ habilitado: false, precio: 0, pase: null }))
  }, [])
  async function pagar() {
    setCargando(true)
    setError('')
    try {
      const r = await fetch('/api/pagos/checkout', { method: 'POST' })
      const data = (await r.json()) as { url?: string; error?: string }
      if (r.ok && data.url) {
        window.location.href = data.url
        return
      }
      setError(data.error ?? 'No pudimos abrir Mercado Pago.')
    } catch {
      setError('No pudimos abrir Mercado Pago. Revisá tu conexión.')
    }
    setCargando(false)
  }
  if (estado?.pase) return <div className="stack">
    <p>Tu asesoría está activa hasta el {new Date(estado.pase.vence).toLocaleString('es-AR')}.</p>
    {!compacto && <Link href="/consulta" className="btn">Abrir chat</Link>}
  </div>
  if(compacto) return <Link href="/contratar">Contratar {PASE_DIAS} días de asesoría · {formatoPrecio()}</Link>
  return <div className="stack">
    <strong>{formatoPrecio()} · Pago único por {PASE_DIAS} días</strong>
    <p>Hasta {PASE_LLM_POR_DIA} consultas por día desde la aprobación del pago.</p>
    {!estado ? 'Cargando…' : estado.habilitado ?
      <button className="btn" onClick={pagar} disabled={cargando}><Lock/>{cargando?'Abriendo Mercado Pago…':'Pagar con Mercado Pago'}</button> :
      <p>Los pagos no están disponibles en este momento.</p>}
    {error && <p role="alert">{error}</p>}
    <Link href="/consulta">Probar el chat gratis</Link>
  </div>
}
