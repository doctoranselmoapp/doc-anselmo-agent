import type { UIMessage } from 'ai'

export const SIMULATED_LABEL = '[Modo demo — datos de ejemplo contrastados con ANSES (sin NEBIUS_API_KEY)]'

const COMPLEX_CASE_RE =
  /\b(docente|docentes|insalubre|insalubres|diferencial|r[eé]gimen\s+especial|invalidez|discapacidad|juicio|reajuste|pensi[oó]n\s+por\s+fallecimiento|viudez|servicio\s+dom[eé]stico|fuerzas\s+armadas|polic[ií]a)\b/i

const SENSITIVE_DATA_RE =
  /\b(?:20|23|24|27|30|33|34)[-\s]?\d{8}[-\s]?\d\b|\b(clave\s+de\s+la\s+seguridad\s+social|clave\s+fiscal|mi\s+cuil\s+es|foto\s+del?\s+dni)\b/i

export type EvaluatedLandingCase = {
  age: number
  gender: 'mujer' | 'hombre'
  contributions: number
  requiredAge: number
  missingAge: number
  excessAge: number
  compensatedYears: number
  missingContributions: number
  eligible: boolean
  eligibleViaExcessAge: boolean
  alternates: string[]
}

function lastUserText(messages: UIMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i]
    if (message.role !== 'user') continue
    return message.parts.map(part => (part.type === 'text' ? part.text : '')).join(' ')
  }
  return ''
}

function parseFirstNumber(patterns: RegExp[], text: string): number | null {
  for (const pat of patterns) {
    const match = text.match(pat)
    if (match?.[1]) {
      const value = Number(match[1].replace(',', '.'))
      if (Number.isFinite(value)) return value
    }
  }
  return null
}

/**
 * Evalúa un caso del régimen general aplicando las mismas reglas verificadas
 * que `fetch-agent/jubilacion_specialist.py` (Ley 24.241 art. 19 + compensación 2x1).
 */
export function evaluateLandingCase(
  age: number,
  gender: 'mujer' | 'hombre',
  contributions: number,
): EvaluatedLandingCase {
  const requiredAge = gender === 'mujer' ? 60 : 65
  const missingAge = Math.max(0, requiredAge - age)
  const excessAge = Math.max(0, age - requiredAge)
  const compensatedYears = Math.floor((excessAge / 2) * 100) / 100
  const missingContributions = Math.max(0, Math.round((30 - contributions - compensatedYears) * 100) / 100)
  const eligible = missingAge === 0 && missingContributions === 0
  const eligibleViaExcessAge = eligible && contributions < 30

  const alternates: string[] = []
  if (!eligible && missingContributions > 0) {
    alternates.push(
      `Seguir aportando hasta completar los 30 años (te faltarían ~${missingContributions} año(s) efectivos).`,
    )
    if (gender === 'mujer' && age >= 60) {
      alternates.push(
        'Reconocimiento por Tareas de Cuidado (Decreto 475/2021): suma 1 año por hijo/a nacido vivo, 2 por adopción, +1 por discapacidad y +2 si cobraste AUH ≥ 12 meses.',
      )
    }
    if ((gender === 'mujer' && age >= 50 && age <= 59) || (gender === 'hombre' && age >= 55 && age <= 64)) {
      alternates.push(
        'Plan de Pago para Trabajadores en Actividad — UCAP (Ley 27.705 Cap. III, vigente): permite cancelar meses sin aportes anteriores al 31/03/2012 mediante VEP.',
      )
    }
    if (age >= 65) {
      alternates.push(
        'PUAM (Ley 27.260 art. 13): desde los 65 años si no cobrás otra jubilación o pensión. Equivale al 80% del haber mínimo ($363.037,36 en dic 2026, Res. ANSES 327/2026) + PAMI.',
      )
    }
  }

  return {
    age,
    gender,
    contributions,
    requiredAge,
    missingAge,
    excessAge,
    compensatedYears,
    missingContributions,
    eligible,
    eligibleViaExcessAge,
    alternates,
  }
}

export function extractCaseFromText(text: string): { age: number; gender: 'mujer' | 'hombre'; contributions: number } | null {
  const isWoman = /\b(mujer|femenin[ao]?)\b/i.test(text)
  const isMan = /\b(var[oó]n|hombre|masculin[ao]?)\b/i.test(text)
  if (!isWoman && !isMan) return null
  const gender: 'mujer' | 'hombre' = isWoman ? 'mujer' : 'hombre'

  const age = parseFirstNumber(
    [/tengo\s+(\d{1,3})\s*a[nñ]os/i, /(\d{1,3})\s*a[nñ]os(?:\s+de\s+edad)?/i, /edad[:\s]+(\d{1,3})/i],
    text,
  )
  const contributions = parseFirstNumber(
    [
      /(\d{1,2}(?:[.,]\d+)?)\s*a[nñ]os?\s+de\s+aportes/i,
      /(\d{1,2}(?:[.,]\d+)?)\s+aportes\b/i,
      /aportes?[:\s]+(\d{1,2}(?:[.,]\d+)?)/i,
    ],
    text,
  )

  if (age === null || contributions === null) return null
  if (age < 18 || age > 110 || contributions < 0 || contributions > 60) return null
  return { age, gender, contributions }
}

