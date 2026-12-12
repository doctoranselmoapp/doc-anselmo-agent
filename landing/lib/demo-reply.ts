import type { UIMessage } from 'ai'

export const SIMULATED_LABEL = '[Respuesta simulada: modo demo sin NEBIUS_API_KEY]'

function lastUserText(messages: UIMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i]
    if (message.role !== 'user') continue
    return message.parts.map(part => (part.type === 'text' ? part.text : '')).join(' ')
  }
  return ''
}

/**
 * Respuesta de demostración, fija y sin modelo, para poder probar el chat
 * cuando no hay NEBIUS_API_KEY. Siempre va rotulada como simulada.
 */
export function buildSimulatedReply(messages: UIMessage[]): string {
  const text = lastUserText(messages)
  const numbers = (text.match(/\d{1,2}/g) ?? []).map(Number)
  const isWoman = /mujer|femenin/i.test(text)
  const isMan = /var[oó]n|hombre|masculin/i.test(text)

  const lines = [SIMULATED_LABEL, '']

  if (numbers.length >= 2 && (isWoman || isMan)) {
    const [age, contributions] = numbers
    const requiredAge = isWoman ? 60 : 65
    const missingAge = Math.max(0, requiredAge - age)
    const missingContributions = Math.max(0, 30 - contributions)
    lines.push(
      missingAge === 0 && missingContributions === 0
        ? 'Con esos datos (simulados), cumplirías la edad y los 30 años de aportes.'
        : `Con esos datos (simulados), todavía te faltaría${missingAge ? ` ${missingAge} año(s) de edad` : ''}${
            missingAge && missingContributions ? ' y' : ''
          }${missingContributions ? ` ${missingContributions} año(s) de aportes` : ''}.`,
    )
  } else {
    lines.push('Para orientarte necesito saber si sos mujer o varón, tu edad y cuántos años de aportes tenés.')
  }

  lines.push(
    '',
    'Esta respuesta es de prueba y no usa ningún modelo. Cuando se cargue NEBIUS_API_KEY, Anselmo responde con el modelo de Nebius.',
    'No es asesoramiento legal ni previsional. Verificá siempre con ANSES.',
  )
  return lines.join('\n')
}
