import { randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { isAllowedPublicChatRequest, logChatGuardRejection } from '@/lib/api-guard'
import { BROWSER_SESSION_COOKIE, readBrowserSessionId } from '@/lib/browser-session'
import { checkBootstrapRateLimit, rateLimitKeyFromRequest } from '@/lib/chat-rate-limit'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const ipKey = rateLimitKeyFromRequest(request)
  const rate = checkBootstrapRateLimit('session:' + ipKey)
  if (!rate.allowed) {
    return NextResponse.json({ error: 'Demasiadas solicitudes' }, { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } })
  }
  if (!isAllowedPublicChatRequest(request, 'GET /api/chat/session')) {
    logChatGuardRejection(request, 'GET /api/chat/session', 'blocked before handler')
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 403 })
  }

  let sid = readBrowserSessionId(request)
  const created = !sid
  if (!sid) sid = randomBytes(24).toString('base64url')

  const res = NextResponse.json({ ok: true, created })
  if (created) {
    res.cookies.set(BROWSER_SESSION_COOKIE, sid, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    })
  }
  return res
}