import { createOpenAICompatible } from '@ai-sdk/openai-compatible'
import {
  getNebiusApiKey,
  getNebiusBaseURL,
  getNebiusModelId,
  isNebiusConfigured,
} from '@/lib/nebius-open/nebius'

export { getNebiusModelId, isNebiusConfigured }

export type NebiusStatus =
  | { mode: 'nebius' }
  | { mode: 'demo' }
  | { mode: 'missing-model' }

/** demo: sin NEBIUS_API_KEY. missing-model: hay clave pero falta NEBIUS_MODEL_ID. */
export function getNebiusStatus(): NebiusStatus {
  if (!getNebiusApiKey()) return { mode: 'demo' }
  if (!getNebiusModelId()) return { mode: 'missing-model' }
  return { mode: 'nebius' }
}

/** Modelo de Nebius Token Factory vía API compatible con OpenAI, o null si no está configurado. */
export function getNebiusModel() {
  if (!isNebiusConfigured()) return null
  const nebius = createOpenAICompatible({
    name: 'nebius',
    baseURL: getNebiusBaseURL(),
    apiKey: getNebiusApiKey(),
    includeUsage: true,
  })
  return nebius.chatModel(getNebiusModelId())
}
