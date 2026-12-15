import { NextResponse } from 'next/server'
import { randomBytes } from 'node:crypto'
import { isAllowedPublicChatRequest, logChatGuardRejection, requestOrigin } from '@/lib/api-guard'
import { BROWSER_SESSION_COOKIE, readBrowserSessionId } from '@/lib/browser-session'
import { issueChatBootstrapToken } from '@/lib/chat-bootstrap'
import { checkBootstrapRateLimit, rateLimitKeyFromRequest } from '@/lib/chat-rate-limit'
import { bootstrapSigningReady } from '@/lib/signing'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const ipKey = rateLimitKeyFromRequest(request)
  const rate = checkBootstrapRateLimit(ipKey)
  if (!rate.allowed) {
    return NextResponse.json({ error: 'Demasiadas solicitudes' }, { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } })
  }
  if (!isAllowedPublicChatRequest(request, 'GET /api/chat/bootstrap')) {
    logChatGuardRejection(request, 'GET /api/chat/bootstrap', 'blocked before handler')
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 403 })
  }
  if (!bootstrapSigningReady()) {
    return NextResponse.json({ error: 'Servicio no disponible' }, { status: 503 })
  }
  let browserSessionId = readBrowserSessionId(request)
  const newSession = !browserSessionId
  if (!browserSessionId) browserSessionId = randomBytes(24).toString('base64url')
  const origin = requestOrigin(request)
  const { token, expiresInSec } = issueChatBootstrapToken(origin, browserSessionId)
  const res = NextResponse.json({ token, expiresInSec })
  if (newSession) {
    res.cookies.set(BROWSER_SESSION_COOKIE, browserSessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    })
  }
  return res
}