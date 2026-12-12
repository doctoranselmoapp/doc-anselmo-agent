// Smoke test en vivo contra Nebius Token Factory.
// Uso: NEBIUS_API_KEY=... NEBIUS_MODEL_ID=... node scripts/nebius-smoke.ts
// (Node >= 22.18 lee TypeScript directo). Nunca imprime la clave.
import {
  NEBIUS_DEFAULT_BASE_URL,
  computeTokensPerSec,
  getNebiusConfig,
} from '../lib/nebius-open/nebius'
import { formatNebiusBadgeText } from '../lib/nebius-open/badge-helper'

async function main() {
  let cfg
  try {
    cfg = getNebiusConfig()
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exit(1)
  }

  const started = performance.now()
  const response = await fetch(`${cfg.baseURL}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
    body: JSON.stringify({
      model: cfg.model,
      temperature: 0.3,
      max_tokens: 200,
      messages: [
        { role: 'system', content: 'Sos Anselmo, un agente de IA que orienta sobre jubilación en Argentina.' },
        { role: 'user', content: 'En una frase: ¿qué necesitás saber para decirme si me puedo jubilar?' },
      ],
    }),
  })

  if (!response.ok) {
    const body = await response.text().catch(() => '')
    console.error(`Nebius HTTP ${response.status}: ${body.slice(0, 200)}`)
    process.exit(1)
  }

  const data = (await response.json()) as {
    model?: string
    usage?: { completion_tokens?: number; prompt_tokens?: number }
    choices?: Array<{ message?: { content?: string } }>
  }
  const latencyMs = Math.max(1, Math.round(performance.now() - started))
  const completionTokens = typeof data.usage?.completion_tokens === 'number' ? data.usage.completion_tokens : null
  const tokensPerSec = computeTokensPerSec(completionTokens, latencyMs)
  const telemetry = {
    provider: 'nebius-token-factory' as const,
    model: data.model || cfg.model,
    latencyMs,
    completionTokens,
    tokensPerSec,
  }

  console.log('Base URL:', cfg.baseURL, cfg.baseURL === NEBIUS_DEFAULT_BASE_URL ? '(default oficial)' : '(NEBIUS_BASE_URL)')
  console.log('Modelo configurado (NEBIUS_MODEL_ID):', cfg.model)
  console.log('Modelo en la respuesta:', data.model ?? '(la respuesta no trajo model)')
  console.log('Completion tokens (usage):', completionTokens ?? '(sin usage)')
  console.log('Respuesta:', (data.choices?.[0]?.message?.content ?? '').trim().slice(0, 300))
  console.log('Badge:', formatNebiusBadgeText(telemetry))
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(1)
})
