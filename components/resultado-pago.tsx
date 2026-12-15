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
        setMsg('¡Listo! Tu acceso está activo hasta el ' + new Date(data.vence ?? '').toLocaleString('es-AR') + '.')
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
    <section className="stack">
      <h1>{listo ? 'Pago confirmado' : estado === 'error' ? 'El pago no se completó' : 'Recuperá tu acceso'}</h1>
      {estado === 'error' && !paymentId && <p>Revisá el estado en Mercado Pago antes de volver a pagar.</p>}
      {estado === 'pendiente' && !listo && (
        <p>Mercado Pago está procesando el pago. Cuando se apruebe, volvé a esta página con el número de operación.</p>
      )}
      <p role="status">{msg}</p>
      {listo ? <Link href="/consulta" className="btn">Seguir con Anselmo</Link> :
        <div className="stack">
          <p>¿Ya pagaste? Pasame solo el número de operación del comprobante de Mercado Pago. Lo verificamos directamente con Mercado Pago.</p>
          <textarea aria-label="Número de operación" rows={1} inputMode="numeric" maxLength={20} value={manual}
            onChange={e=>setManual(e.target.value.replace(/\D/g,''))}/>
          <button className="btn" disabled={trabajando || !manual} onClick={()=>void confirmar(manual)}>Verificar pago</button>
          <Link href="/consulta">Volver al chat</Link>
        </div>}
    </section>
  )
}
