import { createOpenAICompatible } from '@ai-sdk/openai-compatible'

export const DEFAULT_NEBIUS_BASE_URL = 'https://api.tokenfactory.nebius.com/v1/'
/** Modelo open weight instruct disponible en Nebius Token Factory (catálogo público, 12/12/2026). */
export const DEFAULT_NEBIUS_MODEL = 'Qwen/Qwen3-30B-A3B-Instruct-2507'

export function getNebiusModelId(): string {
  return process.env.NEBIUS_MODEL?.trim() || DEFAULT_NEBIUS_MODEL
}

export function isNebiusConfigured(): boolean {
  return Boolean(process.env.NEBIUS_API_KEY?.trim())
}

/**
 * Devuelve el modelo de Nebius Token Factory (API compatible con OpenAI),
 * o null si falta NEBIUS_API_KEY. Para usar el modelo fine-tuneado alcanza
 * con cambiar NEBIUS_MODEL.
 */
export function getNebiusModel() {
  const apiKey = process.env.NEBIUS_API_KEY?.trim()
  if (!apiKey) return null

  const nebius = createOpenAICompatible({
    name: 'nebius',
    baseURL: process.env.NEBIUS_BASE_URL?.trim() || DEFAULT_NEBIUS_BASE_URL,
    apiKey,
  })
  return nebius.chatModel(getNebiusModelId())
}
