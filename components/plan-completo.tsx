'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { FileText, Lock } from 'lucide-react'
import { PASE_DIAS, PASE_LLM_POR_DIA, formatoPrecio } from '@/lib/pagos/config'

type Estado = { habilitado: boolean; precio: number; pase: { vence: string } | null }

export const INCLUYE = [
  'Informe completo de tu caso para imprimir o guardar en PDF',
  'Cuántos aportes te faltan y qué opciones tenés para completarlos (moratoria, tareas de cuidado, reconocimiento entre cajas y más, según tu caso)',
  'Plan paso a paso: qué hacer esta semana, qué pedir y qué llevar al turno',
  'Chat ampliado con Anselmo: hasta ' + PASE_LLM_POR_DIA + ' respuestas por día durante ' + PASE_DIAS + ' días (el plan gratis tiene 6)',
]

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
  if (estado?.pase)
    return (
      <div className="next no-print">
        <strong>Tenés el informe completo</strong>
        <p>Acceso activo hasta el {new Date(estado.pase.vence).toLocaleDateString('es-AR')}.</p>
        <Link className="btn" href="/informe">
          <FileText />
          Ver mi informe completo
        </Link>
      </div>
    )
  return (
    <aside className="panel stack no-print" aria-labelledby="plan-completo">
      <h2 id="plan-completo">Informe completo · {formatoPrecio()}</h2>
      <p>El chequeo de 2 minutos sigue siendo gratis. Si querés ir a fondo con tu caso:</p>
      {!compacto && (
        <ul>
          {INCLUYE.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      )}
      {estado === null ? (
        <p role="status">Cargando…</p>
      ) : estado.habilitado ? (
        <div className="actions">
          <button className="btn" onClick={pagar} disabled={cargando}>
            <Lock />
            {cargando ? 'Abriendo Mercado Pago…' : 'Pagar ' + formatoPrecio() + ' con Mercado Pago'}
          </button>
          {compacto && (
            <Link className="btn outline" href="/informe">
              Qué incluye
            </Link>
          )}
        </div>
      ) : (
        <p className="notice">Los pagos se habilitan muy pronto. Mientras tanto, todo lo gratis sigue disponible.</p>
      )}
      <p role="status">{error}</p>
      <p className="muted">
        Pago único, sin suscripción. Se paga en Mercado Pago (tarjeta, dinero en cuenta u otros medios que te ofrezca).
        Es orientación general: no reemplaza a ANSES, a tu caja ni a un profesional. ¿Ya pagaste en otro dispositivo?{' '}
        <Link href="/pago/resultado">Recuperá tu acceso</Link>.
      </p>
      {!compacto && (
        <p className="muted">
          <strong>Gestores y estudios previsionales:</strong> estamos armando un plan para varios clientes. Próximamente.
        </p>
      )}
    </aside>
  )
}
