// Telemetría real de cada respuesta del modelo (Groq o Nebius) y texto del badge.
import type { NebiusTelemetry } from '@/lib/nebius-open/nebius'

export type GroqTelemetry = {
  provider: 'groq'
  model: string
  latencyMs: number
  completionTokens?: number | null
  tokensPerSec: number | null
  ttftMs?: number | null
}

export type ModelTelemetry = GroqTelemetry | NebiusTelemetry

export const PROVIDER_LABELS: Record<ModelTelemetry['provider'], string> = {
  groq: 'Groq',
  'nebius-token-factory': 'Nebius Token Factory',
}

/** "Groq | openai/gpt-oss-120b | 812 ms | 450 tok/s" (tok/s solo si hay usage real). */
export function formatModelBadgeText(t: ModelTelemetry): string {
  const parts = [PROVIDER_LABELS[t.provider] ?? t.provider, t.model || 'sin-modelo', Math.round(t.latencyMs) + ' ms']
  if (typeof t.tokensPerSec === 'number') parts.push(t.tokensPerSec + ' tok/s')
  return parts.join(' | ')
}

export { computeTokensPerSec } from '@/lib/nebius-open/nebius'