/**
 * Respuesta determinista de demostración alineada a las fuentes oficiales ANSES
 * (usada cuando no hay NEBIUS_API_KEY). Siempre va rotulada como modo demo.
 */
export function buildSimulatedReply(messages: UIMessage[]): string {
  const text = lastUserText(messages)
  const lines = [SIMULATED_LABEL, '']

  if (SENSITIVE_DATA_RE.test(text)) {
    lines.push(
      'Aviso de privacidad: por tu seguridad no compartas tu CUIL completo, tu Clave de la Seguridad Social ni fotos de tu DNI. Con edad, sexo registrado y años aproximados de aportes alcanza.',
      '',
    )
  }

  if (COMPLEX_CASE_RE.test(text)) {
    lines.push(
      'Tu consulta menciona un caso especial o complejo (régimen docente/insalubre, invalidez, pensión o juicio). Ese encuadre requiere evaluación oficial: consultá directamente en ANSES (línea gratuita 130 o anses.gob.ar) o con un abogado previsional.',
      '',
    )
  }

  const parsed = extractCaseFromText(text)
  if (parsed) {
    const result = evaluateLandingCase(parsed.age, parsed.gender, parsed.contributions)

    if (result.eligible) {
      lines.push(
        result.eligibleViaExcessAge
          ? `Con ${result.age} años (${result.gender}) y ${result.contributions} años de aportes, podrías iniciar tu jubilación ordinaria aplicando la compensación 2×1 por exceso de edad (Ley 24.241 art. 19: ${result.excessAge} año(s) de más suman ~${result.compensatedYears} año(s) de aportes). Confirmá el cómputo exacto de meses en ANSES.`
          : `Con ${result.age} años (${result.gender}) y ${result.contributions} años de aportes, cumplís los requisitos del régimen general (Ley 24.241 art. 19: ${result.requiredAge} años y 30 de aportes).`,
      )
    } else {
      const gaps: string[] = []
      if (result.missingAge > 0) gaps.push(`${result.missingAge} año(s) de edad`)
      if (result.missingContributions > 0) gaps.push(`${result.missingContributions} año(s) efectivos de aportes`)
      lines.push(
        `Con ${result.age} años (${result.gender}) y ${result.contributions} años de aportes, todavía no llegás al régimen general (Ley 24.241 art. 19). Te faltaría: ${gaps.join(' y ')}.`,
      )
      if (result.compensatedYears > 0) {
        lines.push(
          `Nota: por compensación de exceso de edad (2×1, art. 19), tus ${result.excessAge} año(s) por encima de ${result.requiredAge} ya descuentan ~${result.compensatedYears} año(s) de aportes.`,
        )
      }
      if (result.alternates.length > 0) {
        lines.push('', 'Alternativas vigentes a evaluar:')
        for (const alt of result.alternates) {
          lines.push(`- ${alt}`)
        }
      }
      if (result.age >= result.requiredAge && result.missingContributions > 0) {
        lines.push(
          '',
          'Aclaración sobre moratorias: la Unidad de Pago de Deuda Previsional de la Ley 27.705 (Cap. II, para quienes ya tienen edad jubilatoria) venció el 23/03/2025 sin prórroga.',
        )
      }
    }

    lines.push(
      '',
      'Montos de referencia vigentes (diciembre 2026, Res. ANSES 327/2026): haber mínimo $453.796,70 · PUAM (80%) $363.037,36 · PBU $207.591,27.',
    )
  } else {
    lines.push(
      'Para orientarte necesito 3 datos aproximados: si sos mujer o varón, tu edad y cuántos años de aportes tenés (ej.: «Tengo 63 años, soy mujer y tengo 27 años de aportes»).',
    )
  }

  lines.push(
    '',
    'Orientación inicial basada en fuentes oficiales (Ley 24.241, Ley 27.260, Ley 27.705, Res. ANSES 327/2026). No es asesoramiento legal ni reemplaza a ANSES: confirmá siempre en anses.gob.ar o llamando al 130.',
  )
  return lines.join('\n')
}
