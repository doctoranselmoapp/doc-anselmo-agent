let cache: { token: string; hasta: number } | undefined
let pendiente: Promise<string> | undefined
export function invalidarToken() {
  cache = undefined
}
export function aviso(status: number) {
  return status === 403
    ? 'No se pudo validar la sesión. Reintentá para renovarla.'
    : status === 429
      ? 'Se alcanzó el límite de consultas. Esperá unos minutos antes de reintentar.'
      : status === 503
        ? 'El chat no está disponible ahora. Probá de nuevo en unos minutos.'
        : 'Se interrumpió la conexión. Revisá tu red y reintentá.'
}
export async function tokenChat() {
  if (cache && cache.hasta > Date.now()) return cache.token
  if (!pendiente)
    pendiente = (async () => {
      const inicio = Date.now()
      for (const paso of ['session', 'bootstrap']) {
        const r = await fetch('/api/chat/' + paso, { credentials: 'same-origin', cache: 'no-store' })
        if (!r.ok) throw new Error(aviso(r.status))
        if (paso === 'bootstrap') {
          const d = await r.json()
          if (typeof d.token !== 'string' || !d.token || !(d.expiresInSec > 0)) break
          cache = { token: d.token, hasta: inicio + Math.max(0, d.expiresInSec - 30) * 1000 }
          return d.token as string
        }
      }
      throw new Error(aviso(503))
    })().finally(() => {
      pendiente = undefined
    })
  return pendiente
}
