// Capa de proveedor de IA. Elige el modelo según el entorno:
//   LLM_PROVIDER=groq | nebius | demo (si no se define: groq si hay GROQ_API_KEY,
//   nebius si hay NEBIUS_API_KEY + NEBIUS_MODEL_ID, y si no, demo).
// Server-only.
import { createOpenAICompatible } from '@ai-sdk/openai-compatible'
import type { LanguageModel } from 'ai'
import { getNebiusApiKey, getNebiusBaseURL, getNebiusModelId } from '@/lib/nebius-open/nebius'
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

export function resolveLlmStatus(env: Env = process.env): LlmStatus {
  const requested = v(env.LLM_PROVIDER).toLowerCase()
  const groqKey = v(env.GROQ_API_KEY)
  const nebiusKey = getNebiusApiKey(env)
  const nebiusModel = getNebiusModelId(env)

  const groq = (): LlmStatus =>
    groqKey
      ? { mode: 'groq', model: getGroqModelId(env), fallbackModel: getGroqFallbackModelId(env), baseURL: getGroqBaseURL(env) }
      : { mode: 'demo', reason: 'LLM_PROVIDER=groq pero falta GROQ_API_KEY' }
  const nebius = (): LlmStatus =>
    !nebiusKey
      ? { mode: 'demo', reason: 'LLM_PROVIDER=nebius pero falta NEBIUS_API_KEY' }
      : !nebiusModel
        ? { mode: 'demo', reason: 'LLM_PROVIDER=nebius pero falta NEBIUS_MODEL_ID' }
        : { mode: 'nebius', model: nebiusModel, fallbackModel: null, baseURL: getNebiusBaseURL(env) }

  if (requested === 'demo') return { mode: 'demo', reason: 'LLM_PROVIDER=demo' }
  if (requested === 'groq') return groq()
  if (requested === 'nebius') return nebius()
  if (groqKey) return groq()
  if (nebiusKey && nebiusModel) return nebius()
  return { mode: 'demo', reason: 'sin GROQ_API_KEY ni NEBIUS_API_KEY' }
}

export type ResolvedModel = {
  provider: ModelTelemetry['provider']
  modelId: string
  model: LanguageModel
  /** providerOptions para streamText. */
  providerOptions?: Record<string, Record<string, string>>
}

/** Modelos a intentar en orden (principal y, si hay, fallback). Vacío en modo demo. */
export function getModelChain(env: Env = process.env): ResolvedModel[] {
  const status = resolveLlmStatus(env)
  if (status.mode === 'groq') {
    const groq = createOpenAICompatible({ name: 'groq', baseURL: status.baseURL, apiKey: v(env.GROQ_API_KEY), includeUsage: true })
    const ids = [status.model, ...(status.fallbackModel ? [status.fallbackModel] : [])]
    return ids.map(id => ({
      provider: 'groq' as const,
      modelId: id,
      model: groq.chatModel(id),
      // gpt-oss razona: "low" ahorra tokens (el free tier tiene tope de tokens por minuto).
      providerOptions: id.startsWith('openai/gpt-oss') ? { groq: { reasoningEffort: 'low' } } : undefined,
    }))
  }
  if (status.mode === 'nebius') {
    const nebius = createOpenAICompatible({ name: 'nebius', baseURL: status.baseURL, apiKey: getNebiusApiKey(env), includeUsage: true })
    return [{ provider: 'nebius-token-factory', modelId: status.model, model: nebius.chatModel(status.model) }]
  }
  return []
}

/** Etiqueta pública (sin secretos) para mostrar en la UI. */
export function describeLlmStatus(status: LlmStatus): string {
  if (status.mode === 'groq') return 'Groq · ' + status.model
  if (status.mode === 'nebius') return 'Nebius Token Factory · ' + status.model
  return 'Modo demo (respuestas simuladas)'
}
