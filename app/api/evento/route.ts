import { isAllowedStateChangingRequest } from '@/lib/api-guard'
import { normalizarEvento } from '@/lib/analytics'

export const dynamic = 'force-dynamic'
const MAX_BYTES = 1024

/** Recibe un evento anónimo y lo escribe en el log del servidor. No guarda la IP de quien consulta ni datos del caso. */
export async function POST(request: Request) {
  if (!isAllowedStateChangingRequest(request, 'evento')) return new Response(null, { status: 403 })
  const texto = await request.text()
  if (texto.length > MAX_BYTES) return new Response(null, { status: 413 })
  let json: unknown
  try {
    json = JSON.parse(texto)
  } catch {
    return new Response(null, { status: 400 })
  }
  const evento = normalizarEvento(json)
  if (!evento) return new Response(null, { status: 400 })
  console.info('[anselmo-evento]', JSON.stringify({ ...evento, at: new Date().toISOString() }))
  return new Response(null, { status: 204 })
}
