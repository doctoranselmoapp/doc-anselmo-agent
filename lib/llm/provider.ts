// Capa de proveedor de IA. Cadena para respuestas sustantivas:
//   Groq gpt-oss-120b → Nebius (mismo u otro modelo configurado) → Groq gpt-oss-20b (último recurso).
// LLM_PROVIDER=groq | nebius | demo. Server-only.
import { createOpenAICompatible } from '@ai-sdk/openai-compatible'
import type { LanguageModel } from 'ai'
import { getNebiusApiKey, getNebiusBaseURL, getNebiusModelId, isNebiusConfigured } from '@/lib/nebius-open/nebius'
import type { ModelTelemetry } from '@/lib/llm/telemetry'

export const GROQ_DEFAULT_BASE_URL = 'https://api.groq.com/openai/v1'
/** Modelo de producción de Groq, open-weight y con tool calling (verificado 12/12/2026). */
export const GROQ_DEFAULT_MODEL_ID = 'openai/gpt-oss-120b'
export const GROQ_DEFAULT_FALLBACK_MODEL_ID = 'openai/gpt-oss-20b'

type Env = Record<string, string | undefined>

export type LlmStatus =
  | { mode: 'groq'; model: string; fallbackModel: string | null; baseURL: string }
  | { mode: 'nebius'; model: string; fallbackModel: null; baseURL: string }
  | { mode: 'demo'; reason: string }

export type ModelTier = 'substantive' | 'compact'

export type ResolvedModel = {
  provider: ModelTelemetry['provider']
  modelId: string
  model: LanguageModel
  tier: ModelTier
  /** providerOptions para streamText. */
  providerOptions?: Record<string, Record<string, string>>
}

function v(value: string | undefined): string {
  return (value ?? '').trim()
}

export function getGroqBaseURL(env: Env = process.env): string {
  return (v(env.GROQ_BASE_URL) || GROQ_DEFAULT_BASE_URL).replace(/\/+$/, '')
}

export function getGroqModelId(env: Env = process.env): string {
  return v(env.GROQ_MODEL_ID) || GROQ_DEFAULT_MODEL_ID
}

export function getGroqFallbackModelId(env: Env = process.env): string | null {
  const raw = env.GROQ_FALLBACK_MODEL_ID
  if (raw !== undefined && v(raw) === '') return null // vacío explícito = sin fallback
  const id = v(raw) || GROQ_DEFAULT_FALLBACK_MODEL_ID
  return id === getGroqModelId(env) ? null : id
}

export function isCompactLlmModel(modelId: string): boolean {
  return /gpt-oss-20b|\/20b$/i.test(modelId)
}

/** Proveedores con credenciales configuradas (sin valores). */
export function listConfiguredLlmProviders(env: Env = process.env): Array<'groq' | 'nebius'> {
  const out: Array<'groq' | 'nebius'> = []
  if (v(env.GROQ_API_KEY)) out.push('groq')
  if (isNebiusConfigured(env)) out.push('nebius')
  return out
}

export function resolveLlmStatus(env: Env = process.env): LlmStatus {
  const requested = v(env.LLM_PROVIDER).toLowerCase()
  if (requested === 'demo') return { mode: 'demo', reason: 'LLM_PROVIDER=demo' }

  const chain = getModelChain(env)
  if (chain.length === 0) {
    if (requested === 'groq') return { mode: 'demo', reason: 'LLM_PROVIDER=groq pero falta GROQ_API_KEY' }
    if (requested === 'nebius') {
      if (!v(env.NEBIUS_API_KEY))
        return { mode: 'demo', reason: 'LLM_PROVIDER=nebius pero falta NEBIUS_API_KEY' }
      if (!getNebiusModelId(env))
        return { mode: 'demo', reason: 'LLM_PROVIDER=nebius pero falta NEBIUS_MODEL_ID' }
    }
    return { mode: 'demo', reason: 'sin GROQ_API_KEY ni NEBIUS_API_KEY' }
  }

  const first = chain[0]!
  if (first.provider === 'nebius-token-factory') {
    return { mode: 'nebius', model: first.modelId, fallbackModel: null, baseURL: getNebiusBaseURL(env) }
  }
  return {
    mode: 'groq',
    model: first.modelId,
    fallbackModel: getGroqFallbackModelId(env),
    baseURL: getGroqBaseURL(env),
  }
}

function groqOptions(modelId: string, tier: ModelTier): Record<string, Record<string, string>> | undefined {
  if (!modelId.startsWith('openai/gpt-oss')) return undefined
  return { groq: { reasoningEffort: tier === 'compact' ? 'low' : 'low' } }
}

/** Modelos a intentar en orden. Vacío en modo demo o sin credenciales. */
export function getModelChain(env: Env = process.env): ResolvedModel[] {
  const requested = v(env.LLM_PROVIDER).toLowerCase()
  if (requested === 'demo') return []

  const groqKey = v(env.GROQ_API_KEY)
  const nebiusKey = getNebiusApiKey(env)
  const nebiusModel = getNebiusModelId(env)
  const chain: ResolvedModel[] = []

  const pushGroq = (modelId: string, tier: ModelTier) => {
    if (!groqKey) return
    const groq = createOpenAICompatible({ name: 'groq', baseURL: getGroqBaseURL(env), apiKey: groqKey, includeUsage: true })
    chain.push({
      provider: 'groq',
      modelId,
      model: groq.chatModel(modelId),
      tier,
      providerOptions: groqOptions(modelId, tier),
    })
  }

  const pushNebius = () => {
    if (!nebiusKey || !nebiusModel) return
    const nebius = createOpenAICompatible({
      name: 'nebius',
      baseURL: getNebiusBaseURL(env),
      apiKey: nebiusKey,
      includeUsage: true,
    })
    chain.push({
      provider: 'nebius-token-factory',
      modelId: nebiusModel,
      model: nebius.chatModel(nebiusModel),
      tier: 'substantive',
    })
  }

  if (requested === 'nebius') {
    pushNebius()
    return chain
  }

  if (groqKey) {
    const primary = getGroqModelId(env)
    const compact = getGroqFallbackModelId(env)
    pushGroq(primary, 'substantive')
    pushNebius()
    if (compact) pushGroq(compact, 'compact')
    return chain
  }

  pushNebius()
  return chain
}

/** Cadena legible para logs (sin secretos). */
export function describeModelChain(env: Env = process.env): string {
  return getModelChain(env)
    .map(m => (m.provider === 'groq' ? 'Groq' : 'Nebius') + ':' + m.modelId + (m.tier === 'compact' ? '*' : ''))
    .join(' → ')
}

/** Etiqueta pública (sin secretos) para mostrar en la UI. */
export function describeLlmStatus(status: LlmStatus): string {
  if (status.mode === 'groq') return 'IA conectada · Groq · ' + status.model
  if (status.mode === 'nebius') return 'IA conectada · Nebius Token Factory · ' + status.model
  return 'Modo demo (respuestas simuladas)'
}