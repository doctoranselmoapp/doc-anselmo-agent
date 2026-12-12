/** Solo http(s) para enlaces generados por Markdown en el cliente. */
export function safeHttpHref(href: string | undefined): string | undefined {
  if (!href || typeof href !== 'string') return undefined
  const trimmed = href.trim()
  if (!trimmed) return undefined
  try {
    const base = 'https://invalid.example'
    const url = trimmed.startsWith('//') ? new URL('https:' + trimmed) : new URL(trimmed, base)
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.href
  } catch {
    /* rechazado */
  }
  return undefined
}