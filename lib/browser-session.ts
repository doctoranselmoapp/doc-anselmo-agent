export const BROWSER_SESSION_COOKIE = 'anselmo_bs'

const COOKIE_RE = /(?:^|;\s*)anselmo_bs=([^;]+)/

export function readBrowserSessionId(request: Request): string | null {
  const raw = request.headers.get('cookie')
  if (!raw) return null
  const m = raw.match(COOKIE_RE)
  let value = ''
  try { value = m?.[1] ? decodeURIComponent(m[1]).trim() : '' } catch { return null }
  if (!value || value.length > 96) return null
  if (!/^[\w-]+$/.test(value)) return null
  return value
}