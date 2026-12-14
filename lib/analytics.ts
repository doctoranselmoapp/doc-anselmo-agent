/**
 * Analítica mínima y respetuosa de la privacidad.
 * - Sin cookies, sin IP, sin user agent, sin identificadores de persona ni datos del caso.
 * - Solo: nombre del evento, la guía (si hay) y la fuente de campaña (utm_*) que ya venía en el link.
 * - Servicio propio: el servidor escribe una línea en sus logs (stdout). Sin terceros, sin costo, sin tarjeta.
 */
export const EVENTOS = [
  'guia_vista',
  'cta_formulario',
  'cta_chat',
  'resultado_visto',
  'compartir_whatsapp',
] as const
export type Evento = (typeof EVENTOS)[number]

export type EventoPayload = {
  evento: Evento
  guia?: string
  utm_source?: string
  utm_medium?: string
  utm_campaign?: string
}

const TOKEN = /^[a-z0-9][a-z0-9_-]{0,39}$/i
const token = (v: unknown): string | undefined => (typeof v === 'string' && TOKEN.test(v) ? v.toLowerCase() : undefined)

/** Valida y limpia el cuerpo recibido; devuelve null si no es un evento conocido. */
export function normalizarEvento(raw: unknown): EventoPayload | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const evento = EVENTOS.find((e) => e === o.evento)
  if (!evento) return null
  return {
    evento,
    guia: token(o.guia),
    utm_source: token(o.utm_source),
    utm_medium: token(o.utm_medium),
    utm_campaign: token(o.utm_campaign),
  }
}

const UTM_KEY = 'anselmo:utm'
type Utm = Pick<EventoPayload, 'utm_source' | 'utm_medium' | 'utm_campaign'>

/** Guarda en la pestaña (sessionStorage) la campaña del primer link con utm_*. */
function utmActual(): Utm {
  try {
    const q = new URLSearchParams(location.search)
    const nuevo: Utm = {
      utm_source: token(q.get('utm_source')),
      utm_medium: token(q.get('utm_medium')),
      utm_campaign: token(q.get('utm_campaign')),
    }
    if (nuevo.utm_source || nuevo.utm_medium || nuevo.utm_campaign) {
      sessionStorage.setItem(UTM_KEY, JSON.stringify(nuevo))
      return nuevo
    }
    const guardado = sessionStorage.getItem(UTM_KEY)
    return guardado ? (JSON.parse(guardado) as Utm) : {}
  } catch {
    return {}
  }
}

/** Solo en el navegador. Nunca lanza ni bloquea la interfaz. */
export function track(evento: Evento, guia?: string): void {
  try {
    const body = JSON.stringify({ evento, guia, ...utmActual() })
    if (navigator.sendBeacon?.('/api/evento', new Blob([body], { type: 'application/json' }))) return
    void fetch('/api/evento', { method: 'POST', body, headers: { 'content-type': 'application/json' }, keepalive: true }).catch(() => undefined)
  } catch {
    /* la analítica nunca debe romper la página */
  }
}
