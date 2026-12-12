import { NextResponse, type NextRequest } from 'next/server'
import { isSameOriginBrowserPost } from '@/lib/api-guard'

export async function POST(request: NextRequest) {
  if (!isSameOriginBrowserPost(request)) {
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 403 })
  }
  const origin = new URL(request.url).origin
  return NextResponse.redirect(`${origin}/contratar/perfil`, 303)
}