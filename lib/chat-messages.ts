import type { UIMessage } from 'ai'

const MAX_TEXT_PER_MESSAGE = 8_000
const MAX_TOTAL_USER_TEXT = 80_000

export function parseChatMessages(raw: unknown): { ok: true; messages: UIMessage[] } | { ok: false } {
  if (!Array.isArray(raw)) return { ok: false }
  const messages: UIMessage[] = []
  for (const m of raw) {
    if (!m || typeof m !== 'object') return { ok: false }
    const record = m as Record<string, unknown>
    const role = record.role
    if (role !== 'user' && role !== 'assistant') return { ok: false }

    let parts = record.parts
    if (!Array.isArray(parts) && typeof record.content === 'string') {
      parts = [{ type: 'text', text: record.content }]
    }
    if (!Array.isArray(parts)) return { ok: false }

    const textParts = parts
      .filter(
        (p): p is { type: 'text'; text: string } =>
          !!p &&
          typeof p === 'object' &&
          (p as { type?: string }).type === 'text' &&
          typeof (p as { text?: unknown }).text === 'string' &&
          (p as { text: string }).text.length > 0,
      )
      .map(p => ({ type: 'text' as const, text: p.text.slice(0, MAX_TEXT_PER_MESSAGE) }))

    if (!textParts.length) return { ok: false }
    const id = typeof record.id === 'string' ? record.id : String(messages.length)
    messages.push({ id, role, parts: textParts } as UIMessage)
  }
  let userTextLen = 0
  for (const m of messages) {
    if (m.role !== 'user') continue
    for (const p of m.parts) {
      if (p.type === 'text') userTextLen += p.text.length
    }
  }
  if (userTextLen > MAX_TOTAL_USER_TEXT) return { ok: false }
  return { ok: true, messages }
}

export function textOfMessage(message: UIMessage): string {
  return message.parts
    .map(p => (p.type === 'text' ? p.text : ''))
    .join('')
    .trim()
}

/** Primer mensaje del usuario en el hilo (sin contar el turno actual como follow-up). */
export function isFollowUpTurn(messages: UIMessage[]): boolean {
  const userCount = messages.filter(m => m.role === 'user').length
  return userCount > 1
}