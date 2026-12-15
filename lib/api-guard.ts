/** Origen público del deploy; no depender de Host tras el proxy. */
export const PRODUCTION_APP_ORIGIN = 'https://dr-anselmo.apps.grok.bot'

function allowedOriginPrefixes(): string[] {
  const prefixes: string[] = [PRODUCTION_APP_ORIGIN]
  if (process.env.NODE_ENV !== 'production') {
    prefixes.push('http://localhost:', 'http://127.0.0.1:', 'https://localhost:', 'https://127.0.0.1:')
  }
  for (const raw of [process.env.CURSOR_APP_URL, process.env.ANSELMO_PUBLIC_URL]) {
    const configured = raw?.trim()
    if (!configured) continue
    try {
      const origin = new URL(configured).origin
      if (!prefixes.includes(origin)) prefixes.push(origin)
    } catch {
      /* ignore */
    }
  }
  return prefixes
}

function startsWithAllowedOrigin(value: string | null): boolean {
  if (!value) return false
  try {
    const origin = new URL(value).origin
    return allowedOriginPrefixes().some(prefix =>
      prefix.endsWith(':') ? origin.startsWith(prefix) : origin === prefix)
  } catch { return false }
}

export function logChatGuardRejection(request: Request, context: string, reason: string): void {
  console.error('[anselmo-api-guard]', context, reason, {
    origin: request.headers.get('origin'),
    hasReferer: request.headers.has('referer'),
    host: request.headers.get('host'),
    xForwardedHost: request.headers.get('x-forwarded-host'),
    xForwardedProto: request.headers.get('x-forwarded-proto'),
    secFetchSite: request.headers.get('sec-fetch-site'),
    secFetchMode: request.headers.get('sec-fetch-mode'),

  })
}

function originOrRefererAllowed(request: Request): boolean {
  const origin = request.headers.get('origin')
  const referer = request.headers.get('referer')
  if (startsWithAllowedOrigin(origin)) return true
  if (startsWithAllowedOrigin(referer)) return true
  return false
}

/**
 * Lecturas del sitio (GET session/bootstrap). Acepta Origin o Referer permitidos.
 * No usa Sec-Fetch-Site ni Host / X-Forwarded-Host.
 */
export function isAllowedPublicChatRequest(request: Request, context = 'chat-api'): boolean {
  if (process.env.NODE_ENV !== 'production' && process.env.ANSELMO_SKIP_ORIGIN_CHECK === '1') return true
  if (originOrRefererAllowed(request)) return true
  logChatGuardRejection(request, context, 'rejected: no matching origin or referer')
  return false
}

/** Sec-Fetch-Site del navegador; no reemplaza la cuota por IP pero bloquea muchos clientes script. */
function secFetchSiteAllowed(request: Request): boolean {
  if (process.env.NODE_ENV !== 'production') return true
  const site = request.headers.get('sec-fetch-site')?.trim().toLowerCase()
  if (!site) return true
  return site === 'same-origin'
}

/**
 * Escrituras desde el navegador (POST). Exige Origin o Referer permitidos y, si el navegador envía
 * Sec-Fetch-Site, que sea same-origin. Los límites de abuso del chat no deben depender solo de esto.
 */
export function isAllowedStateChangingRequest(request: Request, context = 'state-changing'): boolean {
  if (process.env.NODE_ENV !== 'production' && process.env.ANSELMO_SKIP_ORIGIN_CHECK === '1') return true
  if (!secFetchSiteAllowed(request)) {
    logChatGuardRejection(request, context, 'rejected: sec-fetch-site not same-origin')
    return false
  }
  if (originOrRefererAllowed(request)) return true
  logChatGuardRejection(request, context, 'rejected: state-changing without matching origin or referer')
  return false
}

/** @deprecated alias */
export function isTrustedChatApiRequest(request: Request): boolean {
  return isAllowedPublicChatRequest(request, 'trusted-chat')
}

/** @deprecated alias */
export function isSameOriginBrowserPost(request: Request): boolean {
  return isAllowedPublicChatRequest(request, 'same-origin-post')
}

export function requestOrigin(request: Request): string {
  const origin = request.headers.get('origin')
  if (origin && startsWithAllowedOrigin(origin)) {
    try {
      return new URL(origin).origin
    } catch {
      /* fall through */
    }
  }
  const referer = request.headers.get('referer')
  if (referer && startsWithAllowedOrigin(referer)) {
    try {
      return new URL(referer).origin
    } catch {
      /* fall through */
    }
  }
  return PRODUCTION_APP_ORIGIN
}

export function requestHostname(request: Request): string {
  try {
    return new URL(requestOrigin(request)).hostname.toLowerCase()
  } catch {
    return 'dr-anselmo.apps.grok.bot'
  }
}

export function publicSiteOrigin(request: Request): string {
  return requestOrigin(request)
}