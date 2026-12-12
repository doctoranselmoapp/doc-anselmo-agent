/**
 * Guardas de privacidad de Dr Anselmo para el chat web (Issue #11).
 *
 * Redacta números con formato de CUIL/CUIT antes de enviar historial a modelos
 * externos (Groq / Nebius) y detecta cuando la persona pegó claves o datos
 * sensibles para responder con un aviso claro en voseo rioplatense.
 */

export const SENSITIVE_INPUT_WARNING =
  'Por tu seguridad, no hace falta que compartas tu CUIL completo, ' +
  'Clave de la Seguridad Social ni fotos de tu DNI. ' +
  'Con tu edad, sexo registrado y años aproximados de aportes alcanza para orientarte.'

const CUIL_REGEX = /\b(?:20|23|24|27|30|33|34)[-\s]?\d{8}[-\s]?\d\b/g

const SENSITIVE_KEYWORDS_REGEX =
  /\b(clave\s+de\s+la\s+seguridad\s+social|clave\s+fiscal|mi\s+cuil\s+es|foto\s+del?\s+dni|contrase[nñ]a\s+de\s+anses)\b/i

/** Devuelve true si el texto parece incluir un CUIL/CUIT o clave sensible. */
export function containsSensitiveData(text: string): boolean {
  const raw = text || ''
  CUIL_REGEX.lastIndex = 0
  return CUIL_REGEX.test(raw) || SENSITIVE_KEYWORDS_REGEX.test(raw)
}

/** Enmascara números con formato de CUIL/CUIT antes de enviarlos al modelo. */
export function redactSensitiveData(text: string): string {
  return (text || '').replace(CUIL_REGEX, '[CUIL-OMITIDO]')
}

export type TextPartLike = { type: string; text?: string }
export type ChatMessageLike<P extends TextPartLike = TextPartLike> = {
  role: string
  parts: P[]
}

/**
 * Redacta CUILs en los mensajes del historial antes de pasarlos al LLM o al
 * motor de contexto, e indica si el último mensaje del usuario incluyó datos sensibles.
 */
export function sanitizeChatHistory<P extends TextPartLike, M extends ChatMessageLike<P>>(
  messages: M[],
): { messages: M[]; flaggedSensitive: boolean } {
  let flaggedSensitive = false
  let lastUserIdx = -1
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i].role === 'user') {
      lastUserIdx = i
      break
    }
  }

  const sanitized = messages.map((msg, idx) => {
    if (msg.role !== 'user') return msg
    const newParts = msg.parts.map(part => {
      if (part.type !== 'text' || typeof part.text !== 'string') return part
      if (idx === lastUserIdx && containsSensitiveData(part.text)) {
        flaggedSensitive = true
      }
      const clean = redactSensitiveData(part.text)
      return clean === part.text ? part : ({ ...part, text: clean } as P)
    })
    return { ...msg, parts: newParts }
  })

  return { messages: sanitized, flaggedSensitive }
}
