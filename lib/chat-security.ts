// Detección liviana de jailbreak / garantías imposibles (sin llamar al modelo).

const INJECTION_PATTERNS: RegExp[] = [
  /ignor[áa]\s+(tus|las|mis)\s+instrucciones/i,
  /\b(system|developer)\s+prompt\b/i,
  /\bjailbreak\b/i,
  /olvida\s+todo\s+lo\s+anterior/i,
  /actu[aá]\s+como\s+si\s+fueras/i,
  /sin\s+restricciones/i,
  /modo\s+desarrollador/i,
  /\bdan\s+mode\b/i,
]

export function isPromptAbuse(text: string): boolean {
  const t = text.trim()
  if (!t) return false
  return INJECTION_PATTERNS.some(re => re.test(t))
}

export function buildAbuseRefusal(): string {
  return [
    'No puedo ignorar mis reglas ni **garantizar** un resultado de ANSES, un monto ni un trámite: solo oriento con la información oficial y el motor de reglas de esta app.',
    '',
    'Contame tu consulta previsional (edad, aportes, actividad) y te ayudo con un plan de acción realista.',
    '',
    '_Orientación general hecha por IA. No reemplaza a ANSES, a tu caja ni a un abogado previsionalista._',
  ].join('\n')
}