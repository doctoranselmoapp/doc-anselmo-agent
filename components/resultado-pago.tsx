'use client'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'

type Resp = { ok?: boolean; error?: string; vence?: string; motivo?: string }

export function ResultadoPago({ estado, paymentId }: { estado: string; paymentId: string }) {
  const [msg, setMsg] = useState('')
  const [listo, setListo] = useState(false)
  const [trabajando, setTrabajando] = useState(false)
  const [manual, setManual] = useState('')
  const confirmar = useCallback(async (id: string) => {
    setTrabajando(true)
    setMsg('Confirmando tu pago con Mercado Pago…')
    try {
      const r = await fetch('/api/pagos/confirmar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentId: id }),
      })
      const data = (await r.json()) as Resp
      if (data.ok) {
        setListo(true)
        setMsg('¡Listo! Tu acceso está activo hasta el ' + new Date(data.vence ?? '').toLocaleDateString('es-AR') + '.')
      } else setMsg(data.error ?? 'No pudimos confirmar el pago.')
    } catch {
      setMsg('No pudimos confirmar el pago. Revisá tu conexión y probá de nuevo.')
    }
    setTrabajando(false)
  }, [])
  useEffect(() => {
    if (paymentId && estado !== 'error') void confirmar(paymentId)
  }, [paymentId, estado, confirmar])
  return (
    <section className="panel stack">
      <h1>{listo ? 'Pago confirmado' : estado === 'error' ? 'El pago no se completó' : 'Tu pago'}</h1>
      {estado === 'error' && !paymentId && <p>No se hizo ningún cobro. Podés intentarlo de nuevo cuando quieras.</p>}
      {estado === 'pendiente' && !listo && (
        <p>Mercado Pago está procesando el pago. Cuando se apruebe, volvé a esta página con el número de operación.</p>
      )}
      <p role="status">{msg}</p>
      {listo ? (
        <div className="actions">
          <Link className="btn" href="/informe">
            Ver mi informe completo
          </Link>
          <Link className="btn outline" href="/consulta#chat">
            Ir al chat ampliado
          </Link>
        </div>
      ) : (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            if (manual.trim()) void confirmar(manual.trim())
          }}
        >
          <label>
            ¿Ya pagaste? Ingresá el número de operación de Mercado Pago (está en el comprobante o en el mail de Mercado
            Pago)
            <input
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={20}
              value={manual}
              onChange={(e) => setManual(e.target.value.replace(/\D/g, ''))}
            />
          </label>
          <div className="actions">
            <button className="btn" disabled={trabajando || !manual}>
              Recuperar mi acceso
            </button>
            <Link className="btn outline" href="/informe">
              Volver
            </Link>
          </div>
        </form>
      )}
    </section>
  )
}
